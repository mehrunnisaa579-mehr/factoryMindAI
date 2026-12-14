import type {
  HistoryRecord,
  Machine,
  QueryLanguage,
  RetrievedPage,
  WorkOrder,
} from '../types/factory';
import { SAMPLE_TECHNICIANS } from '../types/factory';

export function buildFallbackChatReply(
  query: string,
  lang: QueryLanguage,
  retrievedPages: RetrievedPage[],
  matchedHistory: HistoryRecord[]
): string {
  if (retrievedPages.length === 0) {
    if (lang === 'urdu_script') {
      return `لوڈ کیے گئے ABB موٹر اور پمپ مینوئلز میں "${query}" کے بارے میں معلومات موجود نہیں ہیں۔ براہ کرم اپنے سپروائزر یا سینئر انجینئر سے مشورہ کریں۔`;
    }
    if (lang === 'roman_urdu') {
      return `Load kiye gaye ABB motor aur Pump manuals mein is sawal ka jawab mojood nahi hai. Barah-e-karam apne supervisor ya senior engineer se poochein.`;
    }
    return `The loaded ABB motor and Pump manuals do not cover "${query}". Please ask a supervisor or senior maintenance engineer for guidance.`;
  }

  const topPage = retrievedPages[0];
  const topRef = topPage.citation || `Manual, p.${topPage.page}`;
  const citations = retrievedPages.map((p) => p.citation || `Manual, p.${p.page}`).join('; ');
  const shortExcerpt = topPage.snippet.length > 180
    ? `${topPage.snippet.slice(0, 180).trim()}...`
    : topPage.snippet;
  const historyLine =
    matchedHistory.length > 0
      ? matchedHistory[0]
      : null;

  if (lang === 'urdu_script') {
    const historyNote = historyLine
      ? `\n\nماضی کا ریکارڈ: مشین ${historyLine.machine_id} میں ${historyLine.date} کو ${historyLine.error_code} درج ہوا${historyLine.component_replaced ? `؛ ${historyLine.component_replaced} تبدیل کیا گیا` : ''}۔`
      : '';
    return `ممکنہ وجہ: متعلقہ مینوئل ہدایات (${citations}) کے مطابق پرزوں، سیل، کولنگ یا سپلائی کی جانچ کریں۔\n\nمرمت کے مراحل:\n1. پاور منقطع کریں اور لاک آؤٹ ٹیگ آؤٹ لگائیں (${topRef})۔\n2. متعلقہ مینوئل ہدایات (${citations}) کے مطابق معائنہ اور صفائی/مرمت کریں۔\n3. مرمت کے بعد لوڈ پر ٹیسٹ رن چلائیں (${topRef})۔\n\nحفاظتی انتباہ: وولٹیج لگے ہونے کی حالت میں ٹرمینل باکس نہ کھولیں اور گھومنے والے حصوں سے دور رہیں (${topRef})۔\n\n${topRef} اقتباس: "${shortExcerpt}"${historyNote}`;
  }

  if (lang === 'roman_urdu') {
    const historyNote = historyLine
      ? `\n\nPichla Record: ${historyLine.machine_id} par ${historyLine.date} ko ${historyLine.error_code} record hua${historyLine.component_replaced ? `; ${historyLine.component_replaced} tabdeel kiya gaya` : ''}.`
      : '';
    return `Mumkina Wajah: Mutaliqa manual hidayat (${citations}) ke mutabiq machine ke parts, cooling, seal ya supply check karein.\n\nMarammat ke Qadam:\n1. Sab se pehle power disconnect aur lockout karein (${topRef}).\n2. Mutaliqa manual hidayat (${citations}) ke mutabiq check, safai ya tabdeeli karein.\n3. Kaam mukammal hone ke baad load par test run karein (${topRef}).\n\nHifazati Intibah: Chalti hui ya energized machine aur terminal box par bilkul kaam na karein (${topRef}).\n\n${topRef} excerpt: "${shortExcerpt}"${historyNote}`;
  }

  const historyNote = historyLine
    ? `\n\nPast Repair Match: ${historyLine.machine_id} logged ${historyLine.error_code} on ${historyLine.date}${historyLine.component_replaced ? `; ${historyLine.component_replaced} was replaced` : ''}.`
    : '';

  return `Likely Cause: Based on ${citations}, inspect the flagged components, alignment, cooling, seals, or power supply.\n\nRepair Steps:\n1. Disconnect and lock out the supply before inspection (${topRef}).\n2. Inspect the retrieved section (${citations}) — verify physical condition, seals, ventilation, lubrication, and connections.\n3. Repair or replace worn components per specification, then verify normal operation under load (${topRef}).\n\nSafety Warning: Never service energized equipment or open terminal boxes under voltage (${topRef}).${historyNote}`;
}

export function buildFallbackWorkOrder(params: {
  machine?: Machine;
  machineId: string;
  diagnosis?: string;
  nextId: string;
}): WorkOrder {
  const { machine, machineId, diagnosis, nextId } = params;
  const risk = machine?.risk ?? 85;
  const status = machine?.status ?? 'red';
  const priority =
    status === 'red' || risk >= 80
      ? 'High'
      : status === 'yellow' || risk >= 35
        ? 'Medium'
        : 'Low';

  const problem =
    machine?.reasons?.length
      ? machine.reasons.join('; ')
      : diagnosis?.split('\n')[0]?.slice(0, 160) ||
        'Preventive inspection and corrective maintenance required';

  const techIndex =
    Math.abs(
      machineId
        .split('')
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
    ) % SAMPLE_TECHNICIANS.length;

  return {
    work_order_id: nextId,
    machine_id: machineId,
    problem,
    priority,
    steps: [
      'Disconnect and lock out main power supply before opening guards or terminal box.',
      'Inspect ventilation airflow, bearing condition, shaft alignment, and tool/load wear.',
      'Perform required lubrication, alignment, or component replacement per ABB manual specifications.',
      'Verify sensor readings and run a 15-minute monitored test cycle before returning to production.',
    ],
    assigned_technician: SAMPLE_TECHNICIANS[techIndex],
    estimated_downtime_hours: priority === 'High' ? 4 : priority === 'Medium' ? 2 : 1,
    date: new Date().toISOString().slice(0, 10),
    status: 'Open',
  };
}
