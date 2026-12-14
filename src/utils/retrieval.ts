import type {
  HistoryRecord,
  ManualPage,
  QueryLanguage,
  RetrievedPage,
} from '../types/factory';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
  'could', 'can', 'may', 'might', 'must', 'to', 'of', 'in', 'for', 'on', 'with',
  'at', 'by', 'from', 'as', 'into', 'about', 'what', 'why', 'how', 'when',
  'where', 'which', 'who', 'this', 'that', 'these', 'those', 'it', 'its', 'my',
  'your', 'our', 'we', 'you', 'they', 'i', 'me', 'please', 'check', 'tell',
  'hai', 'hain', 'ho', 'raha', 'rahi', 'rahe', 'kar', 'karein', 'karna',
  'kya', 'kyun', 'kaise', 'aur', 'mein', 'se', 'ko', 'ka', 'ki', 'ke',
  'bohat', 'bahut', 'zyada', 'kam', 'abhi', 'ye', 'yeh', 'woh', 'aa', 'rhi',
  'rha', 'rhe', 'nahi', 'nhi', 'bhi', 'per', 'par', 'pe',
]);

export const KEYWORD_SYNONYMS: Record<string, string[]> = {
  // Roman Urdu -> English technical keywords
  garam: ['overheat', 'overheats', 'hot', 'temperature', 'thermal', 'cooling', 'ventilation', 'heat'],
  garm: ['overheat', 'overheats', 'hot', 'temperature', 'thermal', 'cooling', 'ventilation'],
  tapish: ['temperature', 'thermal', 'overheat', 'heat'],
  awaaz: ['noise', 'noisy', 'scraping', 'humming', 'grinding', 'squeal', 'sound', 'bearing'],
  awaz: ['noise', 'noisy', 'scraping', 'humming', 'grinding', 'squeal', 'sound', 'bearing'],
  shor: ['noise', 'noisy', 'scraping', 'sound'],
  thandi: ['cool', 'cooling', 'airflow', 'fan', 'ventilation'],
  thanda: ['cool', 'cooling', 'airflow', 'fan', 'ventilation'],
  bearing: ['bearing', 'bearings', 'roller', 'ball', 'grease', 'lubrication'],
  birang: ['bearing', 'bearings', 'roller', 'ball'],
  pressure: ['pressure', 'hydraulic', 'pneumatic', 'pump', 'valve', 'seal', 'coolant'],
  dabao: ['pressure', 'hydraulic', 'pneumatic', 'valve'],
  vibration: ['vibrate', 'vibrates', 'vibration', 'misaligned', 'alignment', 'unbalance', 'bearing'],
  kampan: ['vibrate', 'vibrates', 'vibration', 'alignment'],
  hilna: ['vibrate', 'vibrates', 'vibration', 'loose', 'alignment'],
  tel: ['oil', 'grease', 'lubricant', 'lubrication', 'regreasing'],
  grease: ['grease', 'lubricant', 'lubrication', 'regreasing', 'regreasable', 'bearing'],
  chiknai: ['grease', 'lubricant', 'lubrication'],
  leak: ['leak', 'seal', 'seals', 'condensation', 'drain'],
  risna: ['leak', 'seal', 'seals'],
  band: ['stop', 'stall', 'stalls', 'fails', 'start', 'dies', 'overload'],
  ruk: ['stop', 'stall', 'stalls', 'fails', 'start'],
  chalta: ['start', 'running', 'fails', 'operation'],
  pankha: ['fan', 'airflow', 'cooling', 'ventilation'],
  fan: ['fan', 'airflow', 'cooling', 'ventilation'],
  bijli: ['voltage', 'current', 'power', 'phase', 'fuse', 'fuses', 'winding', 'insulation'],
  taar: ['cable', 'cables', 'wiring', 'terminal', 'connections'],
  motor: ['motor', 'stator', 'rotor', 'winding', 'shaft'],
  // English expansions
  overheat: ['overheats', 'overheating', 'hot', 'thermal', 'cooling', 'ventilation'],
  overheating: ['overheat', 'overheats', 'hot', 'thermal', 'cooling', 'ventilation'],
  hot: ['overheat', 'overheats', 'temperature', 'thermal', 'cooling'],
  noise: ['noisy', 'scraping', 'humming', 'grinding', 'squeal', 'bearing'],
  noisy: ['noise', 'scraping', 'humming', 'bearing'],
  vibrate: ['vibrates', 'vibration', 'alignment', 'unbalance', 'bearing'],
  vibrating: ['vibrate', 'vibrates', 'vibration', 'alignment', 'unbalance'],
  oil: ['grease', 'lubricant', 'lubrication'],
  lubrication: ['grease', 'lubricant', 'regreasing', 'regreasable'],
  start: ['fails', 'stalls', 'overload', 'fuse', 'voltage'],
  stall: ['stalls', 'overload', 'phase', 'voltage'],
  // Urdu script keywords
  'گرم': ['overheat', 'overheats', 'hot', 'temperature', 'thermal', 'cooling', 'ventilation'],
  'آواز': ['noise', 'noisy', 'scraping', 'humming', 'bearing'],
  'شور': ['noise', 'noisy', 'scraping'],
  'ٹھنڈی': ['cool', 'cooling', 'airflow', 'fan', 'ventilation'],
  'بیرنگ': ['bearing', 'bearings', 'roller', 'ball'],
  'دباؤ': ['pressure', 'hydraulic', 'pneumatic', 'pump'],
  'کمپن': ['vibrate', 'vibrates', 'vibration'],
  'تیل': ['oil', 'grease', 'lubricant', 'lubrication'],
  'گریس': ['grease', 'lubricant', 'lubrication'],
  'لیک': ['leak', 'seal', 'seals'],
  'بند': ['stop', 'stall', 'stalls', 'fails', 'start'],
  'موٹر': ['motor', 'stator', 'rotor', 'winding'],
  'پنکھا': ['fan', 'airflow', 'cooling'],
  'بجلی': ['voltage', 'current', 'power', 'phase', 'fuse'],
};

