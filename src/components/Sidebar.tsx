import React from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ClipboardList,
  FlaskConical,
  MessageSquare,
  X,
} from 'lucide-react';
import type { NavSection, UILanguage } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  uiLang: UILanguage;
  t: UIStrings;
  redCount: number;
  openWorkOrdersCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  uiLang,
  t,
  redCount,
  openWorkOrdersCount,
}) => {
  const navItems: Array<{
    id: NavSection;
    label: string;
    shortLabel?: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    count?: number;
    urgent?: boolean;
  }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Activity },
    { id: 'chat', label: t.nav.chat, icon: MessageSquare },
    {
      id: 'work-orders',
      label: t.nav.workOrders,
      icon: ClipboardList,
      count: openWorkOrdersCount > 0 ? openWorkOrdersCount : undefined,
    },
    {
      id: 'alerts',
      label: t.nav.alerts,
      icon: AlertTriangle,
      count: redCount > 0 ? redCount : undefined,
      urgent: redCount > 0,
    },
    { id: 'accuracy', label: t.nav.accuracy, icon: BarChart3 },
    { id: 'test-reading', label: t.nav.testReading, icon: FlaskConical },
  ];

  const handleNav = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#3E2F23]/25 backdrop-blur-xs lg:hidden no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-56 shrink-0 flex-col bg-[#F0E8DA] text-[#3E2F23] border-r border-[#E2D6C3] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary Navigation"
      >
        <div className="flex lg:hidden items-center justify-between px-4 py-3.5 border-b border-[#E2D6C3]">
          <div className={uiLang === 'ur' ? 'font-urdu' : ''}>
            <div className="font-display text-base font-semibold tracking-tight text-[#3E2F23]">
              {t.appName}
            </div>
            <p className="text-xs text-[#7A6652]">
              {t.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[8px] text-[#7A6652] hover:bg-[#E3D3BC] hover:text-[#3E2F23] focus-visible:outline-2 focus-visible:outline-[#B08968]"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[42px] flex items-center justify-between gap-2.5 rounded-[8px] px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#B08968] ${
                  isActive
                    ? 'bg-[#E3D3BC] text-[#3E2F23] font-semibold'
                    : 'text-[#6A5745] font-medium hover:bg-[#E7DDD0] hover:text-[#3E2F23]'
                } ${uiLang === 'ur' ? 'font-urdu' : ''}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    strokeWidth={1.75}
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#3E2F23]' : 'text-[#7A6652]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`font-mono-tabular text-xs font-semibold shrink-0 rounded-full px-1.5 py-0.5 ${
                      item.urgent
                        ? 'bg-[#F8E3E0] text-[#8F3A33]'
                        : 'text-[#7A6652]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3.5 border-t border-[#E2D6C3] text-[11px] text-[#7A6652] leading-relaxed">
          <p className={uiLang === 'ur' ? 'font-urdu' : ''}>{t.footerNote}</p>
        </div>
      </aside>
    </>
  );
};
