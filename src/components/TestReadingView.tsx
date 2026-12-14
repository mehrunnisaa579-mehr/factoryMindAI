import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Play,
} from 'lucide-react';
import type {
  BaselineData,
  Machine,
  MachineStatus,
  MachineType,
  UILanguage,
} from '../types/factory';
import { translateMachineReason, type UIStrings } from '../utils/translations';
import {
  evaluateNewReading,
  READING_BOUNDS,
  type NewReadingEvaluation,
} from '../utils/scoring';
import {
  AZURE_BOUNDS,
  buildDefaultAzureValues,
  evaluateAzureReading,
  type AzureModelData,
  type AzurePredictionResult,
  type AzureReadingFormValues,
} from '../utils/azureModel';

interface TestReadingViewProps {
  baseline: BaselineData;
  azureModel: AzureModelData;
  onCreateWorkOrderFromTest: (
    machine: Machine,
    payload: { risk: number; status: MachineStatus; reasons: string[] }
  ) => void;
  onCreateAlertFromTest: (
    machine: Machine,
    payload: { risk: number; status: MachineStatus; reasons: string[] }
  ) => void;
  creatingWo: boolean;
  uiLang: UILanguage;
  t: UIStrings;
}

type ReadingTab = 'azure' | 'ai4i';

function toAzureStringState(v: AzureReadingFormValues) {
  return {
    model: v.model,
    age: String(v.age),
    volt: String(v.volt),
    rotate: String(v.rotate),
    pressure: String(v.pressure),
    vibration: String(v.vibration),
    volt_mean_24h: String(v.volt_mean_24h),
    volt_std_24h: String(v.volt_std_24h),
    rotate_mean_24h: String(v.rotate_mean_24h),
    rotate_std_24h: String(v.rotate_std_24h),
    pressure_mean_24h: String(v.pressure_mean_24h),
    pressure_std_24h: String(v.pressure_std_24h),
    vibration_mean_24h: String(v.vibration_mean_24h),
    vibration_std_24h: String(v.vibration_std_24h),
    volt_pct_chg: String(v.volt_pct_chg),
    rotate_pct_chg: String(v.rotate_pct_chg),
    pressure_pct_chg: String(v.pressure_pct_chg),
    vibration_pct_chg: String(v.vibration_pct_chg),
    error1_24h: String(v.error1_24h),
    error2_24h: String(v.error2_24h),
    error3_24h: String(v.error3_24h),
    error4_24h: String(v.error4_24h),
    error5_24h: String(v.error5_24h),
    days_since_comp1: String(v.days_since_comp1),
    days_since_comp2: String(v.days_since_comp2),
    days_since_comp3: String(v.days_since_comp3),
    days_since_comp4: String(v.days_since_comp4),
  };
}

