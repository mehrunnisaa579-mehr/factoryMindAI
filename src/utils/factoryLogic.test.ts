import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AlertItem, BaselineData, HistoryRecord, Machine, ManualPage, WorkOrder } from '../types/factory';
import {
  detectQueryLanguage,
  extractCitedPages,
  mergeManuals,
  searchHistory,
  searchManual,
} from './retrieval';
import {
  buildDefaultAzureValues,
  evaluateAzureReading,
  predictAzureProbability,
  type AzureModelData,
} from './azureModel';
import { evaluateNewReading } from './scoring';
import { buildFallbackChatReply } from './fallbackResponses';
import { translateMachineReason } from './translations';
import {
  canAutoCreateWorkOrderForAlert,
  createAutoFallbackWorkOrder,
} from './workOrderAutomation';

const manual = JSON.parse(
  fs.readFileSync(path.resolve('src/data/manual.json'), 'utf8')
) as ManualPage[];
const manualPump = JSON.parse(
  fs.readFileSync(path.resolve('src/data/manual_pump.json'), 'utf8')
) as ManualPage[];
const mergedManuals = mergeManuals(manual, manualPump);
const azureModel = JSON.parse(
  fs.readFileSync(path.resolve('src/data/azure_model.json'), 'utf8')
) as AzureModelData;
const parityCases = JSON.parse(
  fs.readFileSync(path.resolve('src/data/parity_cases.json'), 'utf8')
) as Array<{ features: Record<string, number>; python_prob: number }>;
const history = JSON.parse(
  fs.readFileSync(path.resolve('src/data/history.json'), 'utf8')
) as HistoryRecord[];
const baseline = JSON.parse(
  fs.readFileSync(path.resolve('src/data/baseline.json'), 'utf8')
) as BaselineData;

test('detectQueryLanguage identifies Roman Urdu, Urdu script, and English', () => {
  assert.equal(
    detectQueryLanguage('motor bohat garam ho rahi hai aur awaaz aa rahi hai'),
    'roman_urdu'
  );
  assert.equal(
    detectQueryLanguage('موٹر بہت گرم ہو رہی ہے اور آواز آ رہی ہے'),
    'urdu_script'
  );
  assert.equal(
    detectQueryLanguage('Motor bearings are noisy and running hot'),
    'english'
  );
});

test('searchManual maps Roman Urdu overheating + noise to Troubleshooting page 20', () => {
  const results = searchManual(
    'motor bohat garam ho rahi hai aur awaaz aa rahi hai',
    manual,
    3
  );
  assert.equal(results.length, 3);
  const pages = results.map((r) => r.page);
  assert.ok(pages.includes(20), `Expected page 20 in ${JSON.stringify(pages)}`);
});

test('searchManual returns empty array for unrelated out-of-scope topic', () => {
  const results = searchManual('espresso coffee boiler recipe', manual, 3);
  assert.equal(results.length, 0);
});

test('searchHistory matches selected machine ID M-014 and symptom keywords', () => {
  const byMachine = searchHistory('spindle vibration', 'M-014', history, 3);
  assert.ok(byMachine.length >= 1);
  assert.equal(byMachine[0].machine_id, 'M-014');
});

test('extractCitedPages extracts manual page numbers cleanly', () => {
  assert.deepEqual(
    extractCitedPages('Check vent holes (Manual, page 20) and lock out power (Manual, page 7).'),
    [7, 20]
  );
});

test('evaluateNewReading triggers red status for tool wear >= 200 and heat dissipation failure', () => {
  const res = evaluateNewReading(
    {
      type: 'L',
      air_temp: 302.0,
      process_temp: 309.5, // gap 7.5 < 8.6
      rpm: 1320, // < 1380 -> HDF
      torque: 55.0,
      tool_wear: 215, // >= 200 -> TWF & 215*55 = 11825 > 11000 -> OSF
    },
    baseline
  );
  assert.equal(res.status, 'red');
  assert.ok(res.risk >= 80);
  assert.ok(res.firedRules.includes('Heat Dissipation Failure'));
  assert.ok(res.firedRules.includes('Tool Wear Failure'));
  assert.ok(res.firedRules.includes('Overstrain Failure'));
});

test('evaluateNewReading triggers yellow status near tool wear limit without firing rules', () => {
  const res = evaluateNewReading(
    {
      type: 'M',
      air_temp: 300.0,
      process_temp: 310.0,
      rpm: 1540,
      torque: 40.0,
      tool_wear: 185, // near 200 limit
    },
    baseline
  );
  assert.equal(res.status, 'yellow');
  assert.ok(res.risk >= 35 && res.risk < 80);
});

test('evaluateNewReading returns green status for healthy baseline values', () => {
  const res = evaluateNewReading(
    {
      type: 'L',
      air_temp: 300.0,
      process_temp: 310.0,
      rpm: 1541,
      torque: 39.6,
      tool_wear: 106,
    },
    baseline
  );
  assert.equal(res.status, 'green');
  assert.ok(res.risk < 25);
});

