import React from 'react';
import { Menu } from 'lucide-react';
import type { UILanguage } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface HeaderBarProps {
  onOpenMobileMenu: () => void;
  uiLang: UILanguage;
  onToggleLanguage: (lang: UILanguage) => void;
  t: UIStrings;
  sectionTitle: string;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onOpenMobileMenu,
  uiLang,
  onToggleLanguage,
  t,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E8DFD0] bg-[#FAF6EE]/95 backdrop-blur-xs px-4 py-2.5 lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-[8px] text-[#3E2F23] hover:bg-[#F0E8DA] focus-visible:outline-2 focus-visible:outline-[#B08968]"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
        </button>

        <div className={`flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0 ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
          <span className="font-display text-base font-semibold tracking-tight text-[#3E2F23] whitespace-nowrap shrink-0">
            {t.appName}
          </span>
          <span className="text-xs text-[#7A6652] whitespace-nowrap truncate">
            {t.tagline}
          </span>
        </div>
      </div>

      <div
        className="flex items-center gap-1 rounded-[8px] bg-[#F0E8DA] p-1 shrink-0"
        role="group"
        aria-label={t.header.languageLabel}
      >
        <button
          type="button"
          onClick={() => onToggleLanguage('en')}
          className={`min-h-[32px] px-3 py-1 text-xs font-medium rounded-[6px] transition-colors whitespace-nowrap shrink-0 ${
            uiLang === 'en'
              ? 'bg-[#FFFDF8] text-[#3E2F23] shadow-[0_1px_2px_rgba(90,60,30,0.08)]'
              : 'text-[#7A6652] hover:text-[#3E2F23]'
          }`}
        >
          English
        </button>
        <button
          type="button"
          onClick={() => onToggleLanguage('ur')}
          className={`font-urdu min-h-[32px] px-3 py-1 text-xs font-medium rounded-[6px] transition-colors whitespace-nowrap shrink-0 ${
            uiLang === 'ur'
              ? 'bg-[#FFFDF8] text-[#3E2F23] shadow-[0_1px_2px_rgba(90,60,30,0.08)]'
              : 'text-[#7A6652] hover:text-[#3E2F23]'
          }`}
        >
          اردو
        </button>
      </div>
    </header>
  );
};
