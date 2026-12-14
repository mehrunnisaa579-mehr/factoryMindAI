import importlib
import json
import math
import subprocess
import sys
from pathlib import Path

REQUIRED_PACKAGES = {
    "ucimlrepo": "ucimlrepo",
    "xgboost": "xgboost",
    "sklearn": "scikit-learn",
    "pandas": "pandas",
}


def ensure_packages() -> None:
    missing: list[str] = []
    for module_name, pip_name in REQUIRED_PACKAGES.items():
        try:
            importlib.import_module(module_name)
        except ImportError:
            missing.append(pip_name)
    if missing:
        print(f"Installing missing packages: {', '.join(missing)}")
        subprocess.check_call([sys.executable, "-m", "pip", "install", *missing])


def find_column(columns: list[str], candidates: list[str]) -> str:
    lower_map = {c.lower().strip(): c for c in columns}
    for cand in candidates:
        if cand.lower() in lower_map:
            return lower_map[cand.lower()]
    for col in columns:
        norm = col.lower().strip()
        for cand in candidates:
            if cand.lower() in norm:
                return col
    raise KeyError(f"Could not find any of {candidates} in columns {columns}")


def main() -> None:
    ensure_packages()

    import pandas as pd
    from sklearn.metrics import confusion_matrix, f1_score, precision_score, recall_score
    from sklearn.model_selection import train_test_split
    from ucimlrepo import fetch_ucirepo
    from xgboost import XGBClassifier

    repo_root = Path(__file__).resolve().parent.parent
    metrics_path = repo_root / "src" / "data" / "metrics.json"
    model_card_path = repo_root / "src" / "data" / "model_card.json"

    with metrics_path.open("r", encoding="utf-8") as f:
        metrics_json = json.load(f)

    threshold = float(metrics_json["threshold"])

    ai4i = fetch_ucirepo(id=601)
    features_raw = ai4i.data.features.copy()
    targets_raw = ai4i.data.targets.copy()

    if "Machine failure" in targets_raw.columns:
        y = targets_raw["Machine failure"].astype(int)
    elif ai4i.data.original is not None and "Machine failure" in ai4i.data.original.columns:
        y = ai4i.data.original["Machine failure"].astype(int)
    else:
        raise KeyError("Could not find 'Machine failure' label column in AI4I 2020 dataset")

    cols = list(features_raw.columns)
    col_map = {
        find_column(cols, ["Type"]): "type",
        find_column(cols, ["Air temperature"]): "air_temp",
        find_column(cols, ["Process temperature"]): "process_temp",
        find_column(cols, ["Rotational speed"]): "rpm",
        find_column(cols, ["Torque"]): "torque",
        find_column(cols, ["Tool wear"]): "tool_wear",
    }

    df = features_raw[list(col_map.keys())].rename(columns=col_map).copy()
    df["type"] = df["type"].map({"L": 0, "M": 1, "H": 2}).astype(int)
    df["temp_diff"] = df["process_temp"] - df["air_temp"]
    df["power"] = df["torque"] * df["rpm"] * (2.0 * math.pi / 60.0)

    feature_order = [
        "type",
        "air_temp",
        "process_temp",
        "rpm",
        "torque",
        "tool_wear",
        "temp_diff",
        "power",
    ]
    X = df[feature_order]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.25,
        stratify=y,
        random_state=42,
    )

    positives = int((y_train == 1).sum())
    negatives = int((y_train == 0).sum())
    scale_pos_weight = negatives / positives

    model = XGBClassifier(
        n_estimators=300,
        max_depth=5,
        learning_rate=0.08,
        scale_pos_weight=scale_pos_weight,
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(X_train, y_train)

    y_prob = model.predict_proba(X_test)[:, 1]
    y_pred = (y_prob >= threshold).astype(int)

    precision = float(precision_score(y_test, y_pred, zero_division=0))
    recall = float(recall_score(y_test, y_pred, zero_division=0))
    f1 = float(f1_score(y_test, y_pred, zero_division=0))
    tn, fp, fn, tp = (int(v) for v in confusion_matrix(y_test, y_pred, labels=[0, 1]).ravel())

    raw_gains = model.get_booster().get_score(importance_type="gain")
    gain_by_feature = {feat: float(raw_gains.get(feat, 0.0)) for feat in feature_order}
    total_gain = sum(gain_by_feature.values())
    if total_gain > 0:
        feature_importance = [
            {
                "feature": feat,
                "importance_pct": round((gain_by_feature[feat] / total_gain) * 100.0, 2),
            }
            for feat in sorted(feature_order, key=lambda k: gain_by_feature[k], reverse=True)
        ]
    else:
        feature_importance = [{"feature": feat, "importance_pct": 0.0} for feat in feature_order]

    diffs = {
        "precision": abs(precision - float(metrics_json["precision"])),
        "recall": abs(recall - float(metrics_json["recall"])),
        "f1": abs(f1 - float(metrics_json["f1"])),
    }
    matches = all(d <= 0.03 for d in diffs.values())

    print("=== AI4I 2020 XGBoost Reproduction Report ===")
    print(f"Train rows: {len(X_train)} (pos={positives}, neg={negatives}, scale_pos_weight={scale_pos_weight:.4f})")
    print(f"Test rows:  {len(X_test)} (failures={tp + fn}, non_failures={tn + fp})")
    print(f"Threshold:  {threshold}")
    print()
    print(f"{'Metric':<12} | {'Reproduced':>10} | {'metrics.json':>12} | {'Abs Diff':>10}")
    print("-" * 54)
    print(f"{'Precision':<12} | {precision:>10.4f} | {metrics_json['precision']:>12.4f} | {diffs['precision']:>10.4f}")
    print(f"{'Recall':<12} | {recall:>10.4f} | {metrics_json['recall']:>12.4f} | {diffs['recall']:>10.4f}")
    print(f"{'F1':<12} | {f1:>10.4f} | {metrics_json['f1']:>12.4f} | {diffs['f1']:>10.4f}")
    print()
    if not matches:
        print("WARNING: One or more reproduced metrics differ from src/data/metrics.json by more than 0.03.")
    else:
        print("MATCH: All reproduced metrics are within 0.03 of src/data/metrics.json.")
    print()
    print(f"Confusion Matrix (test set): TP={tp}, FP={fp}, FN={fn}, TN={tn}")
    print("Feature Importances (gain %):")
    for item in feature_importance:
        print(f"  - {item['feature']:<14} {item['importance_pct']:>6.2f}%")

    model_card = {
        "confusion_matrix": {
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "tn": tn,
        },
        "support": {
            "failures": tp + fn,
            "non_failures": tn + fp,
        },
        "feature_importance": feature_importance,
        "reproduced_metrics": {
            "precision": round(precision, 6),
            "recall": round(recall, 6),
            "f1": round(f1, 6),
        },
        "reproduction_matches_metrics_json": matches,
    }

    with model_card_path.open("w", encoding="utf-8") as f:
        json.dump(model_card, f, indent=2)
        f.write("\n")

    print(f"\nWrote {model_card_path}")


if __name__ == "__main__":
    main()

