import React, { useEffect, useRef } from 'react';
import { ClipboardList, MessageSquare, X } from 'lucide-react';
import type {
  HistoryRecord,
  Machine,
  TimelinePoint,
  UILanguage,
} from '../types/factory';
import { translateMachineReason, type UIStrings } from '../utils/translations';

interface MachineDetailPanelProps {
  machine: Machine | null;
  onClose: () => void;
  fleetMedians: Record<string, number>;
  threshold: number;
  timeline: TimelinePoint[];
  history: HistoryRecord[];
  onAskAi: (machineId: string) => void;
  onCreateWorkOrder: (machine: Machine) => void;
  creatingWo: boolean;
  uiLang: UILanguage;
  t: UIStrings;
}

type SensorKey = 'volt' | 'rotate' | 'pressure' | 'vibration';

function pickSensorFromTopReason(reasons: string[]): SensorKey {
  const top = (reasons[0] ?? '').toLowerCase();
  if (top.includes('volt')) return 'volt';
  if (top.includes('rotat') || top.includes('speed')) return 'rotate';
  if (top.includes('press')) return 'pressure';
  return 'vibration';
}

const Sparkline: React.FC<{
  values: number[];
  stroke: string;
  referenceValue?: number;
}> = ({ values, stroke, referenceValue }) => {
  if (values.length < 2) {
    return (
      <div className="h-14 flex items-center justify-center text-xs text-[#7A6652]">
        —
      </div>
    );
  }
  const width = 220;
  const height = 52;
  const padY = 5;
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (referenceValue !== undefined) {
    min = Math.min(min, referenceValue);
    max = Math.max(max, referenceValue);
  }
  const span = max - min || 1;
  const toY = (v: number) =>
    height - padY - ((v - min) / span) * (height - padY * 2);

  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      return `${x.toFixed(1)},${toY(v).toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-14 overflow-visible"
      aria-hidden="true"
    >
      {referenceValue !== undefined && (
        <line
          x1={0}
          x2={width}
          y1={toY(referenceValue)}
          y2={toY(referenceValue)}
          stroke="#D98E86"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
      )}
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
};

export const MachineDetailPanel: React.FC<MachineDetailPanelProps> = ({
  machine,
  onClose,
  fleetMedians,
  threshold,
  timeline,
  history,
  onAskAi,
  onCreateWorkOrder,
  creatingWo,
  uiLang,
  t,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (machine && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      wasOpenRef.current = true;
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else if (!machine && wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        requestAnimationFrame(() => {
          prev.focus();
        });
      }
    }
  }, [machine]);

  useEffect(() => {
    if (!machine) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [machine]);

  if (!machine) return null;

  const machineHistory = history.filter(
    (h) => h.machine_id.toUpperCase() === machine.id.toUpperCase()
  );

  const statusText =
    machine.status === 'red'
      ? t.dashboard.statusRed
      : machine.status === 'yellow'
        ? t.dashboard.statusYellow
        : t.dashboard.statusGreen;

  const statusBadge =
    machine.status === 'red'
      ? 'bg-[#F8E3E0] text-[#8F3A33]'
      : machine.status === 'yellow'
        ? 'bg-[#FAF0D7] text-[#8A6A1F]'
        : 'bg-[#E6F1E8] text-[#3F6B4A]';

  const dotColor =
    machine.status === 'red'
      ? 'bg-[#D98E86]'
      : machine.status === 'yellow'
        ? 'bg-[#E5C07B]'
        : 'bg-[#8FB996]';

  const sensorRows = [
    {
      label: t.dashboard.azureSensorVolt,
      value: `${machine.readings.volt.toFixed(1)} V`,
      median: `${(fleetMedians.volt ?? 170).toFixed(1)} V`,
    },
    {
      label: t.dashboard.azureSensorRotate,
      value: `${Math.round(machine.readings.rotate)} rpm`,
      median: `${Math.round(fleetMedians.rotate ?? 450)} rpm`,
    },
    {
      label: t.dashboard.azureSensorPressure,
      value: `${machine.readings.pressure.toFixed(1)} bar`,
      median: `${(fleetMedians.pressure ?? 100).toFixed(1)} bar`,
    },
    {
      label: t.dashboard.azureSensorVibration,
      value: `${machine.readings.vibration.toFixed(1)} mm/s`,
      median: `${(fleetMedians.vibration ?? 40).toFixed(1)} mm/s`,
    },
  ];

  const topSensor = pickSensorFromTopReason(machine.reasons);
  const topSensorLabel =
    topSensor === 'volt'
      ? t.dashboard.azureSensorVolt
      : topSensor === 'rotate'
        ? t.dashboard.azureSensorRotate
        : topSensor === 'pressure'
          ? t.dashboard.azureSensorPressure
          : t.dashboard.azureSensorVibration;
  const topSensorUnit =
    topSensor === 'volt'
      ? 'V'
      : topSensor === 'rotate'
        ? 'rpm'
        : topSensor === 'pressure'
          ? 'bar'
          : 'mm/s';

  const riskSeries = timeline.map((pt) => pt.risk);
  const sensorSeries = timeline.map((pt) => pt[topSensor]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#3E2F23]/25 backdrop-blur-xs no-print"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-xl bg-[#FAF6EE] h-full overflow-y-auto border-l border-[#E8DFD0] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="machine-detail-heading"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#E8DFD0] bg-[#FFFDF8] px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="machine-detail-heading"
                className="font-mono-tabular text-lg font-semibold text-[#3E2F23]"
              >
                {machine.id}
              </h2>
              <span className="text-xs text-[#7A6652]">
                {machine.model} · {machine.age} {t.dashboard.yearsUnit}
              </span>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge}`}>
                <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                {statusText}
              </span>
            </div>
            <p className={`text-xs text-[#7A6652] mt-0.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.dashboard.backtestSnapshotLabel}:{' '}
              <span className="font-mono-tabular">{machine.snapshot_timestamp}</span>
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[8px] text-[#7A6652] hover:bg-[#F0E8DA] hover:text-[#3E2F23]"
            aria-label={t.dashboard.closePanel}
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 p-6 space-y-6">
          {/* Risk Score & Backtest Ground Truth */}
          <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-5 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {t.dashboard.riskLabel}
                </p>
                <p className="font-mono-tabular text-3xl font-semibold mt-1 text-[#3E2F23]">
                  {machine.risk.toFixed(1)}%
                </p>
              </div>
              <div className={`text-right text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                <div>
                  {t.dashboard.alertThresholdLabel}: {(threshold * 100).toFixed(0)}%
                </div>
                <div className="mt-1">
                  {t.dashboard.modelLabel}: {machine.model}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#F0E8DA] flex flex-wrap items-center justify-between gap-2">
              <span className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.dashboard.backtestOutcomeLabel}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  machine.actual_failure_next_24h
                    ? 'bg-[#F8E3E0] text-[#8F3A33]'
                    : 'bg-[#E6F1E8] text-[#3F6B4A]'
                } ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                {machine.actual_failure_next_24h
                  ? `${t.dashboard.failedWithin24h}${machine.failed_component ? `: ${machine.failed_component}` : ''}`
                  : t.dashboard.noFailureWithin24h}
              </span>
            </div>
            <p className={`text-[11px] text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.dashboard.backtestTruthNote}
            </p>
          </div>

          {/* 72-Hour Sparklines */}
          {timeline.length >= 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-4 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                    {t.dashboard.risk72hTitle}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#3E2F23]">
                    {riskSeries[riskSeries.length - 1].toFixed(1)}%
                  </span>
                </div>
                <Sparkline
                  values={riskSeries}
                  stroke="#8B6B4A"
                  referenceValue={threshold * 100}
                />
              </div>

              <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-4 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-medium text-[#7A6652] truncate ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                    {t.dashboard.sensor72hTitle}: {topSensorLabel}
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#3E2F23] shrink-0">
                    {sensorSeries[sensorSeries.length - 1].toFixed(1)} {topSensorUnit}
                  </span>
                </div>
                <Sparkline values={sensorSeries} stroke="#B08968" />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onAskAi(machine.id)}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-[8px] bg-[#8B6B4A] px-4 py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#755A3D] transition-colors ${
                uiLang === 'ur' ? 'font-urdu' : ''
              }`}
            >
              <MessageSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{t.dashboard.askAiButton}</span>
            </button>
            <button
              type="button"
              disabled={creatingWo}
              onClick={() => onCreateWorkOrder(machine)}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-4 py-2.5 text-sm font-medium text-[#3E2F23] hover:bg-[#F0E8DA] disabled:opacity-60 transition-colors ${
                uiLang === 'ur' ? 'font-urdu' : ''
              }`}
            >
              <ClipboardList className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{creatingWo ? t.workOrders.generating : t.dashboard.createWoButton}</span>
            </button>
          </div>

          {/* Why Flagged */}
          <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-5 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-3">
            <h3 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.dashboard.whyFlagged}
            </h3>
            <ul className="space-y-2">
              {machine.reasons.map((reason, idx) => (
                <li
                  key={idx}
                  className={`text-sm text-[#3E2F23] leading-relaxed flex items-start gap-2.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}
                >
                  <span className={`mt-2 h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
                  <span>{translateMachineReason(reason, uiLang)}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 4 Sensor Readings */}
          <section className="space-y-3">
            <h3 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.dashboard.sensorReadings}
            </h3>
            <div className="overflow-hidden rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] shadow-[0_1px_3px_rgba(90,60,30,0.06)]">
              <table className="w-full text-sm">
                <thead className={`bg-[#F5EFE4] text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  <tr>
                    <th className="py-3 px-4 text-left font-medium">{t.dashboard.sensorCol}</th>
                    <th className="py-3 px-4 text-right font-medium">{t.dashboard.currentCol}</th>
                    <th className="py-3 px-4 text-right font-medium">{t.dashboard.fleetMedianCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8DA]">
                  {sensorRows.map((row) => (
                    <tr key={row.label}>
                      <td className={`py-3 px-4 text-[#3E2F23] font-medium ${uiLang === 'ur' ? 'font-urdu' : ''}`}>{row.label}</td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#3E2F23]">
                        {row.value}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[#7A6652]">
                        {row.median}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Past Repairs */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.dashboard.pastRepairs}
              </h3>
              <span className="text-xs text-[#7A6652]">
                {t.sampleRecordsLabel}
              </span>
            </div>
            {machineHistory.length === 0 ? (
              <p className="text-sm text-[#7A6652] rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-5">
                {t.dashboard.noPastRepairs}
              </p>
            ) : (
              <div className="space-y-3">
                {machineHistory.slice(0, 12).map((rec, i) => (
                  <div
                    key={`${rec.machine_id}-${rec.date}-${rec.error_code}-${i}`}
                    className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-4 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#7A6652]">
                      <span className="font-mono-tabular font-semibold text-[#3E2F23]">
                        {rec.error_code} · {rec.date}
                      </span>
                      {(rec.downtime_hours !== undefined || rec.technician) && (
                        <span className="font-mono-tabular">
                          {rec.downtime_hours !== undefined ? `${rec.downtime_hours} ${t.dashboard.downtimeUnit}` : ''}
                          {rec.downtime_hours !== undefined && rec.technician ? ' · ' : ''}
                          {rec.technician ?? ''}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#3E2F23]">
                      {rec.symptom}
                      {rec.symptom_roman_urdu ? (
                        <span className="text-xs font-normal text-[#7A6652]"> · {rec.symptom_roman_urdu}</span>
                      ) : null}
                    </p>
                    {rec.component_replaced && (
                      <p className="text-xs text-[#7A6652]">
                        {t.dashboard.replacedLabel}:{' '}
                        <span className="font-medium text-[#3E2F23]">{rec.component_replaced}</span>
                      </p>
                    )}
                    <p className="text-xs text-[#7A6652] leading-relaxed">{rec.fix_notes}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
