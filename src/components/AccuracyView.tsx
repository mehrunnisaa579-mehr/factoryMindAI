import React from 'react';
import { BarChart3 } from 'lucide-react';
import type { MetricsData, UILanguage } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface AccuracyViewProps {
  metrics: MetricsData;
  uiLang: UILanguage;
  t: UIStrings;
}

export const AccuracyView: React.FC<AccuracyViewProps> = ({
  metrics,
  uiLang,
  t,
}) => {
  const cards = [
    {
      label: t.accuracy.precision,
      value: `${(metrics.precision * 100).toFixed(1)}%`,
      desc: t.accuracy.precisionDesc,
    },
    {
      label: t.accuracy.recall,
      value: `${(metrics.recall * 100).toFixed(1)}%`,
      desc: t.accuracy.recallDesc,
    },
    {
      label: t.accuracy.f1,
      value: `${(metrics.f1 * 100).toFixed(1)}%`,
      desc: t.accuracy.f1Desc,
    },
    {
      label: t.accuracy.threshold,
      value: `${(metrics.threshold * 100).toFixed(1)}%`,
      desc: t.accuracy.thresholdDesc,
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
    </div>
  );
};
