import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpDown, Play, Search, Square } from 'lucide-react';
import type {
  Machine,
  MachineStatus,
  UILanguage,
} from '../types/factory';
import { translateMachineReason, type UIStrings } from '../utils/translations';

interface HealthDashboardProps {
  machines: Machine[];
  selectedMachineId: string | null;
  onSelectMachine: (machine: Machine) => void;
  onGoToAlerts: () => void;
  snapshotTimestamp: string;
  isReplaying: boolean;
  onToggleReplay: () => void;
  uiLang: UILanguage;
  t: UIStrings;
}

type StatusFilter = 'all' | MachineStatus;
type SortMode = 'risk-desc' | 'risk-asc' | 'id-asc';

export const HealthDashboard: React.FC<HealthDashboardProps> = ({
  machines,
  selectedMachineId,
  onSelectMachine,
  onGoToAlerts,
  snapshotTimestamp,
  isReplaying,
  onToggleReplay,
  uiLang,
  t,
}) => {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortMode>('risk-desc');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    let green = 0;
    let yellow = 0;
    let red = 0;
    for (const m of machines) {
      if (m.status === 'red') red += 1;
      else if (m.status === 'yellow') yellow += 1;
      else green += 1;
    }
    return { total: machines.length, green, yellow, red };
  }, [machines]);

  const redMachines = useMemo(
    () => machines.filter((m) => m.status === 'red').sort((a, b) => b.risk - a.risk),
    [machines]
  );

  const visibleMachines = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = machines.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.reasons.some((r) => r.toLowerCase().includes(q))
      );
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'risk-desc') return b.risk - a.risk || a.id.localeCompare(b.id);
      if (sortBy === 'risk-asc') return a.risk - b.risk || a.id.localeCompare(b.id);
      return a.id.localeCompare(b.id);
    });
  }, [machines, filter, sortBy, search]);

  const statusLabel = (s: MachineStatus) =>
    s === 'red'
      ? t.dashboard.statusRed
      : s === 'yellow'
        ? t.dashboard.statusYellow
        : t.dashboard.statusGreen;

  return (
    <div className="space-y-6">
      {/* Page Title & Snapshot / Replay */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.dashboard.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.dashboard.subtitle}
          </p>
          <p className={`mt-1 text-xs text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {isReplaying ? t.dashboard.replayingLabel : t.dashboard.backtestSnapshotLabel}:{' '}
            <span className="font-mono-tabular font-medium text-[#3E2F23]">
              {snapshotTimestamp}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleReplay}
          className={`min-h-[40px] inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2 text-xs font-medium transition-colors shrink-0 ${
            isReplaying
              ? 'bg-[#8B6B4A] text-[#FAF6EE] hover:bg-[#755A3D]'
              : 'border border-[#9C7E5E] bg-[#FAF6EE] text-[#3E2F23] hover:bg-[#F0E8DA]'
          } ${uiLang === 'ur' ? 'font-urdu' : ''}`}
        >
          {isReplaying ? (
            <>
              <Square className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{t.dashboard.stopReplayButton}</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{t.dashboard.replayButton}</span>
            </>
          )}
        </button>
      </div>

      {/* Red Machine Alert Banner */}
      {redMachines.length > 0 && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[12px] border border-[#D98E86] bg-[#F8E3E0] px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#8F3A33] shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="text-sm text-[#8F3A33]">
              <span className="font-semibold">
                {t.alerts.redBannerPrefix}: {redMachines.length} {t.header.activeAlerts}
              </span>
              <span className="mx-2 text-[#D98E86]" aria-hidden="true">—</span>
              <span className="font-mono-tabular text-[#8F3A33]">
                {redMachines.slice(0, 5).map((m) => `${m.id} (${m.risk.toFixed(0)}%)`).join(', ')}
                {redMachines.length > 5 ? ` +${redMachines.length - 5} more` : ''}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToAlerts}
            className="min-h-[38px] shrink-0 rounded-[8px] bg-[#8B6B4A] px-4 py-2 text-xs font-semibold text-[#FAF6EE] hover:bg-[#755A3D] transition-colors whitespace-nowrap"
          >
            {t.alerts.viewAlerts}
          </button>
        </div>
      )}

      {/* 4 Summary Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] px-4 py-3">
          <span className={`text-xs font-medium text-[#7A6652] truncate ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.dashboard.totalMachines}
          </span>
          <span className="font-mono-tabular text-base font-semibold text-[#3E2F23] shrink-0">
            {counts.total}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] px-4 py-3">
          <span className={`inline-flex items-center gap-2 text-xs font-medium text-[#3F6B4A] truncate ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            <span className="h-2 w-2 rounded-full bg-[#8FB996] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.dashboard.healthyGreen}</span>
          </span>
          <span className="font-mono-tabular text-base font-semibold text-[#3F6B4A] shrink-0">
            {counts.green}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] px-4 py-3">
          <span className={`inline-flex items-center gap-2 text-xs font-medium text-[#8A6A1F] truncate ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            <span className="h-2 w-2 rounded-full bg-[#E5C07B] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.dashboard.warningYellow}</span>
          </span>
          <span className="font-mono-tabular text-base font-semibold text-[#8A6A1F] shrink-0">
            {counts.yellow}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] px-4 py-3">
          <span className={`inline-flex items-center gap-2 text-xs font-medium text-[#8F3A33] truncate ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            <span className="h-2 w-2 rounded-full bg-[#D98E86] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.dashboard.criticalRed}</span>
          </span>
          <span className="font-mono-tabular text-base font-semibold text-[#8F3A33] shrink-0">
            {counts.red}
          </span>
        </div>
      </div>

      {/* Filter, Search, and Sort Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-[8px] bg-[#F0E8DA] p-1"
          role="group"
          aria-label="Filter machines by status"
        >
          {(
            [
              { key: 'all', label: `${t.dashboard.filterAll} (${counts.total})` },
              { key: 'red', label: `${t.dashboard.filterRed} (${counts.red})` },
              { key: 'yellow', label: `${t.dashboard.filterYellow} (${counts.yellow})` },
              { key: 'green', label: `${t.dashboard.filterGreen} (${counts.green})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-[36px] rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.key
                  ? 'bg-[#FFFDF8] text-[#3E2F23] font-semibold shadow-[0_1px_2px_rgba(90,60,30,0.06)]'
                  : 'text-[#7A6652] hover:text-[#3E2F23]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A6652]" strokeWidth={1.75} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.dashboard.searchPlaceholder}
              aria-label={t.dashboard.searchPlaceholder}
              className="min-h-[40px] w-full sm:w-64 rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] pl-9 pr-3 text-sm text-[#3E2F23] placeholder:text-[#9A8570] focus:border-[#B08968] focus:outline-none"
            />
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3 h-4 w-4 text-[#7A6652]" strokeWidth={1.75} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              aria-label="Sort machines"
              className="min-h-[40px] w-full sm:w-auto rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] pl-9 pr-8 text-sm font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
            >
              <option value="risk-desc">{t.dashboard.sortRiskDesc}</option>
              <option value="risk-asc">{t.dashboard.sortRiskAsc}</option>
              <option value="id-asc">{t.dashboard.sortIdAsc}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Machine Grid */}
      {visibleMachines.length === 0 ? (
        <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] shadow-[0_1px_3px_rgba(90,60,30,0.06)] p-10 text-center space-y-3">
          <p className="text-sm text-[#7A6652]">{t.dashboard.noMachinesMatch}</p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearch('');
            }}
            className="min-h-[40px] rounded-[8px] bg-[#8B6B4A] px-4 py-2 text-xs font-semibold text-[#FAF6EE] hover:bg-[#755A3D] transition-colors"
          >
            {t.dashboard.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleMachines.map((machine) => {
            const dotClass =
              machine.status === 'red'
                ? 'bg-[#D98E86]'
                : machine.status === 'yellow'
                  ? 'bg-[#E5C07B]'
                  : 'bg-[#8FB996]';
            const badgeClass =
              machine.status === 'red'
                ? 'bg-[#F8E3E0] text-[#8F3A33]'
                : machine.status === 'yellow'
                  ? 'bg-[#FAF0D7] text-[#8A6A1F]'
                  : 'bg-[#E6F1E8] text-[#3F6B4A]';
            const isSelected = selectedMachineId === machine.id;

            return (
              <button
                key={machine.id}
                type="button"
                onClick={() => onSelectMachine(machine)}
                title={statusLabel(machine.status)}
                className={`flex flex-col justify-between text-left rounded-[12px] border bg-[#FFFDF8] p-5 shadow-[0_1px_3px_rgba(90,60,30,0.06)] transition-colors hover:border-[#B08968] focus-visible:outline-2 focus-visible:outline-[#B08968] ${
                  isSelected
                    ? 'border-[#B08968] ring-1 ring-[#B08968]'
                    : 'border-[#E8DFD0]'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${dotClass}`}
                      aria-hidden="true"
                    />
                    <span className="font-mono-tabular text-sm sm:text-base font-semibold text-[#3E2F23] truncate">
                      {machine.id}
                    </span>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 font-mono-tabular text-xs font-semibold shrink-0 ${badgeClass}`}>
                    {machine.risk.toFixed(1)}%
                  </span>
                </div>

                <p className={`mt-2.5 w-full text-xs sm:text-sm text-[#7A6652] truncate ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
                  {translateMachineReason(
                    machine.reasons[0] ?? 'Operating within normal baseline',
                    uiLang
                  )}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
