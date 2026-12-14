import type {
  HistoryRecord,
  ManualKind,
  ManualPage,
  QueryLanguage,
  RetrievedPage,
} from '../types/factory';

export function mergeManuals(
  abbPages: ManualPage[],
  pumpPages: ManualPage[]
): ManualPage[] {
  return [
    ...abbPages.map((p) => ({
      ...p,
      manual: 'abb' as ManualKind,
      manualLabel: 'ABB motor manual',
    })),
    ...pumpPages.map((p) => ({
      ...p,
      manual: 'pump' as ManualKind,
      manualLabel: 'Pump manual',
    })),
  ];
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
  'could', 'can', 'may', 'might', 'must', 'to', 'of', 'in', 'for', 'on', 'with',
  'at', 'by', 'from', 'as', 'into', 'about', 'what', 'why', 'how', 'when',
  'where', 'which', 'who', 'this', 'that', 'these', 'those', 'it', 'its', 'my',
  'your', 'our', 'we', 'you', 'they', 'i', 'me', 'please', 'check', 'tell',
  'use', 'used', 'using', 'below', 'above', 'very', 'much', 'before', 'after',
  'during', 'while', 'machine', 'industrial', 'system', 'problem', 'issue',
  'hai', 'hain', 'ho', 'raha', 'rahi', 'rahe', 'kar', 'karein', 'karna', 'karne',
  'kya', 'kyun', 'kaise', 'konsi', 'kitni', 'aur', 'mein', 'se', 'ko', 'ka', 'ki', 'ke',
  'bohat', 'bahut', 'zyada', 'kam', 'abhi', 'ye', 'yeh', 'woh', 'aa', 'rhi',
  'rha', 'rhe', 'nahi', 'nhi', 'bhi', 'per', 'par', 'pe', 'lag', 'jata', 'jati',
  'chahiye', 'baad', 'pehle', 'shuru', 'kaam', 'bar', 'dalni', 'gayi', 'chalte',
]);

