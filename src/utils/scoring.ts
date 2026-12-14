import type {
  BaselineData,
  MachineStatus,
  MachineType,
  SensorReadings,
} from '../types/factory';

export interface NewReadingInput extends SensorReadings {
  type: MachineType;
}

export interface NewReadingEvaluation {
  risk: number;
  status: MachineStatus;
  reasons: string[];
  firedRules: string[];
  powerWatts: number;
  tempGap: number;
  overstrainProduct: number;
  overstrainLimit: number;
}

const OVERSTRAIN_LIMITS: Record<MachineType, number> = {
  L: 11000,
  M: 12000,
  H: 13000,
};

export const READING_BOUNDS = {
  air_temp: { min: 250, max: 400 },
  process_temp: { min: 250, max: 400 },
  rpm: { min: 1, max: 10000 },
  torque: { min: 0, max: 200 },
  tool_wear: { min: 0, max: 500 },
} as const;

export function evaluateNewReading(
  input: NewReadingInput,
  baseline: BaselineData
): NewReadingEvaluation {
  if (
    !Number.isFinite(input.air_temp) ||
    !Number.isFinite(input.process_temp) ||
    !Number.isFinite(input.rpm) ||
    !Number.isFinite(input.torque) ||
    !Number.isFinite(input.tool_wear)
  ) {
    throw new Error('All 5 sensor readings must be valid finite numbers.');
  }
  if (
    input.air_temp < READING_BOUNDS.air_temp.min ||
    input.air_temp > READING_BOUNDS.air_temp.max ||
    input.process_temp < READING_BOUNDS.process_temp.min ||
    input.process_temp > READING_BOUNDS.process_temp.max
  ) {
    throw new Error('Temperatures must be between 250 and 400 K.');
  }
  if (
    input.rpm < READING_BOUNDS.rpm.min ||
    input.rpm > READING_BOUNDS.rpm.max
  ) {
    throw new Error('Rotation speed must be between 1 and 10,000 rpm.');
  }
  if (
    input.torque < READING_BOUNDS.torque.min ||
    input.torque > READING_BOUNDS.torque.max
  ) {
    throw new Error('Torque must be between 0 and 200 Nm.');
  }
  if (
    input.tool_wear < READING_BOUNDS.tool_wear.min ||
    input.tool_wear > READING_BOUNDS.tool_wear.max
  ) {
    throw new Error('Tool wear must be between 0 and 500 min.');
  }

  const tempGap = Number((input.process_temp - input.air_temp).toFixed(2));
  const powerWatts = Number(
    (input.torque * input.rpm * ((2 * Math.PI) / 60)).toFixed(1)
  );
  const overstrainProduct = Number((input.tool_wear * input.torque).toFixed(1));
  const overstrainLimit = OVERSTRAIN_LIMITS[input.type];

  const firedRules: string[] = [];
  const reasons: string[] = [];

  // 1. Heat dissipation failure: temp gap < 8.6 K AND rpm < 1380
  const heatRuleFired = tempGap < 8.6 && input.rpm < 1380;
  if (heatRuleFired) {
    firedRules.push('Heat Dissipation Failure');
    reasons.push(
      `Temperature gap is ${tempGap.toFixed(1)} K (below 8.6 K) while rotation speed is ${input.rpm} rpm (below 1380 rpm)`
    );
  }

  // 2. Power failure: power < 3500 W OR power > 9000 W
  const powerRuleFired = powerWatts < 3500 || powerWatts > 9000;
  if (powerRuleFired) {
    firedRules.push('Power Failure');
    const dir = powerWatts < 3500 ? 'below 3,500 W' : 'above 9,000 W';
    reasons.push(
      `Mechanical power is ${Math.round(powerWatts).toLocaleString()} W, ${dir} operating limit`
    );
  }

  // 3. Overstrain failure: tool_wear * torque > limit (L: 11000, M: 12000, H: 13000)
  const overstrainRuleFired = overstrainProduct > overstrainLimit;
  if (overstrainRuleFired) {
    firedRules.push('Overstrain Failure');
    reasons.push(
      `Overstrain load (tool wear × torque) is ${Math.round(overstrainProduct).toLocaleString()}, above the ${overstrainLimit.toLocaleString()} limit for Type ${input.type}`
    );
  }

  // 4. Tool wear failure: tool_wear >= 200 min
  const toolWearRuleFired = input.tool_wear >= 200;
  if (toolWearRuleFired) {
    firedRules.push('Tool Wear Failure');
    reasons.push(
      `Tool wear is ${input.tool_wear} min, at or above the 200 min limit`
    );
  }

  // Warning / near-limit checks
  const nearHeat = !heatRuleFired && tempGap < 9.4 && input.rpm < 1450;
  const nearPower =
    !powerRuleFired && (powerWatts < 3850 || powerWatts > 8300);
  const nearOverstrain =
    !overstrainRuleFired && overstrainProduct > overstrainLimit * 0.85;
  const nearToolWear =
    !toolWearRuleFired && input.tool_wear >= 175 && input.tool_wear < 200;

  // Baseline deviation checks
  const means = baseline.means_healthy;
  const healthyTempGap = means.process_temp - means.air_temp;
  const torqueDeltaPct = ((input.torque - means.torque) / means.torque) * 100;
  const rpmDeltaPct = ((input.rpm - means.rpm) / means.rpm) * 100;
  const wearDeltaPct =
    ((input.tool_wear - means.tool_wear) / means.tool_wear) * 100;
  const gapDeltaPct = ((tempGap - healthyTempGap) / healthyTempGap) * 100;

  const farFromBaseline =
    Math.abs(torqueDeltaPct) >= 35 ||
    Math.abs(rpmDeltaPct) >= 22 ||
    wearDeltaPct >= 65 ||
    gapDeltaPct <= -16;

  if (nearHeat) {
    reasons.push(
      `Temperature gap (${tempGap.toFixed(1)} K) and speed (${input.rpm} rpm) are approaching the heat dissipation boundary`
    );
  }
  if (nearPower) {
    reasons.push(
      `Power draw (${Math.round(powerWatts).toLocaleString()} W) is approaching the 3,500–9,000 W limit`
    );
  }
  if (nearOverstrain) {
    reasons.push(
      `Overstrain load (${Math.round(overstrainProduct).toLocaleString()}) is above 85% of the ${overstrainLimit.toLocaleString()} limit`
    );
  }
  if (nearToolWear) {
    reasons.push(
      `Tool wear is ${input.tool_wear} min, approaching the 200 min replacement threshold`
    );
  }

  if (reasons.length === 0) {
    if (Math.abs(torqueDeltaPct) >= 20) {
      reasons.push(
        `Torque is ${Math.abs(Math.round(torqueDeltaPct))}% ${torqueDeltaPct > 0 ? 'above' : 'below'} healthy baseline (${means.torque.toFixed(1)} Nm)`
      );
    }
    if (Math.abs(rpmDeltaPct) >= 12) {
      reasons.push(
        `Rotation speed is ${Math.abs(Math.round(rpmDeltaPct))}% ${rpmDeltaPct > 0 ? 'above' : 'below'} healthy baseline (${Math.round(means.rpm)} rpm)`
      );
    }
    if (wearDeltaPct >= 40) {
      reasons.push(
        `Tool wear is ${Math.round(wearDeltaPct)}% above healthy baseline (${Math.round(means.tool_wear)} min)`
      );
    }
    if (reasons.length === 0) {
      reasons.push('All 5 sensor readings are within healthy operating ranges');
    }
  }

  let status: MachineStatus = 'green';
  let risk = 4.2;

  if (firedRules.length > 0) {
    status = 'red';
    const baseRed = Math.max(85, Math.round(baseline.threshold * 100) + 5);
    const extra = Math.min(14.9, (firedRules.length - 1) * 6.5 + (farFromBaseline ? 4.2 : 1.5));
    risk = Number(Math.min(99.9, baseRed + extra).toFixed(1));
  } else if (nearHeat || nearPower || nearOverstrain || nearToolWear || farFromBaseline) {
    status = 'yellow';
    let yellowScore = 38;
    if (nearToolWear) yellowScore += 16;
    if (nearOverstrain) yellowScore += 14;
    if (nearHeat) yellowScore += 14;
    if (nearPower) yellowScore += 12;
    if (farFromBaseline) yellowScore += 10;
    risk = Number(Math.min(78.5, yellowScore).toFixed(1));
  } else {
    status = 'green';
    const devScore =
      Math.min(15, Math.abs(torqueDeltaPct) * 0.2 + Math.abs(rpmDeltaPct) * 0.25 + Math.max(0, wearDeltaPct) * 0.08);
    risk = Number(Math.max(0.2, devScore).toFixed(1));
  }

  return {
    risk,
    status,
    reasons,
    firedRules,
    powerWatts,
    tempGap,
    overstrainProduct,
    overstrainLimit,
  };
}
