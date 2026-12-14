import fs from 'node:fs';
import path from 'node:path';
import type { ManualPage } from '../src/types/factory';
import { searchManual } from '../src/utils/retrieval';

interface EvalCase {
  id: string;
  language: string;
  topic: string;
  question: string;
  expected_pages: number[];
  out_of_scope: boolean;
}

const root = path.resolve(import.meta.dirname, '..');
const manual = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/manual.json'), 'utf8')
) as ManualPage[];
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
  question: string;
}
const failures: FailureRow[] = [];

for (const c of cases) {
  const results = searchManual(c.question, manual, 3);
  const gotPages = results.map((r) => r.page);

  if (c.out_of_scope) {
    if (gotPages.length === 0) {
      correctRefusals += 1;
    } else {
      failures.push({
        id: c.id,
        language: c.language,
        issue: 'False positive on out-of-scope',
        expected: '[] (refusal)',
        got: `[${gotPages.join(', ')}] (scores: ${results.map((r) => r.score).join(', ')})`,
        question: c.question,
      });
    }
    continue;
  }

  const top1Hit = gotPages.length > 0 && c.expected_pages.includes(gotPages[0]);
  const top3Hit = gotPages.some((p) => c.expected_pages.includes(p));
  if (top1Hit) top1Hits += 1;
  if (top3Hit) top3Hits += 1;

  if (!top1Hit || !top3Hit) {
    failures.push({
      id: c.id,
      language: c.language,
      issue: !top3Hit ? 'Top-3 miss' : 'Top-1 miss (in Top-3)',
      expected: `[${c.expected_pages.join(', ')}]`,
      got: `[${gotPages.join(', ')}] (scores: ${results.map((r) => r.score).join(', ')})`,
      question: c.question,
    });
  }
}

const pct = (n: number, d: number) => `${((n / d) * 100).toFixed(1)}%`;

console.log('=== Retrieval Evaluation Report ===');
console.log(`Total questions:        ${cases.length} (${inScope.length} in-scope, ${outOfScope.length} out-of-scope)`);
console.log(`Top-1 hit rate:         ${top1Hits}/${inScope.length} (${pct(top1Hits, inScope.length)})`);
console.log(`Top-3 hit rate:         ${top3Hits}/${inScope.length} (${pct(top3Hits, inScope.length)})`);
console.log(`Out-of-scope refusals:  ${correctRefusals}/${outOfScope.length} (${pct(correctRefusals, outOfScope.length)})`);
console.log('');

if (failures.length === 0) {
  console.log('Failures: 0 (all cases passed)');
} else {
  console.log(`Failures (${failures.length}):`);
  console.log('ID    | Lang       | Issue                       | Expected       | Got');
  console.log('------|------------|-----------------------------|----------------|--------------------------');
  for (const f of failures) {
    console.log(
      `${f.id.padEnd(5)} | ${f.language.padEnd(10)} | ${f.issue.padEnd(27)} | ${f.expected.padEnd(14)} | ${f.got}`
    );
  }
}