export const KEYWORD_SYNONYMS: Record<string, string[]> = {
  // Roman Urdu -> English technical keywords
  garam: ['overheat', 'overheats', 'overheating', 'hot', 'temperature', 'thermal', 'heat'],
  garm: ['overheat', 'overheats', 'overheating', 'hot', 'temperature', 'thermal', 'heat'],
  tapish: ['temperature', 'thermal', 'overheat', 'heat'],
  awaaz: ['noise', 'noisy', 'scraping', 'humming', 'grinding', 'squeal', 'sound', 'bearing'],
  awaz: ['noise', 'noisy', 'scraping', 'humming', 'grinding', 'squeal', 'sound', 'bearing'],
  shor: ['noise', 'noisy', 'scraping', 'sound'],
  thandi: ['cool', 'cooling', 'airflow', 'fan', 'ventilation'],
  thanda: ['cool', 'cooling', 'airflow', 'fan', 'ventilation'],
  hawa: ['air', 'airflow', 'ventilation', 'cooling', 'fan'],
  rasta: ['openings', 'vent', 'vents', 'holes', 'airflow', 'ventilation'],
  raasta: ['openings', 'vent', 'vents', 'holes', 'airflow', 'ventilation'],
  saaf: ['clean', 'dirt', 'ventilation', 'openings'],
  safai: ['clean', 'dirt', 'ventilation', 'openings'],
  bearing: ['bearing', 'bearings', 'roller', 'ball'],
  birang: ['bearing', 'bearings', 'roller', 'ball'],
  pressure: ['pressure', 'hydraulic', 'pneumatic', 'pump'],
  dabao: ['pressure', 'hydraulic', 'pneumatic', 'pump'],
  vibration: ['vibrate', 'vibrates', 'vibration', 'misaligned', 'alignment', 'unbalance'],
  kampan: ['vibrate', 'vibrates', 'vibration', 'alignment'],
  hilna: ['vibrate', 'vibrates', 'vibration', 'loose', 'alignment'],
  tel: ['oil', 'grease', 'lubricant', 'lubricants', 'lubrication', 'regreasing'],
  grease: ['grease', 'lubricant', 'lubricants', 'lubrication', 'regreasing', 'regreasable'],
  chiknai: ['grease', 'lubricant', 'lubricants', 'lubrication'],
  dair: ['intervals', 'interval', 'hours', 'lubrication'],
  leak: ['leak', 'seal', 'seals', 'condensation', 'drain'],
  risna: ['leak', 'seal', 'seals'],
  band: ['stop', 'stall', 'dies', 'blocked', 'openings'],
  ruk: ['stop', 'stall', 'stalls', 'fails', 'start'],
  chalta: ['start', 'running', 'fails', 'operation'],
  start: ['start', 'starting', 'fails', 'overload'],
  fuse: ['fuse', 'fuses', 'blown', 'overload'],
  trip: ['trip', 'trips', 'overload', 'relay'],
  pankha: ['fan', 'airflow', 'cooling', 'ventilation', 'rubbing'],
  fan: ['fan', 'airflow', 'cooling', 'ventilation', 'rubbing'],
  bijli: ['disconnect', 'voltage', 'power', 'supply', 'fuse'],
  lockout: ['lock out', 'disconnect', 'energized', 'warning', 'safety'],
  hidayat: ['instructions', 'safety', 'warning', 'observe', 'disconnect'],
  hifazat: ['safety', 'warning', 'disconnect', 'lock out'],
  nami: ['damp', 'dampness', 'condensation', 'insulation', 'oven', 'drain'],
  megger: ['insulation', 'resistance', '100', '500', 'oven'],
  taar: ['cable', 'cables', 'wiring', 'terminal', 'connections'],
  motor: ['motor', 'stator', 'rotor', 'winding', 'shaft'],
  // English expansions
  overheat: ['overheats', 'overheating', 'hot', 'thermal', 'heat'],
  overheats: ['overheat', 'overheating', 'hot', 'thermal', 'heat'],
  overheating: ['overheat', 'overheats', 'hot', 'thermal', 'heat'],
  hot: ['overheat', 'overheats', 'temperature', 'thermal', 'heat'],
  casing: ['casing', 'outer', 'frame', 'hot'],
  noise: ['noise', 'noisy', 'scraping', 'humming', 'grinding', 'squeal'],
  noisy: ['noise', 'noisy', 'scraping', 'humming'],
  vibrate: ['vibrate', 'vibrates', 'vibration', 'alignment', 'unbalance'],
  vibrates: ['vibrate', 'vibrates', 'vibration', 'alignment', 'unbalance'],
  vibrating: ['vibrate', 'vibrates', 'vibration', 'alignment', 'unbalance'],
  oil: ['grease', 'lubricant', 'lubricants', 'lubrication'],
  lubrication: ['lubrication', 'grease', 'lubricant', 'lubricants', 'regreasing', 'regreasable', 'intervals'],
  interval: ['intervals', 'hours', 'lubrication'],
  intervals: ['intervals', 'hours', 'lubrication'],
  damp: ['damp', 'dampness', 'oven', 'drying', 'insulation'],
  dry: ['dried', 'drying', 'oven', 'insulation'],
  stall: ['stalls', 'overload', 'phase', 'voltage'],
  lock: ['lock out', 'disconnect', 'energized', 'warning'],
  safety: ['safety', 'warning', 'disconnect', 'lock out', 'energized', 'terminal'],
  airflow: ['airflow', 'air flow', 'ventilation', 'fan', 'openings'],
  cooling: ['cooling', 'airflow', 'air flow', 'ventilation', 'fan'],
  ventilation: ['ventilation', 'airflow', 'openings', 'dirt', 'vent'],
  // Pump / pressure / fluid terms (for merged Series e-82 pump manual)
  pump: ['pump', 'centrifugal', 'impeller', 'volute', 'suction', 'discharge'],
  pani: ['liquid', 'fluid', 'water', 'flow', 'delivers', 'priming', 'suction'],
  paani: ['liquid', 'fluid', 'water', 'flow', 'delivers', 'priming', 'suction'],
  cavitation: ['cavitation', 'npsh', 'suction', 'noise', 'vibrations', 'vaporization'],
  priming: ['priming', 'prime', 'air bubbles', 'suction', 'liquid', 'vent'],
  suction: ['suction', 'npsh', 'priming', 'cavitation', 'discharge'],
  seal: ['mechanical seal', 'seal', 'leaking', 'leak', 'insert'],
  mechanical: ['mechanical seal', 'mechanical', 'seal'],
  leaking: ['leaking', 'leak', 'mechanical seal', 'delivery pipe'],
  // Urdu script keywords
  'گرم': ['overheat', 'overheats', 'overheating', 'hot', 'temperature', 'thermal', 'heat'],
  'آواز': ['noise', 'noisy', 'scraping', 'humming', 'sound'],
  'شور': ['noise', 'noisy', 'scraping'],
  'ٹھنڈی': ['cool', 'cooling', 'airflow', 'fan', 'ventilation'],
  'بیرنگ': ['bearing', 'bearings', 'roller', 'ball'],
  'دباؤ': ['pressure', 'minimum pressure', 'pressure switch', 'discharge', 'suction'],
  'کمپن': ['vibrate', 'vibrates', 'vibration', 'vibrations', 'misaligned'],
  'تیل': ['oil', 'grease', 'lubricant', 'lubrication'],
  'گریس': ['grease', 'lubricant', 'lubricants', 'lubrication', 'regreasing'],
  'لیک': ['leaking', 'leak', 'mechanical seal', 'seal', 'seals'],
  'بند': ['stop', 'stall', 'dies', 'blocked', 'openings', 'clogged'],
  'موٹر': ['motor', 'stator', 'rotor', 'winding', 'shaft'],
  'پمپ': ['pump', 'centrifugal', 'impeller', 'suction', 'discharge'],
  'پانی': ['liquid', 'fluid', 'flow', 'delivers', 'priming', 'suction'],
  'مائع': ['liquid', 'flow', 'delivers', 'priming', 'suction'],
  'سیل': ['mechanical seal', 'seal', 'leaking', 'leak'],
  'مکینیکل': ['mechanical seal', 'mechanical'],
  'پنکھا': ['fan', 'airflow', 'cooling', 'ventilation'],
  'بجلی': ['disconnect', 'voltage', 'power', 'supply', 'fuse'],
  'ہوا': ['air', 'airflow', 'ventilation', 'cooling', 'fan'],
  'راستہ': ['openings', 'vent', 'vents', 'holes', 'airflow', 'ventilation'],
  'اسٹارٹ': ['start', 'starting', 'fails', 'overload'],
  'نمی': ['damp', 'dampness', 'condensation', 'insulation', 'oven'],
};

