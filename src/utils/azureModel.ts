import type { MachineStatus } from '../types/factory';

export interface XgbTreeNode {
  nodeid: number;
  depth?: number;
  split?: string;
  split_condition?: number;
  yes?: number;
  no?: number;
  missing?: number;
  children?: XgbTreeNode[];
  leaf?: number;
}

export interface AzureModelData {
  features: string[];
  model_encoding: Record<string, number>;
  threshold: number;
  yellow_threshold: number;
  base_score: number;
  fleet_medians: Record<string, number>;
  trees: XgbTreeNode[];
}

export interface AzureReadingFormValues {
  model: 'model1' | 'model2' | 'model3' | 'model4';
  age: number;
  volt: number;
  rotate: number;
  pressure: number;
  vibration: number;
  volt_mean_24h: number;
  volt_std_24h: number;
  rotate_mean_24h: number;
  rotate_std_24h: number;
  pressure_mean_24h: number;
  pressure_std_24h: number;
  vibration_mean_24h: number;
  vibration_std_24h: number;
  volt_pct_chg: number;
  rotate_pct_chg: number;
  pressure_pct_chg: number;
  vibration_pct_chg: number;
  error1_24h: number;
  error2_24h: number;
  error3_24h: number;
  error4_24h: number;
  error5_24h: number;
  days_since_comp1: number;
  days_since_comp2: number;
  days_since_comp3: number;
  days_since_comp4: number;
}

export interface AzurePredictionResult {
  prob: number;
  risk: number;
  status: MachineStatus;
  reasons: string[];
  topContributions: Array<{ feature: string; deltaProb: number }>;
}

function evalTree(node: XgbTreeNode, features: Record<string, number | null | undefined>): number {
  let curr: XgbTreeNode | undefined = node;
  while (curr) {
    if (typeof curr.leaf === 'number') {
      return curr.leaf;
    }
    const splitFeat = curr.split;
    const cond = curr.split_condition;
    if (!splitFeat || typeof cond !== 'number' || !curr.children) {
      return 0;
    }
    const val = features[splitFeat];
    let nextId: number | undefined;
    if (val === null || val === undefined || Number.isNaN(val)) {
      nextId = curr.missing;
    } else if (val < cond) {
      nextId = curr.yes;
    } else {
      nextId = curr.no;
    }
    curr = curr.children.find((c) => c.nodeid === nextId);
  }
  return 0;
}

function sigmoid(x: number): number {
  if (x >= 0) {
    const z = Math.exp(-x);
    return 1 / (1 + z);
  }
  const z = Math.exp(x);
  return z / (1 + z);
}

export function predictAzureProbability(
  features: Record<string, number | null | undefined>,
  model: AzureModelData
): number {
  const base = model.base_score > 0 && model.base_score < 1 ? model.base_score : 0.5;
  const baseMargin = Math.log(base / (1 - base));
  let sum = baseMargin;
  for (let i = 0; i < model.trees.length; i++) {
    sum += evalTree(model.trees[i], features);
  }
  return sigmoid(sum);
}

