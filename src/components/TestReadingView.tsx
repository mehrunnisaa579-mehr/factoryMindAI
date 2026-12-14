import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, Play } from 'lucide-react';
import type {
  BaselineData,
  Machine,
  MachineType,
  UILanguage,
} from '../types/factory';
import { translateMachineReason, type UIStrings } from '../utils/translations';
import {
  evaluateNewReading,
  READING_BOUNDS,
  type NewReadingEvaluation,
} from '../utils/scoring';

interface TestReadingViewProps {
  baseline: BaselineData;
  onCreateWorkOrderFromTest: (
    machine: Machine,
    evaluation: NewReadingEvaluation
  ) => void;
  onCreateAlertFromTest: (
    machine: Machine,
    evaluation: NewReadingEvaluation
  ) => void;
  creatingWo: boolean;
  uiLang: UILanguage;
  t: UIStrings;
}

export const TestReadingView: React.FC<TestReadingViewProps> = ({
  baseline,
  onCreateWorkOrderFromTest,
  onCreateAlertFromTest,
  creatingWo,
  uiLang,
  t,
}) => {
  const [type, setType] = useState<MachineType>('L');
  const [airTemp, setAirTemp] = useState('302.0');
  const [processTemp, setProcessTemp] = useState('309.5');
  const [rpm, setRpm] = useState('1320');
  const [torque, setTorque] = useState('58.0');
  const [toolWear, setToolWear] = useState('215');
  const [formError, setFormError] = useState<string | null>(null);
  const [alertLogged, setAlertLogged] = useState(false);

  const [result, setResult] = useState<NewReadingEvaluation | null>(() =>
    evaluateNewReading(
      {
        type: 'L',
        air_temp: 302.0,
        process_temp: 309.5,
        rpm: 1320,
        torque: 58.0,
        tool_wear: 215,
      },
      baseline
    )
  );

  const loadPreset = (preset: 'faulty' | 'healthy') => {
    setFormError(null);
    setAlertLogged(false);
    if (preset === 'faulty') {
      setType('L');
      setAirTemp('302.0');
      setProcessTemp('309.5');
      setRpm('1320');
      setTorque('58.0');
      setToolWear('215');
    } else {
      setType('M');
      setAirTemp(baseline.means_healthy.air_temp.toFixed(1));
      setProcessTemp(baseline.means_healthy.process_temp.toFixed(1));
      setRpm(Math.round(baseline.means_healthy.rpm).toString());
      setTorque(baseline.means_healthy.torque.toFixed(1));
      setToolWear(Math.round(baseline.means_healthy.tool_wear).toString());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setAlertLogged(false);

    if (
      airTemp.trim() === '' ||
      processTemp.trim() === '' ||
      rpm.trim() === '' ||
      torque.trim() === '' ||
      toolWear.trim() === ''
    ) {
      setFormError(t.testReading.emptyFieldError);
      return;
    }

    const parsed = {
      type,
      air_temp: Number(airTemp),
      process_temp: Number(processTemp),
      rpm: Number(rpm),
      torque: Number(torque),
      tool_wear: Number(toolWear),
    };

    if (
      !Number.isFinite(parsed.air_temp) ||
      !Number.isFinite(parsed.process_temp) ||
      !Number.isFinite(parsed.rpm) ||
      !Number.isFinite(parsed.torque) ||
      !Number.isFinite(parsed.tool_wear)
    ) {
      setFormError(t.testReading.invalidNumberError);
      return;
    }

    if (
      parsed.air_temp < READING_BOUNDS.air_temp.min ||
      parsed.air_temp > READING_BOUNDS.air_temp.max ||
      parsed.process_temp < READING_BOUNDS.process_temp.min ||
      parsed.process_temp > READING_BOUNDS.process_temp.max
    ) {
      setFormError(t.testReading.tempRangeError);
      return;
    }

    if (
      parsed.rpm < READING_BOUNDS.rpm.min ||
      parsed.rpm > READING_BOUNDS.rpm.max
    ) {
      setFormError(t.testReading.rpmRangeError);
      return;
    }

    if (
      parsed.torque < READING_BOUNDS.torque.min ||
      parsed.torque > READING_BOUNDS.torque.max
    ) {
      setFormError(t.testReading.torqueRangeError);
      return;
    }

    if (
      parsed.tool_wear < READING_BOUNDS.tool_wear.min ||
      parsed.tool_wear > READING_BOUNDS.tool_wear.max
    ) {
      setFormError(t.testReading.toolWearRangeError);
      return;
    }

    try {
      setResult(evaluateNewReading(parsed, baseline));
    } catch {
      setFormError(t.testReading.invalidNumberError);
    }
  };

  const buildVirtualMachine = (): Machine => ({
    id: 'M-TEST',
    type,
    risk: result?.risk ?? 0,
    status: result?.status ?? 'green',
    reasons: result?.reasons ?? [],
    readings: {
      air_temp: Number(airTemp),
      process_temp: Number(processTemp),
      rpm: Number(rpm),
      torque: Number(torque),
      tool_wear: Number(toolWear),
    },
  });

  const statusBadge =
    result?.status === 'red'
      ? 'bg-[#F8E3E0] text-[#8F3A33]'
      : result?.status === 'yellow'
        ? 'bg-[#FAF0D7] text-[#8A6A1F]'
        : 'bg-[#E6F1E8] text-[#3F6B4A]';

  const statusDot =
    result?.status === 'red'
      ? 'bg-[#D98E86]'
      : result?.status === 'yellow'
        ? 'bg-[#E5C07B]'
        : 'bg-[#8FB996]';

  const statusLabel =
    result?.status === 'red'
      ? t.dashboard.statusRed
      : result?.status === 'yellow'
        ? t.dashboard.statusYellow
        : t.dashboard.statusGreen;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.testReading.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.testReading.subtitle}
          </p>
          <p className={`mt-1 text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.testReading.honestCaption}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => loadPreset('faulty')}
            className={`min-h-[40px] rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
          >
            {t.testReading.loadFaultyPreset}
          </button>
          <button
            type="button"
            onClick={() => loadPreset('healthy')}
            className={`min-h-[40px] rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
          >
            {t.testReading.loadHealthyPreset}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-6 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-5"
        >
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            <label className="block text-xs font-medium text-[#7A6652]">
              {t.testReading.machineType}
              <select
                value={type}
                onChange={(e) => setType(e.target.value as MachineType)}
                className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 text-sm font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
              >
                <option value="L">{t.testReading.typeLOption}</option>
                <option value="M">{t.testReading.typeMOption}</option>
                <option value="H">{t.testReading.typeHOption}</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-[#7A6652]">
              {t.testReading.airTemp}
              <input
                type="number"
                step="0.1"
                value={airTemp}
                onChange={(e) => setAirTemp(e.target.value)}
                required
                className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-[#7A6652]">
              {t.testReading.processTemp}
              <input
                type="number"
                step="0.1"
                value={processTemp}
                onChange={(e) => setProcessTemp(e.target.value)}
                required
                className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-[#7A6652]">
              {t.testReading.rpm}
              <input
                type="number"
                step="1"
                value={rpm}
                onChange={(e) => setRpm(e.target.value)}
                required
                className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-[#7A6652]">
              {t.testReading.torque}
              <input
                type="number"
                step="0.1"
                value={torque}
                onChange={(e) => setTorque(e.target.value)}
                required
                className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-medium text-[#7A6652]">
              {t.testReading.toolWear}
              <input
                type="number"
                step="1"
                value={toolWear}
                onChange={(e) => setToolWear(e.target.value)}
                required
                className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
              />
            </label>
          </div>

          {formError && (
            <p
              className={`rounded-[8px] bg-[#F8E3E0] px-3 py-2 text-xs font-medium text-[#8F3A33] ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              role="alert"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            className={`min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#8B6B4A] px-4 py-2.5 text-sm font-medium text-[#FAF6EE] hover:bg-[#755A3D] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
          >
            <Play className="h-4 w-4" strokeWidth={1.75} />
            <span>{t.testReading.evaluateButton}</span>
          </button>
        </form>

        {/* Live Result Card */}
        {result && (
          <div className="lg:col-span-6 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-5">
            <div className="flex items-baseline justify-between gap-4 border-b border-[#EFE8DA] pb-4">
              <div>
                <p className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {t.testReading.resultTitle}
                </p>
                <p className="mt-1 font-mono-tabular text-3xl font-semibold text-[#3E2F23]">
                  {result.risk.toFixed(1)}%
                </p>
              </div>
              <div className="text-right">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${statusBadge} ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {result.status === 'green' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>{statusLabel}</span>
                </span>
                <p className={`text-xs text-[#7A6652] mt-1.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {t.testReading.typeLabel} {type}
                </p>
              </div>
            </div>

            {/* Computed Engineering Telemetry */}
            <div className={`grid grid-cols-3 gap-4 border-b border-[#EFE8DA] pb-4 text-xs ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              <div>
                <span className="text-[#7A6652]">{t.testReading.tempGapLabel}</span>
                <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#3E2F23]">
                  {result.tempGap.toFixed(1)} K
                </p>
              </div>
              <div>
                <span className="text-[#7A6652]">{t.testReading.powerLabel}</span>
                <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#3E2F23]">
                  {Math.round(result.powerWatts).toLocaleString()} W
                </p>
              </div>
              <div>
                <span className="text-[#7A6652]">{t.testReading.wearTorqueLabel}</span>
                <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#3E2F23]">
                  {Math.round(result.overstrainProduct).toLocaleString()}
                </p>
              </div>
            </div>

            {/* Plain-English Reasons */}
            <div className="space-y-2.5">
              <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.testReading.diagnosticReasonsTitle}
              </h2>
              <ul className="space-y-2 text-sm text-[#3E2F23]">
                {result.reasons.map((r, i) => (
                  <li key={i} className={`flex items-start gap-2.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                    <span
                      className={`mt-2 h-2 w-2 rounded-full shrink-0 ${statusDot}`}
                    />
                    <span>{translateMachineReason(r, uiLang)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={creatingWo}
                onClick={() =>
                  onCreateWorkOrderFromTest(buildVirtualMachine(), result)
                }
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#8B6B4A] px-4 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#755A3D] disabled:opacity-60 transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
                <span>
                  {creatingWo
                    ? t.workOrders.generating
                    : t.testReading.createWoFromTest}
                </span>
              </button>

              <button
                type="button"
                disabled={alertLogged}
                onClick={() => {
                  onCreateAlertFromTest(buildVirtualMachine(), result);
                  setAlertLogged(true);
                }}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-4 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] disabled:opacity-60 transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
                <span>
                  {alertLogged
                    ? t.testReading.loggedInAlerts
                    : t.testReading.createAlertFromTest}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
