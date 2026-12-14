import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { BaselineData, HistoryRecord, ManualPage } from '../types/factory';
import {
  detectQueryLanguage,
  extractCitedPages,
  searchHistory,
  searchManual,
} from './retrieval';
import { evaluateNewReading } from './scoring';

const manual = JSON.parse(
  fs.readFileSync(path.resolve('src/data/manual.json'), 'utf8')
) as ManualPage[];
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
