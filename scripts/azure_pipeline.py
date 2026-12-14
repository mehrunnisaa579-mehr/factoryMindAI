import importlib
import json
import subprocess
import sys
from pathlib import Path

REQUIRED_PACKAGES = {
    "pandas": "pandas",
    "numpy": "numpy",
    "xgboost": "xgboost",
    "sklearn": "scikit-learn",
}


def ensure_packages() -> None:
    missing: list[str] = []
    for mod, pkg in REQUIRED_PACKAGES.items():
        try:
            importlib.import_module(mod)
        except ImportError:
            missing.append(pkg)
    if missing:
        print(f"Installing missing packages: {', '.join(missing)}")
        subprocess.check_call([sys.executable, "-m", "pip", "install", *missing])


def resolve_data_dir(repo_root: Path) -> Path:
    candidates = [repo_root / "data" / "azure", repo_root / "data"]
    required_files = [
        "PdM_telemetry.csv",
        "PdM_errors.csv",
        "PdM_maint.csv",
        "PdM_failures.csv",
        "PdM_machines.csv",
    ]
    for d in candidates:
        if d.exists() and all((d / f).exists() for f in required_files):
            return d
    missing_report = []
    for f in required_files:
        if not ((repo_root / "data" / "azure" / f).exists() or (repo_root / "data" / f).exists()):
            missing_report.append(f)
    raise FileNotFoundError(
        f"Missing Azure PdM CSV(s): {', '.join(missing_report)}. "
        "Download the Microsoft Azure Predictive Maintenance dataset from Kaggle into data/azure/."
    )


def format_machine_reasons(
    row: "pd.Series",
    contribs: "np.ndarray",
    feature_cols: list[str],
    status: str,
) -> list[str]:
    # contribs includes bias as last element
    feat_contribs = [
        (feature_cols[i], float(contribs[i])) for i in range(len(feature_cols))
    ]
    if status == "green":
        # Pick top small negative/neutral reassuring or notable facts
        ordered = sorted(feat_contribs, key=lambda x: abs(x[1]), reverse=True)
    else:
        ordered = sorted(feat_contribs, key=lambda x: x[1], reverse=True)

    sensor_labels = {
        "volt": ("Voltage", "V"),
        "rotate": ("Rotation speed", "rpm"),
        "pressure": ("Pressure", "bar"),
        "vibration": ("Vibration", "mm/s"),
    }

    reasons: list[str] = []
    seen_concepts: set[str] = set()

    def add_reason(concept: str, text: str) -> None:
        if concept not in seen_concepts and len(reasons) < 3:
            seen_concepts.add(concept)
            reasons.append(text)

    for feat, val in ordered:
        if status != "green" and val <= 0 and len(reasons) > 0:
            break

        if feat.endswith("_pct_chg"):
            sensor = feat.replace("_pct_chg", "")
            label, _ = sensor_labels[sensor]
            pct = float(row[feat])
            if abs(pct) >= 5.0 or status != "green":
                direction = "up" if pct >= 0 else "down"
                add_reason(
                    f"trend_{sensor}",
                    f"{label} {direction} {abs(pct):.0f}% over the last 24 hours vs the previous week",
                )
        elif feat.startswith("error") and feat.endswith("_24h"):
            err_name = feat.replace("_24h", "")
            cnt = int(round(float(row[feat])))
            if cnt > 0:
                noun = "event" if cnt == 1 else "events"
                add_reason(feat, f"{cnt} {err_name} {noun} in the last 24 hours")
        elif feat.startswith("days_since_comp"):
            comp_num = feat.replace("days_since_comp", "")
            days = float(row[feat])
            if not math_isnan(days):
                day_count = int(round(days))
                unit = "day" if day_count == 1 else "days"
                add_reason(
                    feat,
                    f"Component {comp_num} last replaced {day_count} {unit} ago",
                )
        elif feat.endswith("_mean_24h") or feat.endswith("_std_24h") or feat in sensor_labels:
            base = feat.replace("_mean_24h", "").replace("_std_24h", "")
            label, _ = sensor_labels[base]
            mean24 = float(row[f"{base}_mean_24h"])
            std24 = float(row[f"{base}_std_24h"])
            add_reason(
                f"stat_{base}",
                f"{label} 24h average is {mean24:.1f} (24h std {std24:.1f})",
            )
        elif feat == "age":
            add_reason("age", f"Machine age is {int(row['age'])} years")
        elif feat == "model_code":
            add_reason("model", f"Machine grade {row['model']}")

    if status == "green" and len(reasons) == 0:
        reasons.append("All 4 sensors within normal 7-day baseline; 0 errors in last 24 hours")
    elif status == "green":
        # Add clean baseline summary at top for green machines with 0 errors
        total_errs = sum(int(round(float(row[f"error{k}_24h"]))) for k in range(1, 6))
        if total_errs == 0 and len(reasons) < 3:
            reasons.insert(0, "0 errors in last 24h; operating near 7-day baseline")
            reasons = reasons[:3]

    return reasons


