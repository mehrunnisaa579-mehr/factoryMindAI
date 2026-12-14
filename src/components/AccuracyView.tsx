import React, { useState } from 'react';
import { BarChart3, ChevronDown, ChevronRight } from 'lucide-react';
import type { MetricsData, ModelCardData, UILanguage } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface AccuracyViewProps {
  metrics: MetricsData;
  modelCard: ModelCardData;
  uiLang: UILanguage;
  t: UIStrings;
}

export const AccuracyView: React.FC<AccuracyViewProps> = ({
  metrics,
  modelCard,
  uiLang,
  t,
}) => {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          {t.accuracy.title}
        </h1>
        <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          {t.accuracy.subtitle}
        </p>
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
        {/* 2x2 Confusion Matrix */}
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

        {/* Feature Importances Horizontal Bar Chart */}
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
            {modelCard.feature_importance.map((item) => {
              const label = t.accuracy.featureNames[item.feature] ?? item.feature;
              const widthPct = Math.max(2, Math.min(100, item.importance_pct));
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

      {/* Compact Model Card Panel */}
      <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
        <h2 className={`text-sm font-semibold text-[#3E2F23] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          {t.accuracy.modelCardTitle}
        </h2>
        <dl className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          <div>
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardDatasetLabel}</dt>
            <dd className="mt-1 text-sm text-[#3E2F23]">{t.accuracy.modelCardDatasetValue}</dd>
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
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardFeaturesLabel}</dt>
            <dd className="mt-1 text-sm text-[#3E2F23]">{t.accuracy.modelCardFeaturesValue}</dd>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 pt-1">
            <dt className="font-medium text-[#7A6652]">{t.accuracy.modelCardLimitationLabel}</dt>
            <dd className="mt-1 text-sm text-[#7A6652]">{t.accuracy.modelCardLimitationValue}</dd>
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
