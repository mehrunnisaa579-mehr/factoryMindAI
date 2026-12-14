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
      return `لوڈ کیے گئے ABB لو وولٹیج موٹرز مینوئل میں "${query}" کے بارے میں معلومات موجود نہیں ہیں۔ براہ کرم اپنے سپروائزر یا سینئر انجینئر سے مشورہ کریں۔`;
    }
    if (lang === 'roman_urdu') {
      return `Load kiye gaye ABB Low Voltage Motors manual mein is sawal ka jawab mojood nahi hai. Barah-e-karam apne supervisor ya senior engineer se poochein.`;
    }
    return `The loaded ABB Low Voltage Motors manual does not cover "${query}". Please ask a supervisor or senior maintenance engineer for guidance.`;
  }

  const topPage = retrievedPages[0];
  const citations = retrievedPages.map((p) => `Manual, page ${p.page}`).join('; ');
  const shortExcerpt = topPage.snippet.length > 180
    ? `${topPage.snippet.slice(0, 180).trim()}...`
    : topPage.snippet;
  const historyLine =
    matchedHistory.length > 0
      ? matchedHistory[0]
      : null;

  if (lang === 'urdu_script') {
    const historyNote = historyLine
      ? `\n\nماضی کا ریکارڈ: مشین ${historyLine.machine_id} میں پہلے یہی مسئلہ (${historyLine.error_code}) آیا تھا؛ ${historyLine.component_replaced} تبدیل کیا گیا۔`
      : '';
    return `ممکنہ وجہ: موٹر کے پرزوں میں خرابی، بیرنگ رگڑ یا وینٹیلیشن کی رکاوٹ (حوالہ: ${citations})۔\n\nمرمت کے مراحل:\n1. پاور منقطع کریں اور لاک آؤٹ ٹیگ آؤٹ لگائیں (Manual, page ${topPage.page})۔\n2. متعلقہ مینوئل ہدایات (${citations}) کے مطابق کولنگ وینٹس، بیرنگ، گریسنگ اور الائنمنٹ چیک کریں۔\n3. مرمت یا صفائی کے بعد لوڈ پر ٹیسٹ رن چلائیں (Manual, page ${topPage.page})۔\n\nحفاظتی انتباہ: وولٹیج لگے ہونے کی حالت میں ٹرمینل باکس نہ کھولیں اور گھومنے والے حصوں سے دور رہیں (Manual, page ${topPage.page})۔\n\nManual, page ${topPage.page} اقتباس: "${shortExcerpt}"${historyNote}`;
  }

  if (lang === 'roman_urdu') {
    const historyNote = historyLine
      ? `\n\nPichla Record: Machine ${historyLine.machine_id} mein pehle bhi yahi masla (${historyLine.error_code}) aaya tha; ${historyLine.component_replaced} tabdeel kiya gaya tha.`
      : '';
    return `Mumkina Wajah: Motor ventilation block, bearing ghisai, ya load/alignment ka masla (${citations}).\n\nMarammat ke Qadam:\n1. Sab se pehle power disconnect aur lockout karein (Manual, page ${topPage.page}).\n2. Mutaliqa manual hidayat (${citations}) ke mutabiq cooling air vents, bearings, lubrication aur alignment check karein.\n3. Safai ya tabdeeli ke baad load par test run karein (Manual, page ${topPage.page}).\n\nHifazati Intibah: Chalti hui ya energized motor aur terminal box par bilkul kaam na karein; garm casing se ehtiyat karein (Manual, page ${topPage.page}).\n\nManual, page ${topPage.page} excerpt: "${shortExcerpt}"${historyNote}`;
  }

  const historyNote = historyLine
    ? `\n\nPast Repair Match: Machine ${historyLine.machine_id} had a similar issue (${historyLine.error_code}); ${historyLine.component_replaced} was replaced.`
    : '';

  return `Likely Cause: Based on ${citations}, inspect for ventilation restriction, bearing wear/lubrication degradation, misalignment, or electrical imbalance.\n\nRepair Steps:\n1. Disconnect and lock out the motor supply before inspection (Manual, page ${topPage.page}).\n2. Inspect the retrieved section (${citations}) — check airflow vents, shaft alignment, lubrication condition, and terminal connections.\n3. Correct alignment/grease or replace worn bearings with the exact original type, then verify normal operation under load (Manual, page ${topPage.page}).\n\nSafety Warning: Never open terminal boxes while energized, and beware of rotating parts and hot outer motor casings (Manual, page ${topPage.page}).${historyNote}`;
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