export function buildDefaultAzureValues(model: AzureModelData): AzureReadingFormValues {
  const m = model.fleet_medians;
  return {
    model: 'model3',
    age: Math.round(m.age ?? 10),
    volt: Number((m.volt ?? 170).toFixed(1)),
    rotate: Number((m.rotate ?? 450).toFixed(1)),
    pressure: Number((m.pressure ?? 100).toFixed(1)),
    vibration: Number((m.vibration ?? 40).toFixed(1)),
    volt_mean_24h: Number((m.volt_mean_24h ?? 170).toFixed(1)),
    volt_std_24h: Number((m.volt_std_24h ?? 14).toFixed(1)),
    rotate_mean_24h: Number((m.rotate_mean_24h ?? 450).toFixed(1)),
    rotate_std_24h: Number((m.rotate_std_24h ?? 40).toFixed(1)),
    pressure_mean_24h: Number((m.pressure_mean_24h ?? 100).toFixed(1)),
    pressure_std_24h: Number((m.pressure_std_24h ?? 10).toFixed(1)),
    vibration_mean_24h: Number((m.vibration_mean_24h ?? 40).toFixed(1)),
    vibration_std_24h: Number((m.vibration_std_24h ?? 5).toFixed(1)),
    volt_pct_chg: Number((m.volt_pct_chg ?? 0).toFixed(1)),
    rotate_pct_chg: Number((m.rotate_pct_chg ?? 0).toFixed(1)),
    pressure_pct_chg: Number((m.pressure_pct_chg ?? 0).toFixed(1)),
    vibration_pct_chg: Number((m.vibration_pct_chg ?? 0).toFixed(1)),
    error1_24h: 0,
    error2_24h: 0,
    error3_24h: 0,
    error4_24h: 0,
    error5_24h: 0,
    days_since_comp1: Math.round(m.days_since_comp1 ?? 30),
    days_since_comp2: Math.round(m.days_since_comp2 ?? 30),
    days_since_comp3: Math.round(m.days_since_comp3 ?? 30),
    days_since_comp4: Math.round(m.days_since_comp4 ?? 30),
  };
}

export const AZURE_BOUNDS = {
  volt: { min: 50, max: 350 },
  rotate: { min: 50, max: 1000 },
  pressure: { min: 20, max: 300 },
  vibration: { min: 5, max: 150 },
  std: { min: 0, max: 200 },
  pct_chg: { min: -95, max: 500 },
  error_count: { min: 0, max: 24 },
  days: { min: 0, max: 1000 },
  age: { min: 0, max: 60 },
} as const;