export const TestReadingView: React.FC<TestReadingViewProps> = ({
  baseline,
  azureModel,
  onCreateWorkOrderFromTest,
  onCreateAlertFromTest,
  creatingWo,
  uiLang,
  t,
}) => {
  const [activeTab, setActiveTab] = useState<ReadingTab>('azure');

  // --- Azure Fleet Form State ---
  const [azureForm, setAzureForm] = useState(() =>
    toAzureStringState(buildDefaultAzureValues(azureModel))
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [azureError, setAzureError] = useState<string | null>(null);
  const [azureAlertLogged, setAzureAlertLogged] = useState(false);
  const [azureResult, setAzureResult] = useState<AzurePredictionResult | null>(() =>
    evaluateAzureReading(buildDefaultAzureValues(azureModel), azureModel)
  );

  // --- AI4I Tool Form State ---
  const [type, setType] = useState<MachineType>('L');
  const [airTemp, setAirTemp] = useState('302.0');
  const [processTemp, setProcessTemp] = useState('309.5');
  const [rpm, setRpm] = useState('1320');
  const [torque, setTorque] = useState('58.0');
  const [toolWear, setToolWear] = useState('215');
  const [ai4iError, setAi4iError] = useState<string | null>(null);
  const [ai4iAlertLogged, setAi4iAlertLogged] = useState(false);
  const [ai4iResult, setAi4iResult] = useState<NewReadingEvaluation | null>(() =>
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

  const setAzureField = (field: keyof ReturnType<typeof toAzureStringState>, value: string) => {
    setAzureForm((prev) => ({ ...prev, [field]: value }));
  };

  const loadAzurePreset = (preset: 'medians' | 'faulty') => {
    setAzureError(null);
    setAzureAlertLogged(false);
    const base = buildDefaultAzureValues(azureModel);
    if (preset === 'faulty') {
      const faulty: AzureReadingFormValues = {
        ...base,
        pressure: 128.0,
        pressure_mean_24h: 124.0,
        pressure_pct_chg: 24.0,
        vibration: 54.0,
        vibration_mean_24h: 51.0,
        vibration_pct_chg: 30.0,
        error4_24h: 1,
      };
      setAzureForm(toAzureStringState(faulty));
      setAzureResult(evaluateAzureReading(faulty, azureModel));
    } else {
      setAzureForm(toAzureStringState(base));
      setAzureResult(evaluateAzureReading(base, azureModel));
    }
  };

  const handleAzureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAzureError(null);
    setAzureAlertLogged(false);

    const numericKeys = (Object.keys(azureForm) as Array<keyof typeof azureForm>).filter(
      (k) => k !== 'model'
    );
    for (const k of numericKeys) {
      if (azureForm[k].trim() === '') {
        setAzureError(t.testReading.emptyFieldError);
        return;
      }
    }

    const parsed: AzureReadingFormValues = {
      model: azureForm.model as AzureReadingFormValues['model'],
      age: Number(azureForm.age),
      volt: Number(azureForm.volt),
      rotate: Number(azureForm.rotate),
      pressure: Number(azureForm.pressure),
      vibration: Number(azureForm.vibration),
      volt_mean_24h: Number(azureForm.volt_mean_24h),
      volt_std_24h: Number(azureForm.volt_std_24h),
      rotate_mean_24h: Number(azureForm.rotate_mean_24h),
      rotate_std_24h: Number(azureForm.rotate_std_24h),
      pressure_mean_24h: Number(azureForm.pressure_mean_24h),
      pressure_std_24h: Number(azureForm.pressure_std_24h),
      vibration_mean_24h: Number(azureForm.vibration_mean_24h),
      vibration_std_24h: Number(azureForm.vibration_std_24h),
      volt_pct_chg: Number(azureForm.volt_pct_chg),
      rotate_pct_chg: Number(azureForm.rotate_pct_chg),
      pressure_pct_chg: Number(azureForm.pressure_pct_chg),
      vibration_pct_chg: Number(azureForm.vibration_pct_chg),
      error1_24h: Number(azureForm.error1_24h),
      error2_24h: Number(azureForm.error2_24h),
      error3_24h: Number(azureForm.error3_24h),
      error4_24h: Number(azureForm.error4_24h),
      error5_24h: Number(azureForm.error5_24h),
      days_since_comp1: Number(azureForm.days_since_comp1),
      days_since_comp2: Number(azureForm.days_since_comp2),
      days_since_comp3: Number(azureForm.days_since_comp3),
      days_since_comp4: Number(azureForm.days_since_comp4),
    };

    const allNums = numericKeys.map((k) => parsed[k] as number);
    if (allNums.some((n) => !Number.isFinite(n))) {
      setAzureError(t.testReading.azureInvalidError);
      return;
    }

    if (
      parsed.volt < AZURE_BOUNDS.volt.min ||
      parsed.volt > AZURE_BOUNDS.volt.max ||
      parsed.volt_mean_24h < AZURE_BOUNDS.volt.min ||
      parsed.volt_mean_24h > AZURE_BOUNDS.volt.max
    ) {
      setAzureError(t.testReading.azureVoltError);
      return;
    }
    if (
      parsed.rotate < AZURE_BOUNDS.rotate.min ||
      parsed.rotate > AZURE_BOUNDS.rotate.max ||
      parsed.rotate_mean_24h < AZURE_BOUNDS.rotate.min ||
      parsed.rotate_mean_24h > AZURE_BOUNDS.rotate.max
    ) {
      setAzureError(t.testReading.azureRotateError);
      return;
    }
    if (
      parsed.pressure < AZURE_BOUNDS.pressure.min ||
      parsed.pressure > AZURE_BOUNDS.pressure.max ||
      parsed.pressure_mean_24h < AZURE_BOUNDS.pressure.min ||
      parsed.pressure_mean_24h > AZURE_BOUNDS.pressure.max
    ) {
      setAzureError(t.testReading.azurePressureError);
      return;
    }
    if (
      parsed.vibration < AZURE_BOUNDS.vibration.min ||
      parsed.vibration > AZURE_BOUNDS.vibration.max ||
      parsed.vibration_mean_24h < AZURE_BOUNDS.vibration.min ||
      parsed.vibration_mean_24h > AZURE_BOUNDS.vibration.max
    ) {
      setAzureError(t.testReading.azureVibrationError);
      return;
    }

    try {
      setAzureResult(evaluateAzureReading(parsed, azureModel));
    } catch {
      setAzureError(t.testReading.azureRangeError);
    }
  };

  const loadAi4iPreset = (preset: 'faulty' | 'healthy') => {
    setAi4iError(null);
    setAi4iAlertLogged(false);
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

  const handleAi4iSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAi4iError(null);
    setAi4iAlertLogged(false);

    if (
      airTemp.trim() === '' ||
      processTemp.trim() === '' ||
      rpm.trim() === '' ||
      torque.trim() === '' ||
      toolWear.trim() === ''
    ) {
      setAi4iError(t.testReading.emptyFieldError);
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
      setAi4iError(t.testReading.invalidNumberError);
      return;
    }

    if (
      parsed.air_temp < READING_BOUNDS.air_temp.min ||
      parsed.air_temp > READING_BOUNDS.air_temp.max ||
      parsed.process_temp < READING_BOUNDS.process_temp.min ||
      parsed.process_temp > READING_BOUNDS.process_temp.max
    ) {
      setAi4iError(t.testReading.tempRangeError);
      return;
    }

    if (
      parsed.rpm < READING_BOUNDS.rpm.min ||
      parsed.rpm > READING_BOUNDS.rpm.max
    ) {
      setAi4iError(t.testReading.rpmRangeError);
      return;
    }

    if (
      parsed.torque < READING_BOUNDS.torque.min ||
      parsed.torque > READING_BOUNDS.torque.max
    ) {
      setAi4iError(t.testReading.torqueRangeError);
      return;
    }

    if (
      parsed.tool_wear < READING_BOUNDS.tool_wear.min ||
      parsed.tool_wear > READING_BOUNDS.tool_wear.max
    ) {
      setAi4iError(t.testReading.toolWearRangeError);
      return;
    }

    try {
      setAi4iResult(evaluateNewReading(parsed, baseline));
    } catch {
      setAi4iError(t.testReading.invalidNumberError);
    }
  };

  const buildVirtualAzureMachine = (): Machine => ({
    id: 'M-TEST',
    risk: azureResult?.risk ?? 0,
    status: azureResult?.status ?? 'green',
    reasons: azureResult?.reasons ?? [],
    readings: {
      volt: Number(azureForm.volt) || 170,
      rotate: Number(azureForm.rotate) || 450,
      pressure: Number(azureForm.pressure) || 100,
      vibration: Number(azureForm.vibration) || 40,
    },
    age: Number(azureForm.age) || 10,
    model: azureForm.model,
    snapshot_timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
    actual_failure_next_24h: false,
    failed_component: null,
  });

  const buildVirtualAi4iMachine = (): Machine => ({
    id: 'M-TEST',
    type,
    risk: ai4iResult?.risk ?? 0,
    status: ai4iResult?.status ?? 'green',
    reasons: ai4iResult?.reasons ?? [],
    readings: {
      volt: azureModel.fleet_medians.volt ?? 170,
      rotate: Number(rpm) || 450,
      pressure: azureModel.fleet_medians.pressure ?? 100,
      vibration: azureModel.fleet_medians.vibration ?? 40,
    },
    age: 10,
    model: `AI4I Type ${type}`,
    snapshot_timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
    actual_failure_next_24h: false,
    failed_component: null,
  });

  const renderStatusBadge = (status: MachineStatus) => {
    const cls =
      status === 'red'
        ? 'bg-[#F8E3E0] text-[#8F3A33]'
        : status === 'yellow'
          ? 'bg-[#FAF0D7] text-[#8A6A1F]'
          : 'bg-[#E6F1E8] text-[#3F6B4A]';
    const label =
      status === 'red'
        ? t.dashboard.statusRed
        : status === 'yellow'
          ? t.dashboard.statusYellow
          : t.dashboard.statusGreen;
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cls} ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
        {status === 'green' ? (
          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
        )}
        <span>{label}</span>
      </span>
    );
  };

  const dotClass = (status: MachineStatus) =>
    status === 'red'
      ? 'bg-[#D98E86]'
      : status === 'yellow'
        ? 'bg-[#E5C07B]'
        : 'bg-[#8FB996]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.testReading.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {activeTab === 'azure' ? t.testReading.azureSubtitle : t.testReading.subtitle}
          </p>
          <p className={`mt-1 text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {activeTab === 'azure' ? t.testReading.azureHonestCaption : t.testReading.honestCaption}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeTab === 'azure' ? (
            <>
              <button
                type="button"
                onClick={() => loadAzurePreset('faulty')}
                className={`min-h-[40px] rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                {t.testReading.loadFaultyPreset}
              </button>
              <button
                type="button"
                onClick={() => loadAzurePreset('medians')}
                className={`min-h-[40px] rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                {t.testReading.azureResetMedians}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => loadAi4iPreset('faulty')}
                className={`min-h-[40px] rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                {t.testReading.loadFaultyPreset}
              </button>
              <button
                type="button"
                onClick={() => loadAi4iPreset('healthy')}
                className={`min-h-[40px] rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                {t.testReading.loadHealthyPreset}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Model Tab Switcher */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-[8px] bg-[#F0E8DA] p-1"
        role="tablist"
        aria-label="Sensor form model selector"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'azure'}
          onClick={() => setActiveTab('azure')}
          className={`min-h-[36px] rounded-[6px] px-4 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'azure'
              ? 'bg-[#FFFDF8] text-[#3E2F23] font-semibold shadow-[0_1px_2px_rgba(90,60,30,0.06)]'
              : 'text-[#7A6652] hover:text-[#3E2F23]'
          } ${uiLang === 'ur' ? 'font-urdu' : ''}`}
        >
          {t.testReading.tabFleetAzure}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ai4i'}
          onClick={() => setActiveTab('ai4i')}
          className={`min-h-[36px] rounded-[6px] px-4 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'ai4i'
              ? 'bg-[#FFFDF8] text-[#3E2F23] font-semibold shadow-[0_1px_2px_rgba(90,60,30,0.06)]'
              : 'text-[#7A6652] hover:text-[#3E2F23]'
          } ${uiLang === 'ur' ? 'font-urdu' : ''}`}
        >
          {t.testReading.tabToolAi4i}
        </button>
      </div>

      {activeTab === 'azure' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Azure Fleet Input Form */}
          <form
            onSubmit={handleAzureSubmit}
            noValidate
            className="lg:col-span-6 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-5"
          >
            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              <label className="block text-xs font-medium text-[#7A6652]">
                {t.testReading.azureVoltLabel}
                <input
                  type="number"
                  step="0.1"
                  value={azureForm.volt}
                  onChange={(e) => setAzureField('volt', e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#7A6652]">
                {t.testReading.azureRotateLabel}
                <input
                  type="number"
                  step="1"
                  value={azureForm.rotate}
                  onChange={(e) => setAzureField('rotate', e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#7A6652]">
                {t.testReading.azurePressureLabel}
                <input
                  type="number"
                  step="0.1"
                  value={azureForm.pressure}
                  onChange={(e) => setAzureField('pressure', e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#7A6652]">
                {t.testReading.azureVibrationLabel}
                <input
                  type="number"
                  step="0.1"
                  value={azureForm.vibration}
                  onChange={(e) => setAzureField('vibration', e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>
            </div>

            {/* Collapsible Advanced Features */}
            <div className="rounded-[8px] border border-[#E8DFD0] bg-[#FAF6EE]/60">
              <button
                type="button"
                onClick={() => setAdvancedOpen((prev) => !prev)}
                aria-expanded={advancedOpen}
                className={`w-full flex items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                <span>{t.testReading.azureAdvancedToggle}</span>
                {advancedOpen ? (
                  <ChevronDown className="h-4 w-4 text-[#7A6652] shrink-0" strokeWidth={1.75} />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#7A6652] shrink-0" strokeWidth={1.75} />
                )}
              </button>

              {advancedOpen && (
                <div className={`px-4 pb-4 pt-1 space-y-4 text-xs ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block font-medium text-[#7A6652]">
                      {t.testReading.azureModelLabel}
                      <select
                        value={azureForm.model}
                        onChange={(e) => setAzureField('model', e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2.5 text-xs font-medium text-[#3E2F23]"
                      >
                        <option value="model1">model1</option>
                        <option value="model2">model2</option>
                        <option value="model3">model3</option>
                        <option value="model4">model4</option>
                      </select>
                    </label>
                    <label className="block font-medium text-[#7A6652]">
                      {t.testReading.azureAgeLabel}
                      <input
                        type="number"
                        step="1"
                        value={azureForm.age}
                        onChange={(e) => setAzureField('age', e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2.5 font-mono-tabular text-xs text-[#3E2F23]"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#3E2F23]">{t.testReading.azure24hMeansLabel}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['volt_mean_24h', 'Volt'],
                          ['rotate_mean_24h', 'Rotate'],
                          ['pressure_mean_24h', 'Press'],
                          ['vibration_mean_24h', 'Vib'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block text-[11px] text-[#7A6652]">
                          {label}
                          <input
                            type="number"
                            step="0.1"
                            value={azureForm[key]}
                            onChange={(e) => setAzureField(key, e.target.value)}
                            className="mt-1 min-h-[36px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2 font-mono-tabular text-xs text-[#3E2F23]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#3E2F23]">{t.testReading.azure24hStdsLabel}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['volt_std_24h', 'Volt'],
                          ['rotate_std_24h', 'Rotate'],
                          ['pressure_std_24h', 'Press'],
                          ['vibration_std_24h', 'Vib'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block text-[11px] text-[#7A6652]">
                          {label}
                          <input
                            type="number"
                            step="0.1"
                            value={azureForm[key]}
                            onChange={(e) => setAzureField(key, e.target.value)}
                            className="mt-1 min-h-[36px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2 font-mono-tabular text-xs text-[#3E2F23]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#3E2F23]">{t.testReading.azurePctChgLabel}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['volt_pct_chg', 'Volt %'],
                          ['rotate_pct_chg', 'Rotate %'],
                          ['pressure_pct_chg', 'Press %'],
                          ['vibration_pct_chg', 'Vib %'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block text-[11px] text-[#7A6652]">
                          {label}
                          <input
                            type="number"
                            step="0.1"
                            value={azureForm[key]}
                            onChange={(e) => setAzureField(key, e.target.value)}
                            className="mt-1 min-h-[36px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2 font-mono-tabular text-xs text-[#3E2F23]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#3E2F23]">{t.testReading.azureErrors24hLabel}</p>
                    <div className="grid grid-cols-5 gap-2">
                      {(
                        [
                          ['error1_24h', 'E1'],
                          ['error2_24h', 'E2'],
                          ['error3_24h', 'E3'],
                          ['error4_24h', 'E4'],
                          ['error5_24h', 'E5'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block text-[11px] text-[#7A6652]">
                          {label}
                          <input
                            type="number"
                            step="1"
                            value={azureForm[key]}
                            onChange={(e) => setAzureField(key, e.target.value)}
                            className="mt-1 min-h-[36px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2 font-mono-tabular text-xs text-[#3E2F23]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#3E2F23]">{t.testReading.azureDaysSinceLabel}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          ['days_since_comp1', 'Comp 1'],
                          ['days_since_comp2', 'Comp 2'],
                          ['days_since_comp3', 'Comp 3'],
                          ['days_since_comp4', 'Comp 4'],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key} className="block text-[11px] text-[#7A6652]">
                          {label}
                          <input
                            type="number"
                            step="1"
                            value={azureForm[key]}
                            onChange={(e) => setAzureField(key, e.target.value)}
                            className="mt-1 min-h-[36px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2 font-mono-tabular text-xs text-[#3E2F23]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {azureError && (
              <p
                className={`rounded-[8px] bg-[#F8E3E0] px-3 py-2 text-xs font-medium text-[#8F3A33] ${uiLang === 'ur' ? 'font-urdu' : ''}`}
                role="alert"
              >
                {azureError}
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

          {/* Azure Live Result Card */}
          {azureResult && (
            <div className="lg:col-span-6 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#EFE8DA] pb-4">
                <div>
                  <p className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                    {t.testReading.resultTitle}
                  </p>
                  <p className="mt-1 font-mono-tabular text-3xl font-semibold text-[#3E2F23]">
                    {azureResult.risk.toFixed(1)}%
                  </p>
                </div>
                <div className="text-right">
                  {renderStatusBadge(azureResult.status)}
                  <p className="text-xs text-[#7A6652] mt-1.5">
                    {azureForm.model} · {azureForm.age} {t.dashboard.yearsUnit}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {t.testReading.diagnosticReasonsTitle}
                </h2>
                <ul className="space-y-2 text-sm text-[#3E2F23]">
                  {azureResult.reasons.map((r, i) => (
                    <li key={i} className={`flex items-start gap-2.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                      <span className={`mt-2 h-2 w-2 rounded-full shrink-0 ${dotClass(azureResult.status)}`} />
                      <span>{translateMachineReason(r, uiLang)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={creatingWo}
                  onClick={() =>
                    onCreateWorkOrderFromTest(buildVirtualAzureMachine(), {
                      risk: azureResult.risk,
                      status: azureResult.status,
                      reasons: azureResult.reasons,
                    })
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
                  disabled={azureAlertLogged}
                  onClick={() => {
                    onCreateAlertFromTest(buildVirtualAzureMachine(), {
                      risk: azureResult.risk,
                      status: azureResult.status,
                      reasons: azureResult.reasons,
                    });
                    setAzureAlertLogged(true);
                  }}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-4 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] disabled:opacity-60 transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
                >
                  <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
                  <span>
                    {azureAlertLogged
                      ? t.testReading.loggedInAlerts
                      : t.testReading.createAlertFromTest}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* AI4I Tool Input Form */}
          <form
            onSubmit={handleAi4iSubmit}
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

            {ai4iError && (
              <p
                className={`rounded-[8px] bg-[#F8E3E0] px-3 py-2 text-xs font-medium text-[#8F3A33] ${uiLang === 'ur' ? 'font-urdu' : ''}`}
                role="alert"
              >
                {ai4iError}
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

          {/* AI4I Result Card */}
          {ai4iResult && (
            <div className="lg:col-span-6 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#EFE8DA] pb-4">
                <div>
                  <p className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                    {t.testReading.resultTitle}
                  </p>
                  <p className="mt-1 font-mono-tabular text-3xl font-semibold text-[#3E2F23]">
                    {ai4iResult.risk.toFixed(1)}%
                  </p>
                </div>
                <div className="text-right">
                  {renderStatusBadge(ai4iResult.status)}
                  <p className={`text-xs text-[#7A6652] mt-1.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                    {t.testReading.typeLabel} {type}
                  </p>
                </div>
              </div>

              <div className={`grid grid-cols-3 gap-4 border-b border-[#EFE8DA] pb-4 text-xs ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                <div>
                  <span className="text-[#7A6652]">{t.testReading.tempGapLabel}</span>
                  <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#3E2F23]">
                    {ai4iResult.tempGap.toFixed(1)} K
                  </p>
                </div>
                <div>
                  <span className="text-[#7A6652]">{t.testReading.powerLabel}</span>
                  <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#3E2F23]">
                    {Math.round(ai4iResult.powerWatts).toLocaleString()} W
                  </p>
                </div>
                <div>
                  <span className="text-[#7A6652]">{t.testReading.wearTorqueLabel}</span>
                  <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-[#3E2F23]">
                    {Math.round(ai4iResult.overstrainProduct).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {t.testReading.diagnosticReasonsTitle}
                </h2>
                <ul className="space-y-2 text-sm text-[#3E2F23]">
                  {ai4iResult.reasons.map((r, i) => (
                    <li key={i} className={`flex items-start gap-2.5 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                      <span className={`mt-2 h-2 w-2 rounded-full shrink-0 ${dotClass(ai4iResult.status)}`} />
                      <span>{translateMachineReason(r, uiLang)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={creatingWo}
                  onClick={() =>
                    onCreateWorkOrderFromTest(buildVirtualAi4iMachine(), {
                      risk: ai4iResult.risk,
                      status: ai4iResult.status,
                      reasons: ai4iResult.reasons,
                    })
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
                  disabled={ai4iAlertLogged}
                  onClick={() => {
                    onCreateAlertFromTest(buildVirtualAi4iMachine(), {
                      risk: ai4iResult.risk,
                      status: ai4iResult.status,
                      reasons: ai4iResult.reasons,
                    });
                    setAi4iAlertLogged(true);
                  }}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-4 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] disabled:opacity-60 transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
                >
                  <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
                  <span>
                    {ai4iAlertLogged
                      ? t.testReading.loggedInAlerts
                      : t.testReading.createAlertFromTest}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