const MULTI_WORD_PHRASES: Array<{ phrase: string; bonus: number; triggers?: string[] }> = [
  { phrase: 'motor overheats while running', bonus: 6.5 },
  { phrase: 'motor overheats', bonus: 4.5, triggers: ['overheat', 'overheats', 'overheating'] },
  { phrase: 'fails to start', bonus: 6.0, triggers: ['start', 'fails'] },
  { phrase: 'lock out', bonus: 5.5, triggers: ['lock out', 'lockout', 'disconnect', 'safety'] },
  { phrase: 'disconnect and lock out', bonus: 6.5, triggers: ['lock out', 'lockout', 'disconnect', 'safety'] },
  { phrase: 'terminal box', bonus: 4.0, triggers: ['terminal', 'safety', 'energized'] },
  { phrase: 'while energized', bonus: 4.5, triggers: ['energized', 'safety', 'disconnect'] },
  { phrase: 'insulation resistance', bonus: 6.5, triggers: ['insulation', 'resistance'] },
  { phrase: 'oven dried', bonus: 5.0, triggers: ['oven', 'damp', 'dampness', 'dried'] },
  { phrase: 'bearing temperature', bonus: 4.5, triggers: ['bearing', 'bearings', 'temperature'] },
  { phrase: 'hot bearings', bonus: 5.0, triggers: ['bearing', 'bearings', 'hot', 'overheat'] },
  { phrase: 'scraping noise', bonus: 5.0, triggers: ['noise', 'scraping'] },
  { phrase: 'noisy operation', bonus: 4.5, triggers: ['noise', 'noisy'] },
  { phrase: 'motor vibrates', bonus: 4.5, triggers: ['vibrate', 'vibrates', 'vibration'] },
  { phrase: 'ventilation openings', bonus: 5.0, triggers: ['ventilation', 'openings', 'airflow'] },
  { phrase: 'open vent holes', bonus: 5.0, triggers: ['ventilation', 'openings', 'vent', 'airflow'] },
  { phrase: 'air flow', bonus: 4.0, triggers: ['airflow', 'air', 'cooling', 'ventilation'] },
  { phrase: 'lubrication intervals', bonus: 5.0, triggers: ['lubrication', 'intervals', 'interval'] },
  { phrase: 'regreasable bearings', bonus: 5.5, triggers: ['regreasable', 'regreasing', 'grease', 'bearing', 'bearings'] },
  { phrase: 'overload trips', bonus: 5.0, triggers: ['overload', 'trips', 'trip'] },
  { phrase: 'blown fuses', bonus: 5.0, triggers: ['fuse', 'fuses', 'blown'] },
  { phrase: 'outer casing', bonus: 4.0, triggers: ['casing', 'outer', 'hot'] },
  { phrase: 'mechanical seal is leaking', bonus: 7.0, triggers: ['mechanical seal', 'seal', 'leaking', 'leak'] },
  { phrase: 'mechanical seal', bonus: 5.5, triggers: ['mechanical seal', 'seal', 'leaking', 'leak'] },
  { phrase: 'too little or no liquid', bonus: 6.5, triggers: ['liquid', 'flow', 'delivers', 'cavitation', 'priming'] },
  { phrase: 'minimum pressure', bonus: 6.0, triggers: ['pressure', 'minimum pressure', 'liquid'] },
  { phrase: 'pressure switch', bonus: 5.5, triggers: ['pressure', 'pressure switch'] },
  { phrase: 'prime the pump', bonus: 5.5, triggers: ['priming', 'prime', 'air bubbles'] },
  { phrase: 'excessive noise and/or vibrations', bonus: 5.5, triggers: ['cavitation', 'noise', 'vibrations'] },
];