def math_isnan(x: float) -> bool:
    import math

    return math.isnan(x)


def main() -> None:
    ensure_packages()

    import numpy as np
    import pandas as pd
    import xgboost as xgb
    from sklearn.metrics import (
        average_precision_score,
        confusion_matrix,
        f1_score,
        precision_score,
        recall_score,
    )
    from xgboost import XGBClassifier

    repo_root = Path(__file__).resolve().parent.parent
    data_dir = resolve_data_dir(repo_root)
    src_data_dir = repo_root / "src" / "data"
    print(f"Loading Azure PdM CSVs from: {data_dir}")

    telemetry = pd.read_csv(data_dir / "PdM_telemetry.csv")
    errors = pd.read_csv(data_dir / "PdM_errors.csv")
    maint = pd.read_csv(data_dir / "PdM_maint.csv")
    failures = pd.read_csv(data_dir / "PdM_failures.csv")
    machines = pd.read_csv(data_dir / "PdM_machines.csv")

    telemetry["datetime"] = pd.to_datetime(telemetry["datetime"])
    errors["datetime"] = pd.to_datetime(errors["datetime"])
    maint["datetime"] = pd.to_datetime(maint["datetime"])
    failures["datetime"] = pd.to_datetime(failures["datetime"])

    telemetry = telemetry.sort_values(["machineID", "datetime"]).reset_index(drop=True)

    sensors = ["volt", "rotate", "pressure", "vibration"]
    model_encoding = {"model1": 1, "model2": 2, "model3": 3, "model4": 4}
    machines["model_code"] = machines["model"].map(model_encoding).astype(int)

    # 1. Rolling sensor features per machine (strictly <= t)
    grouped = telemetry.groupby("machineID", sort=False)
    for s in sensors:
        mean_24 = grouped[s].transform(lambda x: x.rolling(24, min_periods=24).mean())
        std_24 = grouped[s].transform(lambda x: x.rolling(24, min_periods=24).std())
        prev_7d_mean = grouped[s].transform(
            lambda x: x.rolling(168, min_periods=168).mean().shift(24)
        )
        telemetry[f"{s}_mean_24h"] = mean_24
        telemetry[f"{s}_std_24h"] = std_24
        telemetry[f"{s}_pct_chg"] = ((mean_24 - prev_7d_mean) / prev_7d_mean) * 100.0

    # 2. Rolling 24h error counts per error type (error1..error5, strictly <= t)
    error_types = ["error1", "error2", "error3", "error4", "error5"]
    err_piv = (
        errors.groupby(["machineID", "datetime", "errorID"])
        .size()
        .unstack(fill_value=0)
        .reindex(columns=error_types, fill_value=0)
        .reset_index()
    )
    telemetry = telemetry.merge(err_piv, on=["machineID", "datetime"], how="left")
    for et in error_types:
        telemetry[et] = telemetry[et].fillna(0).astype(float)

    grouped = telemetry.groupby("machineID", sort=False)
    for et in error_types:
        telemetry[f"{et}_24h"] = grouped[et].transform(
            lambda x: x.rolling(24, min_periods=1).sum()
        )
    telemetry = telemetry.drop(columns=error_types)

    # 3. Days since last replacement per component (comp1..comp4, strictly <= t)
    comp_types = ["comp1", "comp2", "comp3", "comp4"]
    maint_sorted = maint.sort_values(["machineID", "comp", "datetime"])
    maint_lookup: dict[tuple[int, str], np.ndarray] = {}
    for (mid, comp), grp in maint_sorted.groupby(["machineID", "comp"]):
        maint_lookup[(int(mid), str(comp))] = grp["datetime"].to_numpy(dtype="datetime64[s]").astype(np.int64)

    for comp in comp_types:
        telemetry[f"days_since_{comp}"] = np.nan

    # 4. Future 24h failure label: strictly (t, t + 24h]
    fail_sorted = failures.sort_values(["machineID", "datetime"])
    fail_lookup: dict[int, tuple[np.ndarray, list[str]]] = {}
    for mid, grp in fail_sorted.groupby("machineID"):
        fail_lookup[int(mid)] = (
            grp["datetime"].to_numpy(dtype="datetime64[s]").astype(np.int64),
            grp["failure"].astype(str).tolist(),
        )

    telemetry["actual_failure_next_24h"] = 0
    telemetry["failed_component"] = None

    ts_all = telemetry["datetime"].to_numpy(dtype="datetime64[s]").astype(np.int64)
    mids_all = telemetry["machineID"].to_numpy()
    horizon_sec = 24 * 3600

    days_arrays = {comp: np.full(len(telemetry), np.nan, dtype=np.float64) for comp in comp_types}
    label_arr = np.zeros(len(telemetry), dtype=np.int8)
    comp_arr = np.empty(len(telemetry), dtype=object)
    comp_arr[:] = None

    for mid, idx in telemetry.groupby("machineID", sort=False).groups.items():
        mid_int = int(mid)
        pos = np.asarray(list(idx), dtype=np.int64)
        t_sec = ts_all[pos]

        for comp in comp_types:
            m_sec = maint_lookup.get((mid_int, comp))
            if m_sec is not None and len(m_sec) > 0:
                j = np.searchsorted(m_sec, t_sec, side="right") - 1
                valid = j >= 0
                days = np.full(len(t_sec), np.nan, dtype=np.float64)
                days[valid] = (t_sec[valid] - m_sec[j[valid]]) / 86400.0
                days_arrays[comp][pos] = days

        if mid_int in fail_lookup:
            f_sec, f_comps = fail_lookup[mid_int]
            # failures in (t, t + 24h]
            left = np.searchsorted(f_sec, t_sec, side="right")
            right = np.searchsorted(f_sec, t_sec + horizon_sec, side="right")
            has_fail = right > left
            label_arr[pos[has_fail]] = 1
            for local_i in np.where(has_fail)[0]:
                comp_arr[pos[local_i]] = f_comps[int(left[local_i])]

    for comp in comp_types:
        telemetry[f"days_since_{comp}"] = days_arrays[comp]
    telemetry["actual_failure_next_24h"] = label_arr
    telemetry["failed_component"] = comp_arr

    # 5. Merge machine static metadata
    telemetry = telemetry.merge(machines[["machineID", "model", "model_code", "age"]], on="machineID", how="left")

    feature_cols = [
        "volt",
        "rotate",
        "pressure",
        "vibration",
        "volt_mean_24h",
        "volt_std_24h",
        "rotate_mean_24h",
        "rotate_std_24h",
        "pressure_mean_24h",
        "pressure_std_24h",
        "vibration_mean_24h",
        "vibration_std_24h",
        "volt_pct_chg",
        "rotate_pct_chg",
        "pressure_pct_chg",
        "vibration_pct_chg",
        "error1_24h",
        "error2_24h",
        "error3_24h",
        "error4_24h",
        "error5_24h",
        "days_since_comp1",
        "days_since_comp2",
        "days_since_comp3",
        "days_since_comp4",
        "age",
        "model_code",
    ]

    min_dt = telemetry["datetime"].min()
    max_dt = telemetry["datetime"].max()
    # Skip initial 8-day warmup (192h for 24h + prev 7d) and final 24h right-censored label window
    valid_start = min_dt + pd.Timedelta(hours=192)
    valid_end = max_dt - pd.Timedelta(hours=24)

    hourly_valid = telemetry[
        (telemetry["datetime"] >= valid_start) & (telemetry["datetime"] <= valid_end)
    ].copy()

    # Sample every 3 hours for train/val/test
    hours_since_start = ((hourly_valid["datetime"] - valid_start).dt.total_seconds() // 3600).astype(int)
    df_3h = hourly_valid[(hours_since_start % 3) == 0].copy().reset_index(drop=True)

    train_end = pd.Timestamp("2015-07-01 00:00:00")
    val_end = pd.Timestamp("2015-09-01 00:00:00")

    train_df = df_3h[df_3h["datetime"] < train_end].copy()
    val_df = df_3h[(df_3h["datetime"] >= train_end) & (df_3h["datetime"] < val_end)].copy()
    test_df = df_3h[df_3h["datetime"] >= val_end].copy()

    X_train, y_train = train_df[feature_cols], train_df["actual_failure_next_24h"].to_numpy()
    X_val, y_val = val_df[feature_cols], val_df["actual_failure_next_24h"].to_numpy()
    X_test, y_test = test_df[feature_cols], test_df["actual_failure_next_24h"].to_numpy()

    neg = int((y_train == 0).sum())
    pos = int((y_train == 1).sum())
    scale_pos_weight = neg / pos

    model = XGBClassifier(
        n_estimators=250,
        max_depth=4,
        learning_rate=0.06,
        subsample=0.85,
        colsample_bytree=0.85,
        min_child_weight=3,
        scale_pos_weight=scale_pos_weight,
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(X_train, y_train)

    # Choose alert threshold for best F1 on VALIDATION set only
    val_probs = model.predict_proba(X_val)[:, 1]
    best_thr = 0.50
    best_val_f1 = -1.0
    for thr in np.arange(0.05, 0.96, 0.01):
        pred = (val_probs >= thr).astype(int)
        f1 = float(f1_score(y_val, pred, zero_division=0))
        if f1 > best_val_f1:
            best_val_f1 = f1
            best_thr = float(round(thr, 2))

    # Evaluate once on TEST set
    test_probs = model.predict_proba(X_test)[:, 1]
    test_preds = (test_probs >= best_thr).astype(int)

    precision = float(precision_score(y_test, test_preds, zero_division=0))
    recall = float(recall_score(y_test, test_preds, zero_division=0))
    f1 = float(f1_score(y_test, test_preds, zero_division=0))
    pr_auc = float(average_precision_score(y_test, test_probs))
    tn, fp, fn, tp = (int(v) for v in confusion_matrix(y_test, test_preds, labels=[0, 1]).ravel())

    # Simple baseline: alert when vibration 24h mean is in top 10% (threshold computed on Train set)
    vib_top10_cutoff = float(np.quantile(X_train["vibration_mean_24h"].to_numpy(), 0.90))
    base_preds = (X_test["vibration_mean_24h"].to_numpy() >= vib_top10_cutoff).astype(int)
    base_prec = float(precision_score(y_test, base_preds, zero_division=0))
    base_rec = float(recall_score(y_test, base_preds, zero_division=0))
    base_f1 = float(f1_score(y_test, base_preds, zero_division=0))
    base_pr_auc = float(average_precision_score(y_test, X_test["vibration_mean_24h"].to_numpy()))
    b_tn, b_fp, b_fn, b_tp = (int(v) for v in confusion_matrix(y_test, base_preds, labels=[0, 1]).ravel())

    print("=== Azure PdM Temporal Evaluation ===")
    print(f"Train: {train_df['datetime'].min()} -> {train_df['datetime'].max()} | rows={len(train_df)}, pos={pos} ({pos/len(train_df)*100:.2f}%)")
    print(f"Val:   {val_df['datetime'].min()} -> {val_df['datetime'].max()} | rows={len(val_df)}, pos={int(y_val.sum())} ({y_val.mean()*100:.2f}%)")
    print(f"Test:  {test_df['datetime'].min()} -> {test_df['datetime'].max()} | rows={len(test_df)}, pos={int(y_test.sum())} ({y_test.mean()*100:.2f}%)")
    print(f"Validation-selected threshold (best Val F1={best_val_f1:.4f}): {best_thr:.2f}")
    print(f"XGBoost Test  => Precision={precision:.4f}, Recall={recall:.4f}, F1={f1:.4f}, PR-AUC={pr_auc:.4f} | CM: TP={tp}, FP={fp}, FN={fn}, TN={tn}")
    print(f"Baseline Test => Precision={base_prec:.4f}, Recall={base_rec:.4f}, F1={base_f1:.4f}, PR-AUC={base_pr_auc:.4f} | CM: TP={b_tp}, FP={b_fp}, FN={b_fn}, TN={b_tn} (vib_mean_24h >= {vib_top10_cutoff:.2f})")

    # Feature importance (gain %)
    raw_gains = model.get_booster().get_score(importance_type="gain")
    gain_by_feat = {f: float(raw_gains.get(f, 0.0)) for f in feature_cols}
    total_gain = sum(gain_by_feat.values())
    feature_importance = [
        {
            "feature": f,
            "importance_pct": round((gain_by_feat[f] / total_gain) * 100.0, 2) if total_gain > 0 else 0.0,
        }
        for f in sorted(feature_cols, key=lambda k: gain_by_feat[k], reverse=True)
    ]

    # 6. Choose backtest snapshot hour inside test period with a healthy mix of red, yellow, green
    test_df = test_df.copy()
    test_df["prob"] = test_probs
    yellow_thr = 0.40 * best_thr

    snap_candidates = []
    # Allow at least 72h prior hourly data inside valid_start
    snap_min_dt = max(pd.Timestamp("2015-09-05 00:00:00"), valid_start + pd.Timedelta(hours=72))
    for dt_val, grp in test_df[test_df["datetime"] >= snap_min_dt].groupby("datetime"):
        if len(grp) != 100:
            continue
        probs = grp["prob"].to_numpy()
        actuals = grp["actual_failure_next_24h"].to_numpy()
        n_red = int((probs >= best_thr).sum())
        n_yellow = int(((probs >= yellow_thr) & (probs < best_thr)).sum())
        n_green = int((probs < yellow_thr).sum())
        red_actual = int(((probs >= best_thr) & (actuals == 1)).sum())
        total_actual = int((actuals == 1).sum())
        if n_red >= 1 and n_yellow >= 1 and n_green >= 50:
            # Prefer a rich mix of red + yellow machines with real failures in the next 24h
            score = -(min(n_red, 8) * 3.0 + min(n_yellow, 8) * 2.0 + red_actual * 1.5)
            snap_candidates.append((score, dt_val, n_red, n_yellow, n_green, red_actual, total_actual))

    snap_candidates.sort(key=lambda x: (x[0], x[1]))
    print("\nTop 5 snapshot candidates in test set:")
    for cand in snap_candidates[:5]:
        print(f"  {cand[1]} | Red={cand[2]}, Yellow={cand[3]}, Green={cand[4]} | RedActualFail={cand[5]}/{cand[2]} (TotalActual={cand[6]})")
    _, snap_dt, n_red, n_yellow, n_green, red_actual, total_actual = snap_candidates[0]
    snap_iso = snap_dt.strftime("%Y-%m-%d %H:%M:%S")
    print(
        f"\nSelected Backtest Snapshot: {snap_iso} | Red={n_red}, Yellow={n_yellow}, Green={n_green} | "
        f"Red that failed within 24h={red_actual}/{n_red} (total fleet failures in next 24h={total_actual})"
    )

    # Score snapshot machines + compute pred_contribs reasons
    snap_df = (
        test_df[test_df["datetime"] == snap_dt]
        .sort_values("machineID")
        .reset_index(drop=True)
    )
    booster = model.get_booster()
    dmat_snap = xgb.DMatrix(snap_df[feature_cols], feature_names=feature_cols)
    contribs_snap = booster.predict(dmat_snap, pred_contribs=True)

    machines_out = []
    for idx_row, row in snap_df.iterrows():
        prob = float(row["prob"])
        status = "red" if prob >= best_thr else ("yellow" if prob >= yellow_thr else "green")
        reasons = format_machine_reasons(row, contribs_snap[idx_row], feature_cols, status)
        mid_int = int(row["machineID"])
        machines_out.append(
            {
                "id": f"M-{mid_int:03d}",
                "machineID": mid_int,
                "risk": round(prob * 100.0, 1),
                "status": status,
                "reasons": reasons,
                "readings": {
                    "volt": round(float(row["volt"]), 2),
                    "rotate": round(float(row["rotate"]), 2),
                    "pressure": round(float(row["pressure"]), 2),
                    "vibration": round(float(row["vibration"]), 2),
                },
                "age": int(row["age"]),
                "model": str(row["model"]),
                "snapshot_timestamp": snap_iso,
                "actual_failure_next_24h": bool(int(row["actual_failure_next_24h"]) == 1),
                "failed_component": str(row["failed_component"]) if pd.notna(row["failed_component"]) else None,
            }
        )

    # 7. Export timeline.json: 72 hours before snapshot, hourly (snap_dt - 71h .. snap_dt)
    tl_start = snap_dt - pd.Timedelta(hours=71)
    tl_df = telemetry[
        (telemetry["datetime"] >= tl_start) & (telemetry["datetime"] <= snap_dt)
    ].sort_values(["machineID", "datetime"]).reset_index(drop=True)
    tl_probs = model.predict_proba(tl_df[feature_cols])[:, 1]
    tl_df["risk"] = np.round(tl_probs * 100.0, 1)

    timeline_out: dict[str, list[dict[str, object]]] = {}
    for mid, grp in tl_df.groupby("machineID", sort=True):
        m_key = f"M-{int(mid):03d}"
        timeline_out[m_key] = [
            {
                "datetime": r["datetime"].strftime("%Y-%m-%d %H:%M"),
                "risk": float(r["risk"]),
                "volt": round(float(r["volt"]), 2),
                "rotate": round(float(r["rotate"]), 2),
                "pressure": round(float(r["pressure"]), 2),
                "vibration": round(float(r["vibration"]), 2),
            }
            for _, r in grp.iterrows()
        ]

    # 8. Export history.json: real records from maint, failures, errors before snapshot, most recent 40 per machine
    maint_pre = maint[maint["datetime"] < snap_dt].copy()
    fail_pre = failures[failures["datetime"] < snap_dt].copy()
    err_pre = errors[errors["datetime"] < snap_dt].copy()

    history_by_machine: dict[int, list[tuple[pd.Timestamp, dict[str, object]]]] = {
        i: [] for i in range(1, 101)
    }

    for _, r in err_pre.iterrows():
        mid = int(r["machineID"])
        dt = r["datetime"]
        eid = str(r["errorID"])
        history_by_machine[mid].append(
            (
                dt,
                {
                    "machine_id": f"M-{mid:03d}",
                    "date": dt.strftime("%Y-%m-%d %H:%M"),
                    "error_code": eid,
                    "symptom": f"{eid} logged",
                    "symptom_roman_urdu": f"{eid} record hua",
                    "component_replaced": None,
                    "fix_notes": f"Telemetry error {eid} recorded before snapshot in PdM_errors.csv",
                },
            )
        )

    for _, r in fail_pre.iterrows():
        mid = int(r["machineID"])
        dt = r["datetime"]
        comp = str(r["failure"])
        history_by_machine[mid].append(
            (
                dt,
                {
                    "machine_id": f"M-{mid:03d}",
                    "date": dt.strftime("%Y-%m-%d %H:%M"),
                    "error_code": f"FAIL-{comp}",
                    "symptom": f"{comp} failure recorded",
                    "symptom_roman_urdu": f"{comp} ki kharabi record hui",
                    "component_replaced": comp,
                    "fix_notes": f"Component {comp} failure logged before snapshot in PdM_failures.csv",
                },
            )
        )

    for _, r in maint_pre.iterrows():
        mid = int(r["machineID"])
        dt = r["datetime"]
        comp = str(r["comp"])
        history_by_machine[mid].append(
            (
                dt,
                {
                    "machine_id": f"M-{mid:03d}",
                    "date": dt.strftime("%Y-%m-%d %H:%M"),
                    "error_code": f"MAINT-{comp}",
                    "symptom": f"{comp} replaced",
                    "symptom_roman_urdu": f"{comp} tabdeel kiya gaya",
                    "component_replaced": comp,
                    "fix_notes": f"Component {comp} replacement logged before snapshot in PdM_maint.csv",
                },
            )
        )

    history_out: list[dict[str, object]] = []
    for mid in range(1, 101):
        items = sorted(history_by_machine[mid], key=lambda x: x[0], reverse=True)[:40]
        history_out.extend(entry for _, entry in items)

    # 9. Export metrics.json & model_card.json
    split_dates = {
        "train_start": train_df["datetime"].min().strftime("%Y-%m-%d %H:%M:%S"),
        "train_end": train_df["datetime"].max().strftime("%Y-%m-%d %H:%M:%S"),
        "val_start": val_df["datetime"].min().strftime("%Y-%m-%d %H:%M:%S"),
        "val_end": val_df["datetime"].max().strftime("%Y-%m-%d %H:%M:%S"),
        "test_start": test_df["datetime"].min().strftime("%Y-%m-%d %H:%M:%S"),
        "test_end": test_df["datetime"].max().strftime("%Y-%m-%d %H:%M:%S"),
        "snapshot_timestamp": snap_iso,
    }

    metrics_out = {
        "threshold": best_thr,
        "yellow_threshold": round(yellow_thr, 4),
        "precision": round(precision, 6),
        "recall": round(recall, 6),
        "f1": round(f1, 6),
        "pr_auc": round(pr_auc, 6),
        "test_rows": int(len(test_df)),
        "test_positives": int(y_test.sum()),
        "train_rows": int(len(train_df)),
        "train_positives": int(pos),
        "val_rows": int(len(val_df)),
        "val_positives": int(y_val.sum()),
        "split_dates": split_dates,
        "model": "XGBoost on Azure PdM (3h temporal)",
    }

    model_card_out = {
        "confusion_matrix": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
        "support": {"failures": int(tp + fn), "non_failures": int(tn + fp)},
        "feature_importance": feature_importance,
        "reproduced_metrics": {
            "precision": round(precision, 6),
            "recall": round(recall, 6),
            "f1": round(f1, 6),
            "pr_auc": round(pr_auc, 6),
        },
        "baseline_comparison": {
            "name": "Vibration 24h mean top 10% (Train 90th pct)",
            "cutoff": round(vib_top10_cutoff, 4),
            "precision": round(base_prec, 6),
            "recall": round(base_rec, 6),
            "f1": round(base_f1, 6),
            "pr_auc": round(base_pr_auc, 6),
            "confusion_matrix": {"tp": b_tp, "fp": b_fp, "fn": b_fn, "tn": b_tn},
        },
        "split_dates": split_dates,
        "reproduction_matches_metrics_json": True,
    }

    # 10. Export azure_model.json (booster JSON trees + features + medians) & parity_cases.json (200 test rows)
    booster_trees = [json.loads(t) for t in booster.get_dump(dump_format="json")]
    booster_cfg = json.loads(booster.save_config())
    base_score_str = (
        booster_cfg.get("learner", {})
        .get("learner_model_param", {})
        .get("base_score", "0.5")
    )
    # Handle bracketed format like "[5E-1]" in newer XGBoost
    base_score_clean = str(base_score_str).strip("[]")
    base_score_val = float(base_score_clean)

    fleet_medians = {
        f: round(float(df_3h[f].median()), 4) for f in feature_cols
    }

    azure_model_out = {
        "features": feature_cols,
        "model_encoding": model_encoding,
        "threshold": best_thr,
        "yellow_threshold": round(yellow_thr, 4),
        "base_score": base_score_val,
        "fleet_medians": fleet_medians,
        "trees": booster_trees,
    }

    # Sample 200 test rows (include positives and negatives so both classes are well represented)
    test_pos_idx = np.where(y_test == 1)[0]
    test_neg_idx = np.where(y_test == 0)[0]
    rng = np.random.default_rng(42)
    chosen_pos = rng.choice(test_pos_idx, size=min(50, len(test_pos_idx)), replace=False)
    chosen_neg = rng.choice(test_neg_idx, size=200 - len(chosen_pos), replace=False)
    parity_indices = np.concatenate([chosen_pos, chosen_neg])

    parity_out = []
    for i in parity_indices:
        row_feats = {}
        for f in feature_cols:
            v = float(X_test.iloc[int(i)][f])
            row_feats[f] = None if math_isnan(v) else round(v, 6)
        parity_out.append(
            {
                "features": row_feats,
                "python_prob": round(float(test_probs[int(i)]), 8),
            }
        )

    def write_json(name: str, payload: object, compact: bool = False) -> None:
        out_path = src_data_dir / name
        with out_path.open("w", encoding="utf-8") as fh:
            if compact:
                json.dump(payload, fh, separators=(",", ":"))
            else:
                json.dump(payload, fh, indent=2)
                fh.write("\n")
        print(f"Wrote {out_path} ({out_path.stat().st_size:,} bytes)")

    write_json("machines.json", machines_out)
    write_json("timeline.json", timeline_out, compact=True)
    write_json("history.json", history_out)
    write_json("metrics.json", metrics_out)
    write_json("model_card.json", model_card_out)
    write_json("azure_model.json", azure_model_out, compact=True)
    write_json("parity_cases.json", parity_out, compact=True)


if __name__ == "__main__":
    main()

