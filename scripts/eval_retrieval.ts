import fs from 'node:fs';
import path from 'node:path';
import type { ManualKind, ManualPage } from '../src/types/factory';
import { mergeManuals, searchManual } from '../src/utils/retrieval';

interface EvalCase {
  id: string;
  language: string;
  topic: string;
  question: string;
  expected_pages: number[];
  expected_manual?: ManualKind;
  out_of_scope: boolean;
}

const root = path.resolve(import.meta.dirname, '..');
const abbManual = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/manual.json'), 'utf8')
) as ManualPage[];
const pumpManual = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/manual_pump.json'), 'utf8')
) as ManualPage[];
const mergedManual = mergeManuals(abbManual, pumpManual);

const cases = JSON.parse(
  fs.readFileSync(path.join(root, 'tests/retrieval_eval.json'), 'utf8')
) as EvalCase[];

const inScope = cases.filter((c) => !c.out_of_scope);
const outOfScope = cases.filter((c) => c.out_of_scope);

let top1Hits = 0;
let top3Hits = 0;
let correctRefusals = 0;

interface FailureRow {
  id: string;
  language: string;
  issue: string;
  expected: string;
  got: string;
}
const failures: FailureRow[] = [];

for (const c of cases) {
  const results = searchManual(c.question, mergedManual, 3);
  const expectedManual = c.expected_manual ?? 'abb';

  if (c.out_of_scope) {
    if (results.length === 0) {
      correctRefusals += 1;
    } else {
      failures.push({
        id: c.id,
        language: c.language,
        issue: 'False positive on out-of-scope',
        expected: '[] (refusal)',
        got: `[${results.map((r) => `${r.manual}:${r.page}`).join(', ')}] (scores: ${results.map((r) => r.score).join(', ')})`,
      });
    }
    continue;
  }

  const top1Hit =
    results.length > 0 &&
    results[0].manual === expectedManual &&
    c.expected_pages.includes(results[0].page);
  const top3Hit = results.some(
    (r) => r.manual === expectedManual && c.expected_pages.includes(r.page)
  );
  if (top1Hit) top1Hits += 1;
  if (top3Hit) top3Hits += 1;

  if (!top1Hit || !top3Hit) {
    failures.push({
      id: c.id,
      language: c.language,
      issue: !top3Hit ? 'Top-3 miss' : 'Top-1 miss (in Top-3)',
      expected: `${expectedManual}:[${c.expected_pages.join(', ')}]`,
      got: `[${results.map((r) => `${r.manual}:${r.page}`).join(', ')}] (scores: ${results.map((r) => r.score).join(', ')})`,
    });
  }
}

const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(1)}%`;

console.log('=== Merged Manuals Retrieval Evaluation Report ===');
console.log(`Total questions:        ${cases.length} (${inScope.length} in-scope, ${outOfScope.length} out-of-scope)`);
console.log(`Top-1 hit rate:         ${top1Hits}/${inScope.length} (${pct(top1Hits, inScope.length)})`);
console.log(`Top-3 hit rate:         ${top3Hits}/${inScope.length} (${pct(top3Hits, inScope.length)})`);
console.log(`Out-of-scope refusals:  ${correctRefusals}/${outOfScope.length} (${pct(correctRefusals, outOfScope.length)})`);
console.log('');

if (failures.length === 0) {
  console.log('Failures: 0 (all cases passed)');
} else {
  console.log(`Failures (${failures.length}):`);
  console.log('ID         | Lang        | Issue                       | Expected             | Got');
  console.log('-----------|-------------|-----------------------------|----------------------|--------------------------');
  for (const f of failures) {
    console.log(
      `${f.id.padEnd(10)} | ${f.language.padEnd(11)} | ${f.issue.padEnd(27)} | ${f.expected.padEnd(20)} | ${f.got}`
    );
  }
}