const ROMAN_URDU_MARKERS = new Set([
  'hai', 'hain', 'ho', 'raha', 'rahi', 'rahe', 'bohat', 'bahut', 'aur',
  'garam', 'garm', 'awaaz', 'awaz', 'thandi', 'thanda', 'tel', 'band',
  'kar', 'karein', 'karna', 'kya', 'kyun', 'kaise', 'nahi', 'nhi', 'masla',
  'kharab', 'chal', 'chalta', 'chalti', 'ruk', 'pankha', 'bijli', 'kampan',
  'dabao', 'zyada', 'kam', 'mein', 'se', 'ki', 'ka', 'ke', 'hawa', 'rasta',
  'nami', 'hidayat', 'lockout', 'konsi', 'kitni', 'dair', 'pehle', 'shuru',
  'pani', 'paani', 'pump', 'leak',
]);

export function detectQueryLanguage(query: string): QueryLanguage {
  if (/[\u0600-\u06FF]/.test(query)) {
    return 'urdu_script';
  }
  const tokens = query
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  let romanHits = 0;
  for (const token of tokens) {
    if (ROMAN_URDU_MARKERS.has(token)) {
      romanHits += 1;
    }
  }
  if (romanHits >= 2 || (tokens.length <= 4 && romanHits >= 1)) {
    return 'roman_urdu';
  }
  return 'english';
}

interface ConceptGroup {
  sourceToken: string;
  terms: string[];
}

function extractConceptGroups(query: string): ConceptGroup[] {
  const cleaned = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const groups: ConceptGroup[] = [];
  const seenSources = new Set<string>();

  for (const rawToken of cleaned) {
    if (rawToken.length < 2) continue;
    if (STOP_WORDS.has(rawToken)) continue;
    if (/^\d+$/.test(rawToken)) continue; // pure numbers like "120" should not match table rows alone
    if (seenSources.has(rawToken)) continue;
    seenSources.add(rawToken);

    const terms = new Set<string>();
    const mapped = KEYWORD_SYNONYMS[rawToken];
    if (mapped) {
      for (const word of mapped) {
        terms.add(word);
      }
    }
    if (/^[a-z0-9-]+$/i.test(rawToken)) {
      terms.add(rawToken);
    }

    if (terms.size > 0) {
      groups.push({ sourceToken: rawToken, terms: Array.from(terms) });
    }
  }

  return groups;
}