test('searchHistory uses whole-word matching so calibrate does not match calibrated', () => {
  const results = searchHistory(
    'How do I calibrate an industrial espresso boiler?',
    null,
    history,
    3
  );
  assert.equal(results.length, 0);
});

test('searchManual ignores sound pressure when querying Urdu or English hydraulic pressure', () => {
  assert.equal(searchManual('مشین کا دباؤ کم ہے', manual, 3).length, 0);
  assert.equal(searchManual('hydraulic pressure problem', manual, 3).length, 0);
  assert.equal(searchManual('pressure', manual, 3).length, 0);
});

test('evaluateNewReading rejects non-finite and implausible sensor readings', () => {
  assert.throws(() =>
    evaluateNewReading(
      { type: 'L', air_temp: Number.NaN, process_temp: 310, rpm: 1500, torque: 40, tool_wear: 100 },
      baseline
    )
  );
  assert.throws(() =>
    evaluateNewReading(
      { type: 'L', air_temp: 200, process_temp: 310, rpm: 1500, torque: 40, tool_wear: 100 },
      baseline
    )
  );
  assert.throws(() =>
    evaluateNewReading(
      { type: 'L', air_temp: 300, process_temp: 310, rpm: 0, torque: 40, tool_wear: 100 },
      baseline
    )
  );
  assert.throws(() =>
    evaluateNewReading(
      { type: 'L', air_temp: 300, process_temp: 310, rpm: 1500, torque: 250, tool_wear: 100 },
      baseline
    )
  );
  assert.throws(() =>
    evaluateNewReading(
      { type: 'L', air_temp: 300, process_temp: 310, rpm: 1500, torque: 40, tool_wear: 550 },
      baseline
    )
  );
});

test('buildFallbackChatReply cites only retrieved pages and includes snippet excerpt in Urdu/Roman Urdu', () => {
  const retrieved = searchManual('motor bohat garam ho rahi hai', manual, 3);
  const retrievedPageNums = new Set(retrieved.map((p) => p.page));
  const romanReply = buildFallbackChatReply('motor bohat garam ho rahi hai', 'roman_urdu', retrieved, []);
  const urduReply = buildFallbackChatReply('موٹر بہت گرم ہو رہی ہے', 'urdu_script', retrieved, []);

  for (const cited of extractCitedPages(romanReply)) {
    assert.ok(retrievedPageNums.has(cited), `Unexpected unretrieved page ${cited}`);
  }
  for (const cited of extractCitedPages(urduReply)) {
    assert.ok(retrievedPageNums.has(cited), `Unexpected unretrieved page ${cited}`);
  }
  assert.ok(romanReply.includes('excerpt:'));
  assert.ok(urduReply.includes('اقتباس:'));
});

test('evaluateNewReading enforces exact plausibility bounds and accepts valid boundary values', () => {
  // Valid boundary values (temperatures 250..400, rpm 1..10000, torque 0..200, tool_wear 0..500)
  const lowValid = evaluateNewReading(
    { type: 'L', air_temp: 250, process_temp: 250, rpm: 1, torque: 0, tool_wear: 0 },
    baseline
  );
  assert.equal(lowValid.status, 'red'); // heat & power rules fire at 0 W / 1 rpm

  const highValid = evaluateNewReading(
    { type: 'H', air_temp: 400, process_temp: 400, rpm: 10000, torque: 200, tool_wear: 500 },
    baseline
  );
  assert.equal(highValid.status, 'red');

  // Out-of-bounds and non-finite rejections
  const invalidCases = [
    { type: 'L' as const, air_temp: 249.9, process_temp: 310, rpm: 1500, torque: 40, tool_wear: 100 },
    { type: 'L' as const, air_temp: 300, process_temp: 400.1, rpm: 1500, torque: 40, tool_wear: 100 },
    { type: 'L' as const, air_temp: 300, process_temp: 310, rpm: 0, torque: 40, tool_wear: 100 },
    { type: 'L' as const, air_temp: 300, process_temp: 310, rpm: 10001, torque: 40, tool_wear: 100 },
    { type: 'L' as const, air_temp: 300, process_temp: 310, rpm: 1500, torque: -0.1, tool_wear: 100 },
    { type: 'L' as const, air_temp: 300, process_temp: 310, rpm: 1500, torque: 200.1, tool_wear: 100 },
    { type: 'L' as const, air_temp: 300, process_temp: 310, rpm: 1500, torque: 40, tool_wear: -1 },
    { type: 'L' as const, air_temp: 300, process_temp: 310, rpm: 1500, torque: 40, tool_wear: 500.1 },
    { type: 'L' as const, air_temp: Infinity, process_temp: 310, rpm: 1500, torque: 40, tool_wear: 100 },
  ];

  for (const invalid of invalidCases) {
    assert.throws(() => evaluateNewReading(invalid, baseline));
  }
});