const ROMAN_URDU_MARKERS = new Set([
  'hai', 'hain', 'ho', 'raha', 'rahi', 'rahe', 'bohat', 'bahut', 'aur',
  'garam', 'garm', 'awaaz', 'awaz', 'thandi', 'thanda', 'tel', 'band',
  'kar', 'karein', 'karna', 'kya', 'kyun', 'kaise', 'nahi', 'nhi', 'masla',
  'kharab', 'chal', 'chalta', 'chalti', 'ruk', 'pankha', 'bijli', 'kampan',
  'dabao', 'zyada', 'kam', 'mein', 'se', 'ki', 'ka', 'ke',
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

export function extractKeywords(query: string): string[] {
  const cleaned = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const keywords = new Set<string>();
  for (const rawToken of cleaned) {
    if (rawToken.length < 2) continue;
    const mapped = KEYWORD_SYNONYMS[rawToken];
    if (mapped) {
      for (const word of mapped) {
        keywords.add(word);
      }
    }
    if (!STOP_WORDS.has(rawToken) && /^[a-z0-9-]+$/i.test(rawToken)) {
      keywords.add(rawToken);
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

export function searchManual(
  query: string,
  manualPages: ManualPage[],
  topK = 3
): RetrievedPage[] {
  const keywords = extractKeywords(query);
  if (keywords.length === 0) return [];

  const scored: RetrievedPage[] = [];

  for (const page of manualPages) {
    // Skip pure directory/cover/TOC pages unless nothing else matches
    const isMetaPage = page.page <= 4 || page.page === 28;
    const lowerText = page.text.toLowerCase();
    const matched: string[] = [];
    let score = 0;

    for (const kw of keywords) {
      // Count occurrences capped at 4 per keyword so dense tables don't drown troubleshooting text
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}`, 'gi');
      const matches = lowerText.match(regex);
      if (matches && matches.length > 0) {
        matched.push(kw);
        const weight = kw.length >= 5 ? 3 : 2;
        score += weight + Math.min(matches.length - 1, 3) * 0.75;
      }
    }

    if (matched.length === 0) continue;

    // Slight bonus for troubleshooting & maintenance pages when multiple keywords hit
    if ((page.page === 19 || page.page === 20) && matched.length >= 2) {
      score += 3;
    }
    if ((page.page >= 14 && page.page <= 17) && matched.length >= 2) {
      score += 1.5;
    }
    if (isMetaPage) {
      score *= 0.25;
    }

    if (score >= 2) {
      scored.push({
        page: page.page,
        text: page.text,
        score: Number(score.toFixed(2)),
        matchedKeywords: matched,
        snippet: buildSnippet(page.text, matched),
      });
    }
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
      const haystack = `${record.error_code} ${record.symptom} ${record.component_replaced} ${record.fix_notes}`.toLowerCase();
      for (const kw of keywords) {
        if (kw === 'motor') continue; // too generic across all history records
        if (haystack.includes(kw.toLowerCase())) {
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
  const matches = text.matchAll(/(?:Manual,?\s*page|Manual\s*p\.?|page|صفحہ)\s*(\d+)/gi);
  const pages = new Set<number>();
  for (const m of matches) {
    const num = Number(m[1]);
    if (!Number.isNaN(num) && num > 0 && num <= 200) {
      pages.add(num);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}