export function extractKeywords(query: string): string[] {
  const keywords = new Set<string>();
  for (const group of extractConceptGroups(query)) {
    for (const t of group.terms) {
      keywords.add(t);
    }
  }
  return Array.from(keywords);
}

function buildSnippet(text: string, matchedKeywords: string[]): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 240) return clean;

  const lower = clean.toLowerCase();
  let bestIdx = 0;
  for (const kw of matchedKeywords) {
    const idx = lower.indexOf(kw.toLowerCase());
    if (idx !== -1) {
      bestIdx = Math.max(0, idx - 60);
      break;
    }
  }
  const slice = clean.slice(bestIdx, bestIdx + 240).trim();
  return (bestIdx > 0 ? '...' : '') + slice + (bestIdx + 240 < clean.length ? '...' : '');
}

const GENERIC_SINGLE_TERMS = new Set([
  'motor', 'stator', 'rotor', 'winding', 'shaft', 'power', 'voltage', 'current',
  'pump', 'liquid', 'mechanical',
]);

export function searchManual(
  query: string,
  manualPages: ManualPage[],
  topK = 3
): RetrievedPage[] {
  const groups = extractConceptGroups(query);
  if (groups.length === 0 || manualPages.length === 0) return [];

  const allTerms = Array.from(new Set(groups.flatMap((g) => g.terms)));
  const lowerQuery = query.toLowerCase();

  // Prepare normalized page texts and document lengths for BM25
  const pageData = manualPages.map((page) => {
    const lowerText = page.text.toLowerCase();
    const pressureSafeText = lowerText.replace(/\bsound\s+pressure\b/gi, ' ');
    const docLen = Math.max(1, lowerText.split(/\s+/).length);
    return { page, lowerText, pressureSafeText, docLen };
  });

  const avgDocLen =
    pageData.reduce((sum, p) => sum + p.docLen, 0) / pageData.length;
  const N = pageData.length;
  const k1 = 1.2;
  const b = 0.45;

  // Compute document frequency (df) and BM25 IDF per candidate term
  const idfMap = new Map<string, number>();
  for (const term of allTerms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    let df = 0;
    for (const p of pageData) {
      const haystack = term === 'pressure' ? p.pressureSafeText : p.lowerText;
      if (regex.test(haystack)) {
        df += 1;
      }
      regex.lastIndex = 0;
    }
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    idfMap.set(term, idf);
  }

  // Active multi-word phrases relevant to the query
  const activePhrases = MULTI_WORD_PHRASES.filter((entry) => {
    if (lowerQuery.includes(entry.phrase)) return true;
    if (!entry.triggers) return false;
    return entry.triggers.some((t) => allTerms.includes(t));
  });

  const scored: RetrievedPage[] = [];

  for (const { page, lowerText, pressureSafeText, docLen } of pageData) {
    const isMetaPage = page.page <= 4 || page.page === 28;
    const matchedKeywords = new Set<string>();
    let bm25Score = 0;
    let matchedConcepts = 0;
    let specificMatchedConcepts = 0;
    let hasSpecificMatch = false;

    for (const group of groups) {
      let bestTermScore = 0;
      let groupMatched = false;
      let groupSpecificMatched = false;

      for (const term of group.terms) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
        const haystack = term === 'pressure' ? pressureSafeText : lowerText;
        const matches = haystack.match(regex);
        if (!matches || matches.length === 0) continue;

        groupMatched = true;
        matchedKeywords.add(term);
        if (!GENERIC_SINGLE_TERMS.has(term)) {
          hasSpecificMatch = true;
          groupSpecificMatched = true;
        }

        const tf = matches.length;
        const idf = idfMap.get(term) ?? 0;
        const tfNorm =
          (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLen / avgDocLen)));
        const termScore = idf * tfNorm;
        if (termScore > bestTermScore) {
          bestTermScore = termScore;
        }
      }

      if (groupMatched) {
        matchedConcepts += 1;
        if (groupSpecificMatched && !GENERIC_SINGLE_TERMS.has(group.sourceToken)) {
          specificMatchedConcepts += 1;
        }
        bm25Score += bestTermScore;
      }
    }

    if (matchedConcepts === 0) continue;

    // Multi-word phrase bonuses
    let phraseScore = 0;
    for (const entry of activePhrases) {
      if (lowerText.includes(entry.phrase)) {
        // Count how many trigger/phrase words actually align with query terms
        const phraseWords = entry.phrase.split(/\s+/);
        const hitsInQuery = phraseWords.filter((w) => allTerms.includes(w)).length;
        if (lowerQuery.includes(entry.phrase) || hitsInQuery >= 2) {
          phraseScore += entry.bonus;
          hasSpecificMatch = true;
        }
      }
    }

    let totalScore = bm25Score + phraseScore;
    if (isMetaPage) {
      totalScore *= 0.2;
    }

    // Minimum-confidence cutoff to reject weak/accidental out-of-scope hits:
    // - Must have at least one non-generic term or phrase hit
    // - For multi-concept queries (>= 3 concepts), require >= 2 matched concepts or a strong phrase hit
    // - For longer queries (>= 4 concepts), require at least ~45% non-generic concept coverage
    // - Score must clear MIN_SCORE
    const MIN_SCORE = 3.2;
    const minConceptsNeeded = groups.length >= 3 ? 2 : 1;
    const minSpecificCoverage = groups.length >= 4 ? Math.ceil(groups.length * 0.45) : 1;
    if (
      !hasSpecificMatch ||
      (matchedConcepts < minConceptsNeeded && phraseScore === 0) ||
      (specificMatchedConcepts < minSpecificCoverage && phraseScore === 0) ||
      totalScore < MIN_SCORE
    ) {
      continue;
    }

    const manualKind: ManualKind = page.manual ?? 'abb';
    const manualLabel =
      page.manualLabel ??
      (manualKind === 'pump' ? 'Pump manual' : 'ABB motor manual');

    const matchedArr = Array.from(matchedKeywords);
    scored.push({
      page: page.page,
      text: page.text,
      score: Number(totalScore.toFixed(2)),
      matchedKeywords: matchedArr,
      snippet: buildSnippet(page.text, matchedArr),
      manual: manualKind,
      manualLabel,
      citation: `${manualLabel}, p.${page.page}`,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

export function searchHistory(
  query: string,
  machineId: string | null,
  history: HistoryRecord[],
  topK = 3
): HistoryRecord[] {
  const keywords = extractKeywords(query);
  const queryUpper = query.toUpperCase();

  // Also check if user typed a machine ID directly in query like M-014
  const mentionedIds = new Set<string>(
    queryUpper.match(/M-\d{3}/g) ?? []
  );
  if (machineId) {
    mentionedIds.add(machineId.toUpperCase());
  }

  const scored = history
    .map((record) => {
      let score = 0;
      if (mentionedIds.has(record.machine_id.toUpperCase())) {
        score += 10;
      }
      const haystack = `${record.error_code} ${record.symptom} ${record.symptom_roman_urdu ?? ''} ${record.component_replaced ?? ''} ${record.fix_notes}`.toLowerCase();
      for (const kw of keywords) {
        if (kw === 'motor') continue; // too generic across all history records
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (regex.test(haystack)) {
          score += kw.length >= 5 ? 3 : 2;
        }
      }
      return { record, score };
    })
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, topK).map((item) => item.record);
}

export function extractCitedPages(text: string): number[] {
  const matches = text.matchAll(/(?:ABB\s+motor\s+manual,?\s*p\.?|Pump\s+manual,?\s*p\.?|Manual,?\s*page|Manual\s*p\.?|page|صفحہ)\s*(\d+)/gi);
  const pages = new Set<number>();
  for (const m of matches) {
    const num = Number(m[1]);
    if (!Number.isNaN(num) && num > 0 && num <= 200) {
      pages.add(num);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}