export function evaluateAzureReading(
  values: AzureReadingFormValues,
  model: AzureModelData
): AzurePredictionResult {
  const numericFields = [
    values.age,
    values.volt,
    values.rotate,
    values.pressure,
    values.vibration,
    values.volt_mean_24h,
    values.volt_std_24h,
    values.rotate_mean_24h,
    values.rotate_std_24h,
    values.pressure_mean_24h,
    values.pressure_std_24h,
    values.vibration_mean_24h,
    values.vibration_std_24h,
    values.volt_pct_chg,
    values.rotate_pct_chg,
    values.pressure_pct_chg,
    values.vibration_pct_chg,
    values.error1_24h,
    values.error2_24h,
    values.error3_24h,
    values.error4_24h,
    values.error5_24h,
    values.days_since_comp1,
    values.days_since_comp2,
    values.days_since_comp3,
    values.days_since_comp4,
  ];
  if (numericFields.some((n) => !Number.isFinite(n))) {
    throw new Error('All Azure sensor and feature values must be finite numbers.');
  }

  if (
    values.volt < AZURE_BOUNDS.volt.min ||
    values.volt > AZURE_BOUNDS.volt.max ||
    values.volt_mean_24h < AZURE_BOUNDS.volt.min ||
    values.volt_mean_24h > AZURE_BOUNDS.volt.max
  ) {
    throw new Error('Voltage must be between 50 and 350 V.');
  }
  if (
    values.rotate < AZURE_BOUNDS.rotate.min ||
    values.rotate > AZURE_BOUNDS.rotate.max ||
    values.rotate_mean_24h < AZURE_BOUNDS.rotate.min ||
    values.rotate_mean_24h > AZURE_BOUNDS.rotate.max
  ) {
    throw new Error('Rotation speed must be between 50 and 1000 rpm.');
  }
  if (
    values.pressure < AZURE_BOUNDS.pressure.min ||
    values.pressure > AZURE_BOUNDS.pressure.max ||
    values.pressure_mean_24h < AZURE_BOUNDS.pressure.min ||
    values.pressure_mean_24h > AZURE_BOUNDS.pressure.max
  ) {
    throw new Error('Pressure must be between 20 and 300 bar.');
  }
  if (
    values.vibration < AZURE_BOUNDS.vibration.min ||
    values.vibration > AZURE_BOUNDS.vibration.max ||
    values.vibration_mean_24h < AZURE_BOUNDS.vibration.min ||
    values.vibration_mean_24h > AZURE_BOUNDS.vibration.max
  ) {
    throw new Error('Vibration must be between 5 and 150 mm/s.');
  }
  if (
    values.volt_std_24h < AZURE_BOUNDS.std.min ||
    values.volt_std_24h > AZURE_BOUNDS.std.max ||
    values.rotate_std_24h < AZURE_BOUNDS.std.min ||
    values.rotate_std_24h > AZURE_BOUNDS.std.max ||
    values.pressure_std_24h < AZURE_BOUNDS.std.min ||
    values.pressure_std_24h > AZURE_BOUNDS.std.max ||
    values.vibration_std_24h < AZURE_BOUNDS.std.min ||
    values.vibration_std_24h > AZURE_BOUNDS.std.max
  ) {
    throw new Error('24h standard deviations must be between 0 and 200.');
  }
  if (
    values.volt_pct_chg < AZURE_BOUNDS.pct_chg.min ||
    values.volt_pct_chg > AZURE_BOUNDS.pct_chg.max ||
    values.rotate_pct_chg < AZURE_BOUNDS.pct_chg.min ||
    values.rotate_pct_chg > AZURE_BOUNDS.pct_chg.max ||
    values.pressure_pct_chg < AZURE_BOUNDS.pct_chg.min ||
    values.pressure_pct_chg > AZURE_BOUNDS.pct_chg.max ||
    values.vibration_pct_chg < AZURE_BOUNDS.pct_chg.min ||
    values.vibration_pct_chg > AZURE_BOUNDS.pct_chg.max
  ) {
    throw new Error('24h vs 7d percent change must be between -95% and 500%.');
  }
  if (
    [
      values.error1_24h,
      values.error2_24h,
      values.error3_24h,
      values.error4_24h,
      values.error5_24h,
    ].some((c) => c < AZURE_BOUNDS.error_count.min || c > AZURE_BOUNDS.error_count.max)
  ) {
    throw new Error('Error counts in 24h must be between 0 and 24.');
  }
  if (
    [
      values.days_since_comp1,
      values.days_since_comp2,
      values.days_since_comp3,
      values.days_since_comp4,
    ].some((d) => d < AZURE_BOUNDS.days.min || d > AZURE_BOUNDS.days.max)
  ) {
    throw new Error('Days since component replacement must be between 0 and 1000.');
  }
  if (values.age < AZURE_BOUNDS.age.min || values.age > AZURE_BOUNDS.age.max) {
    throw new Error('Machine age must be between 0 and 60 years.');
  }

  const featureInput: Record<string, number> = {
    volt: values.volt,
    rotate: values.rotate,
    pressure: values.pressure,
    vibration: values.vibration,
    volt_mean_24h: values.volt_mean_24h,
    volt_std_24h: values.volt_std_24h,
    rotate_mean_24h: values.rotate_mean_24h,
    rotate_std_24h: values.rotate_std_24h,
    pressure_mean_24h: values.pressure_mean_24h,
    pressure_std_24h: values.pressure_std_24h,
    vibration_mean_24h: values.vibration_mean_24h,
    vibration_std_24h: values.vibration_std_24h,
    volt_pct_chg: values.volt_pct_chg,
    rotate_pct_chg: values.rotate_pct_chg,
    pressure_pct_chg: values.pressure_pct_chg,
    vibration_pct_chg: values.vibration_pct_chg,
    error1_24h: values.error1_24h,
    error2_24h: values.error2_24h,
    error3_24h: values.error3_24h,
    error4_24h: values.error4_24h,
    error5_24h: values.error5_24h,
    days_since_comp1: values.days_since_comp1,
    days_since_comp2: values.days_since_comp2,
    days_since_comp3: values.days_since_comp3,
    days_since_comp4: values.days_since_comp4,
    age: values.age,
    model_code: model.model_encoding[values.model] ?? 3,
  };

  const prob = predictAzureProbability(featureInput, model);
  const risk = Number((prob * 100).toFixed(1));
  const status: MachineStatus =
    prob >= model.threshold
      ? 'red'
      : prob >= model.yellow_threshold
        ? 'yellow'
        : 'green';

  // Compute leave-one-out probability shift relative to fleet medians
  const contributions = model.features.map((feat) => {
    const medianVal = model.fleet_medians[feat];
    if (medianVal === undefined || featureInput[feat] === medianVal) {
      return { feature: feat, deltaProb: 0 };
    }
    const baselineProb = predictAzureProbability(
      { ...featureInput, [feat]: medianVal },
      model
    );
    return { feature: feat, deltaProb: prob - baselineProb };
  });

  const sortedContribs = contributions
    .slice()
    .sort((a, b) =>
      status === 'green'
        ? Math.abs(b.deltaProb) - Math.abs(a.deltaProb)
        : b.deltaProb - a.deltaProb
    );

  const reasons: string[] = [];
  const seen = new Set<string>();
  const sensorNames: Record<string, string> = {
    volt: 'Voltage',
    rotate: 'Rotation speed',
    pressure: 'Pressure',
    vibration: 'Vibration',
  };

  const addReason = (key: string, text: string) => {
    if (!seen.has(key) && reasons.length < 3) {
      seen.add(key);
      reasons.push(text);
    }
  };

  for (const item of sortedContribs) {
    if (status !== 'green' && item.deltaProb <= 0.005 && reasons.length > 0) {
      break;
    }
    const f = item.feature;
    const val = featureInput[f];
    const med = model.fleet_medians[f];

    if (f.startsWith('error') && f.endsWith('_24h') && val > 0) {
      const errName = f.replace('_24h', '');
      const cnt = Math.round(val);
      addReason(f, `${cnt} ${errName} ${cnt === 1 ? 'event' : 'events'} in the last 24 hours`);
    } else if (f.endsWith('_pct_chg') && Math.abs(val) >= 5) {
      const sensor = f.replace('_pct_chg', '');
      const dir = val >= 0 ? 'up' : 'down';
      addReason(
        `trend_${sensor}`,
        `${sensorNames[sensor]} ${dir} ${Math.abs(val).toFixed(0)}% over the last 24 hours vs the previous week`
      );
    } else if (f.startsWith('days_since_comp')) {
      const compNum = f.replace('days_since_comp', '');
      const days = Math.round(val);
      addReason(
        f,
        `Component ${compNum} last replaced ${days} ${days === 1 ? 'day' : 'days'} ago`
      );
    } else if (f in sensorNames || f.endsWith('_mean_24h')) {
      const base = f.replace('_mean_24h', '');
      const label = sensorNames[base];
      if (label && med !== undefined && Math.abs(val - med) / Math.max(1, med) >= 0.04) {
        const pct = ((val - med) / med) * 100;
        addReason(
          `med_${base}`,
          `${label} ${Math.abs(pct).toFixed(0)}% ${pct >= 0 ? 'above' : 'below'} fleet median (${med.toFixed(1)})`
        );
      }
    }
  }

  if (reasons.length === 0) {
    // Compare primary 4 sensors to fleet medians directly
    const primary = ['vibration', 'pressure', 'volt', 'rotate'] as const;
    for (const s of primary) {
      const med = model.fleet_medians[s];
      if (med && Math.abs(featureInput[s] - med) / med >= 0.08) {
        const pct = ((featureInput[s] - med) / med) * 100;
        addReason(
          `med_${s}`,
          `${sensorNames[s]} ${Math.abs(pct).toFixed(0)}% ${pct >= 0 ? 'above' : 'below'} fleet median (${med.toFixed(1)})`
        );
      }
    }
  }

  if (reasons.length === 0) {
    reasons.push('All 4 sensors are near fleet medians with 0 errors in the last 24 hours');
  }

  return {
    prob,
    risk,
    status,
    reasons,
    topContributions: sortedContribs.slice(0, 5),
  };
}