test('auto work order creation links alert and prevents duplicate creation for the same alert', () => {
  const processedAlertIds = new Set<string>();
  const existingWorkOrders: WorkOrder[] = [];
  const existingAlerts: AlertItem[] = [];
  const sampleAlert: AlertItem = {
    id: 'alert-sim-M-010-1',
    machine_id: 'M-010',
    risk: 94.8,
    reasons: ['Simulated bearing vibration & overheating fault (demo)'],
    time: '12:00 PM',
    simulated: true,
  };
  const sampleMachine: Machine = {
    id: 'M-010',
    type: 'L',
    risk: 94.8,
    status: 'red',
    reasons: sampleAlert.reasons,
    age: 10,
    model: 'model3',
    snapshot_timestamp: '2015-09-18 03:00:00',
    actual_failure_next_24h: true,
    failed_component: 'comp2',
    readings: { volt: 170, rotate: 440, pressure: 100, vibration: 41 },
  };

  const first = createAutoFallbackWorkOrder({
    alert: sampleAlert,
    machine: sampleMachine,
    existingWorkOrders,
    existingAlerts,
    processedAlertIds,
  });
  assert.ok(first !== null);
  assert.equal(first.workOrder.work_order_id, 'WO-0001');
  assert.equal(first.linkedAlert.work_order_id, 'WO-0001');

  // Repeating for the same alert (via processedAlertIds, linkedAlert, or existingAlerts) must be blocked
  const secondViaSet = createAutoFallbackWorkOrder({
    alert: sampleAlert,
    machine: sampleMachine,
    existingWorkOrders: [first.workOrder],
    existingAlerts: [first.linkedAlert],
    processedAlertIds,
  });
  assert.equal(secondViaSet, null);

  assert.equal(
    canAutoCreateWorkOrderForAlert(first.linkedAlert, new Set<string>(), []),
    false
  );
  assert.equal(
    canAutoCreateWorkOrderForAlert(sampleAlert, new Set<string>(), [first.linkedAlert]),
    false
  );
});

test('translateMachineReason translates sensor delta patterns to Urdu and preserves unmatched text', () => {
  assert.equal(
    translateMachineReason('Temperature gap 9% above normal', 'ur'),
    'درجہ حرارت کا فرق معمول سے 9% زیادہ'
  );
  assert.equal(
    translateMachineReason('Rotation speed 13% below normal', 'ur'),
    'گردش کی رفتار معمول سے 13% کم'
  );
  assert.equal(
    translateMachineReason('All 5 sensor readings are within healthy operating ranges', 'ur'),
    'تمام 5 سینسر ریڈنگز درست حدود کے اندر ہیں'
  );
  assert.equal(
    translateMachineReason('Simulated bearing vibration & overheating fault (demo)', 'ur'),
    'Simulated bearing vibration & overheating fault (demo)'
  );
  assert.equal(
    translateMachineReason('Temperature gap 9% above normal', 'en'),
    'Temperature gap 9% above normal'
  );
});

test('predictAzureProbability matches all 200 Python XGBoost parity cases within 1e-4', () => {
  assert.equal(parityCases.length, 200);
  let maxDiff = 0;
  for (let i = 0; i < parityCases.length; i++) {
    const c = parityCases[i];
    const tsProb = predictAzureProbability(c.features, azureModel);
    const diff = Math.abs(tsProb - c.python_prob);
    if (diff > maxDiff) maxDiff = diff;
    assert.ok(
      diff < 1e-4,
      `Parity mismatch at index ${i}: ts=${tsProb}, py=${c.python_prob}, diff=${diff}`
    );
  }
  assert.ok(maxDiff < 1e-4);
});

test('evaluateAzureReading validates plausible bounds and scores fleet readings', () => {
  const defaults = buildDefaultAzureValues(azureModel);
  assert.throws(() =>
    evaluateAzureReading(
      {
        ...defaults,
        pressure: 15, // out of bounds [20, 300]
      },
      azureModel
    )
  );

  const healthy = evaluateAzureReading(defaults, azureModel);
  assert.equal(healthy.status, 'green');
  assert.ok(healthy.risk >= 0 && healthy.risk <= 100);
  assert.ok(healthy.reasons.length >= 1);
});

test('mergeManuals retrieves Pump manual citations and extractCitedPages handles them', () => {
  const results = searchManual('pump mechanical seal leaking liquid', mergedManuals, 3);
  assert.ok(results.length >= 1);
  assert.ok(
    results.some((r) => r.manual === 'pump' && r.citation.startsWith('Pump manual, p.')),
    `Expected pump citation, got ${JSON.stringify(results.map((r) => r.citation))}`
  );
  assert.deepEqual(
    extractCitedPages('Check vent holes (ABB motor manual, p.20) and seal (Pump manual, p.32).'),
    [20, 32]
  );
});
