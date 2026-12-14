import React, { useState } from 'react';
import { BarChart3, ChevronDown, ChevronRight } from 'lucide-react';
import type { MetricsData, ModelCardData, UILanguage } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface AccuracyViewProps {
  azureMetrics: MetricsData;
  azureModelCard: ModelCardData;
  ai4iMetrics: MetricsData;
  ai4iModelCard: ModelCardData;
  uiLang: UILanguage;
  t: UIStrings;
}

type AccuracyTab = 'azure' | 'ai4i';

export const AccuracyView: React.FC<AccuracyViewProps> = ({
  azureMetrics,
  azureModelCard,
  ai4iMetrics,
  ai4iModelCard,
  uiLang,
  t,
}) => {
  const [activeTab, setActiveTab] = useState<AccuracyTab>('azure');
  const [estimatorOpen, setEstimatorOpen] = useState(false);
  const [costPerHour, setCostPerHour] = useState('100000');
  const [stopsPerMonth, setStopsPerMonth] = useState('2');
  const [hoursPerStop, setHoursPerStop] = useState('4');

  const safeNum = (val: string) => {
    const parsed = Number(val);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  };
  const estimatedMonthlySaving =
    safeNum(costPerHour) * safeNum(stopsPerMonth) * safeNum(hoursPerStop);

  const metrics = activeTab === 'azure' ? azureMetrics : ai4iMetrics;
  const modelCard = activeTab === 'azure' ? azureModelCard : ai4iModelCard;

  const precisionPct = (metrics.precision * 100).toFixed(1);
  const recallPct = (metrics.recall * 100).toFixed(1);
  const f1Pct = (metrics.f1 * 100).toFixed(1);
  const thresholdPct = (metrics.threshold * 100).toFixed(1);

  const cards = [
    {
      label: t.accuracy.precision,
      value: `${precisionPct}%`,
      desc: t.accuracy.precisionDesc.replace('{value}', precisionPct),
    },
    {
      label: t.accuracy.recall,
      value: `${recallPct}%`,
      desc: t.accuracy.recallDesc.replace('{value}', recallPct),
    },
    {
      label: t.accuracy.f1,
      value: `${f1Pct}%`,
      desc: t.accuracy.f1Desc,
    },
    ...(metrics.pr_auc !== undefined
      ? [
          {
            label: t.accuracy.prAuc,
            value: `${(metrics.pr_auc * 100).toFixed(2)}%`,
            desc: t.accuracy.prAucDesc,
          },
        ]
      : []),
    {
      label: t.accuracy.threshold,
      value: `${thresholdPct}%`,
      desc: t.accuracy.thresholdDesc.replace('{value}', thresholdPct),
    },
    {
      label: t.accuracy.testRows,
      value: metrics.test_rows.toLocaleString(),
      desc: t.accuracy.testRowsDesc,
    },
  ];

  const topFeatures = modelCard.feature_importance.slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.accuracy.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.accuracy.subtitle}
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] bg-[#F0E8DA] p-1 shrink-0"
          role="tablist"
          aria-label="Accuracy model tabs"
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
            {t.accuracy.tabFleetAzure}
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
            {t.accuracy.tabToolAi4i}
          </button>
        </div>
      </div>

      {/* Model Summary Card */}
      <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="h-10 w-10 rounded-[8px] bg-[#F0E8DA] flex items-center justify-center shrink-0">
            <BarChart3 className="h-5 w-5 text-[#8B6B4A]" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-xs font-medium text-[#7A6652]">{t.accuracy.modelTitle}</p>
            <h2 className="font-display text-lg font-semibold text-[#3E2F23] mt-0.5">
              {metrics.model}
            </h2>
          </div>
        </div>
        <p className={`text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          {t.accuracy.datasetNote}
        </p>
      </div>

      {!modelCard.reproduction_matches_metrics_json && (
        <p className={`text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          {t.accuracy.reproductionMismatchNote}
        </p>
      )}

      {/* Big Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-2.5"
          >
            <p className={`text-sm font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {card.label}
            </p>
            <p className="font-mono-tabular text-3xl font-semibold text-[#3E2F23]">
              {card.value}
            </p>
            <p className={`text-sm text-[#7A6652] leading-relaxed ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {card.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Confusion Matrix & Feature Importances */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.confusionMatrixTitle}
            </h2>
            <span className={`text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.confusionMatrixSupport
                .replace('{failures}', modelCard.support.failures.toLocaleString())
                .replace('{nonFailures}', modelCard.support.non_failures.toLocaleString())}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-[10px] border border-[#C9DEC9] bg-[#E6F1E8] p-4 space-y-1">
              <p className={`text-xs font-medium text-[#3F6B4A] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.accuracy.caughtFailures}
              </p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#3F6B4A]">
                {modelCard.confusion_matrix.tp.toLocaleString()}
              </p>
            </div>

            <div className="rounded-[10px] border border-[#E5CFA3] bg-[#FAF0D7] p-4 space-y-1">
              <p className={`text-xs font-medium text-[#8A6A1F] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.accuracy.falseAlarms}
              </p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#8A6A1F]">
                {modelCard.confusion_matrix.fp.toLocaleString()}
              </p>
            </div>

            <div className="rounded-[10px] border border-[#E7BBB6] bg-[#F8E3E0] p-4 space-y-1">
              <p className={`text-xs font-medium text-[#8F3A33] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.accuracy.missedFailures}
              </p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#8F3A33]">
                {modelCard.confusion_matrix.fn.toLocaleString()}
              </p>
            </div>

            <div className="rounded-[10px] border border-[#E8DFD0] bg-[#FAF6EE] p-4 space-y-1">
              <p className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.accuracy.correctNormal}
              </p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#3E2F23]">
                {modelCard.confusion_matrix.tn.toLocaleString()}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
          <div>
            <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.featureImportanceTitle}
            </h2>
            <p className={`mt-0.5 text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.featureImportanceSubtitle}
            </p>
          </div>

          <div className="space-y-2.5">
            {topFeatures.map((item) => {
              const label = t.accuracy.featureNames[item.feature] ?? item.feature;
              const widthPct = Math.max(2, Math.min(100, item.importance_pct * 3));
              return (
                <div key={item.feature} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-medium text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                      {label}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#7A6652]">
                      {item.importance_pct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F0E8DA] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8B6B4A]"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Baseline Comparison (when present on Azure tab) */}
      {modelCard.baseline_comparison && (
        <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
          <div>
            <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.baselineTitle}
            </h2>
            <p className={`mt-0.5 text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.baselineModelLabel} (cutoff {modelCard.baseline_comparison.cutoff.toFixed(2)})
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-[#7A6652]">{t.accuracy.precision}</span>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#3E2F23]">
                {(modelCard.baseline_comparison.precision * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <span className="text-[#7A6652]">{t.accuracy.recall}</span>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#3E2F23]">
                {(modelCard.baseline_comparison.recall * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <span className="text-[#7A6652]">{t.accuracy.f1}</span>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#3E2F23]">
                {(modelCard.baseline_comparison.f1 * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <span className="text-[#7A6652]">{t.accuracy.prAuc}</span>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#3E2F23]">
                {(modelCard.baseline_comparison.pr_auc * 100).toFixed(2)}%
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Compact Model Card Panel */}
      <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
        <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          {t.accuracy.modelCardTitle}
        </h2>
        <dl className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          <div>
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardDatasetLabel}</dt>
            <dd className="mt-1 text-sm text-[#3E2F23]">
              {activeTab === 'azure'
                ? 'Microsoft Azure PdM (876,100 hourly rows; 284,900 3h rows)'
                : t.accuracy.modelCardDatasetValue}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardModelLabel}</dt>
            <dd className="mt-1 text-sm text-[#3E2F23]">{metrics.model}</dd>
          </div>
          <div>
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardWeightingLabel}</dt>
            <dd className="mt-1 text-sm text-[#3E2F23]">{t.accuracy.modelCardWeightingValue}</dd>
          </div>
          <div>
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardThresholdLabel}</dt>
            <dd className="mt-1 text-sm text-[#3E2F23]">
              <span className="font-mono-tabular">{thresholdPct}%</span> — {t.accuracy.modelCardThresholdNote}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardTestRowsLabel}</dt>
            <dd className="mt-1 font-mono-tabular text-sm text-[#3E2F23]">
              {metrics.test_rows.toLocaleString()}
            </dd>
          </div>
          {metrics.split_dates && (
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="font-medium text-[#7A6652]">{t.accuracy.splitDatesLabel}</dt>
              <dd className="mt-1 font-mono-tabular text-xs text-[#3E2F23] space-y-0.5">
                <div>Train: {metrics.split_dates.train_start} → {metrics.split_dates.train_end} ({metrics.train_rows?.toLocaleString()} rows, {metrics.train_positives} pos)</div>
                <div>Val: {metrics.split_dates.val_start} → {metrics.split_dates.val_end} ({metrics.val_rows?.toLocaleString()} rows, {metrics.val_positives} pos)</div>
                <div>Test: {metrics.split_dates.test_start} → {metrics.split_dates.test_end} ({metrics.test_rows.toLocaleString()} rows, {metrics.test_positives} pos)</div>
              </dd>
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-3 pt-1">
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardLimitationLabel}</dt>
            <dd className="mt-1 text-sm text-[#7A6652]">
              {activeTab === 'azure' ? t.accuracy.timeSplitNote : t.accuracy.modelCardLimitationValue}
            </dd>
          </div>
        </dl>
      </section>

      {/* Collapsible Impact Estimator */}
      <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] shadow-[0_1px_3px_rgba(90,60,30,0.06)]">
        <button
          type="button"
          onClick={() => setEstimatorOpen((prev) => !prev)}
          aria-expanded={estimatorOpen}
          className={`w-full flex items-center justify-between gap-3 p-5 text-left text-sm font-semibold text-[#3E2F23] hover:bg-[#FAF6EE]/60 rounded-[12px] transition-colors ${uiLang === 'ur' ? 'font-urdu' : ''}`}
        >
          <span>{t.accuracy.impactTitle}</span>
          {estimatorOpen ? (
            <ChevronDown className="h-4 w-4 text-[#7A6652] shrink-0" strokeWidth={1.75} />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#7A6652] shrink-0" strokeWidth={1.75} />
          )}
        </button>

        {estimatorOpen && (
          <div className="px-5 pb-6 pt-1 space-y-4">
            <p className={`text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              {t.accuracy.impactNote}
            </p>
            <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
              <label className="block text-xs font-medium text-[#7A6652]">
                {t.accuracy.impactCostLabel}
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={costPerHour}
                  onChange={(e) => setCostPerHour(e.target.value)}
                  className="mt-1.5 min-h-[40px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#7A6652]">
                {t.accuracy.impactStopsLabel}
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={stopsPerMonth}
                  onChange={(e) => setStopsPerMonth(e.target.value)}
                  className="mt-1.5 min-h-[40px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-medium text-[#7A6652]">
                {t.accuracy.impactHoursLabel}
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={hoursPerStop}
                  onChange={(e) => setHoursPerStop(e.target.value)}
                  className="mt-1.5 min-h-[40px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 font-mono-tabular text-sm text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-baseline justify-between gap-4 rounded-[8px] bg-[#FAF6EE] px-4 py-3 border border-[#E8DFD0]">
              <span className={`text-xs font-medium text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                {t.accuracy.impactResultLabel}
              </span>
              <span className="font-mono-tabular text-lg font-semibold text-[#3E2F23]">
                PKR {Math.round(estimatedMonthlySaving).toLocaleString()}
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
