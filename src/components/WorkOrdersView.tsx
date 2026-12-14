import React, { useState } from 'react';
import { ClipboardList, Plus, Printer } from 'lucide-react';
import type {
  Machine,
  UILanguage,
  WorkOrder,
  WorkOrderStatus,
} from '../types/factory';
import { SAMPLE_TECHNICIANS } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface WorkOrdersViewProps {
  workOrders: WorkOrder[];
  activeWorkOrderId: string | null;
  onSelectWorkOrder: (id: string) => void;
  onUpdateStatus: (id: string, status: WorkOrderStatus) => void;
  onUpdateTechnician: (id: string, technician: string) => void;
  machines: Machine[];
  onCreateForMachine: (machine: Machine) => void;
  creatingWo: boolean;
  onGoToDashboard: () => void;
  uiLang: UILanguage;
  t: UIStrings;
}

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  workOrders,
  activeWorkOrderId,
  onSelectWorkOrder,
  onUpdateStatus,
  onUpdateTechnician,
  machines,
  onCreateForMachine,
  creatingWo,
  onGoToDashboard,
  uiLang,
  t,
}) => {
  const [quickMachineId, setQuickMachineId] = useState(
    machines.find((m) => m.status === 'red')?.id ?? machines[0]?.id ?? 'M-054'
  );

  const activeOrder =
    workOrders.find((wo) => wo.work_order_id === activeWorkOrderId) ??
    workOrders[0] ??
    null;

  const handlePrint = () => {
    window.print();
  };

  const priorityBadge = (p: WorkOrder['priority']) =>
    p === 'High'
      ? 'bg-[#F8E3E0] text-[#8F3A33]'
      : p === 'Medium'
        ? 'bg-[#FAF0D7] text-[#8A6A1F]'
        : 'bg-[#E6F1E8] text-[#3F6B4A]';

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.workOrders.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.workOrders.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={quickMachineId}
            onChange={(e) => setQuickMachineId(e.target.value)}
            aria-label="Select machine for new work order"
            className="min-h-[40px] rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 text-sm font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
          >
            {machines
              .slice()
              .sort((a, b) => b.risk - a.risk)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.status.toUpperCase()} ({m.risk.toFixed(0)}%)
                </option>
              ))}
          </select>

          <button
            type="button"
            disabled={creatingWo}
            onClick={() => {
              const found = machines.find((m) => m.id === quickMachineId);
              if (found) onCreateForMachine(found);
            }}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-[8px] bg-[#8B6B4A] px-4 py-2 text-sm font-medium text-[#FAF6EE] hover:bg-[#755A3D] disabled:opacity-60 transition-colors"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>
              {creatingWo ? t.workOrders.generating : t.workOrders.newManualWo}
            </span>
          </button>
        </div>
      </div>

      {workOrders.length === 0 ? (
        <div className="no-print rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] shadow-[0_1px_3px_rgba(90,60,30,0.06)] p-10 text-center space-y-3 max-w-xl mx-auto">
          <ClipboardList className="h-8 w-8 text-[#B08968] mx-auto" strokeWidth={1.75} />
          <h2 className="font-display text-base font-semibold text-[#3E2F23]">
            {t.workOrders.emptyTitle}
          </h2>
          <p className="text-sm text-[#7A6652]">{t.workOrders.emptySubtitle}</p>
          <button
            type="button"
            onClick={onGoToDashboard}
            className="min-h-[40px] rounded-[8px] bg-[#8B6B4A] px-4 py-2 text-sm font-medium text-[#FAF6EE] hover:bg-[#755A3D] transition-colors"
          >
            {t.workOrders.goToDashboard}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Work Order List */}
          <div className="no-print xl:col-span-5 space-y-4">
            {workOrders.map((wo) => {
              const selected = activeOrder?.work_order_id === wo.work_order_id;
              return (
                <button
                  key={wo.work_order_id}
                  type="button"
                  onClick={() => onSelectWorkOrder(wo.work_order_id)}
                  className={`w-full text-left rounded-[12px] border bg-[#FFFDF8] p-5 shadow-[0_1px_3px_rgba(90,60,30,0.06)] transition-colors ${
                    selected
                      ? 'border-[#B08968] ring-1 ring-[#B08968]'
                      : 'border-[#E8DFD0] hover:border-[#B08968]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-mono-tabular font-semibold text-[#3E2F23]">
                        {wo.work_order_id}
                      </span>
                      <span aria-hidden="true" className="text-[#C8B9A6]">·</span>
                      <span className="font-mono-tabular font-medium text-[#7A6652]">
                        {wo.machine_id}
                      </span>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${priorityBadge(wo.priority)}`}>
                      {wo.priority} Priority
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#3E2F23] line-clamp-2">
                    {wo.problem}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#7A6652]">
                    <span>{wo.assigned_technician}</span>
                    <span className="font-mono-tabular">
                      {wo.status} · {wo.date}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Printable Work Order Sheet */}
          {activeOrder && (
            <div className="xl:col-span-7 print-only-container rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#EFE8DA] pb-5 print:border-neutral-300">
                <div>
                  <p className="text-xs font-medium text-[#7A6652]">
                    FactoryMind AI · Maintenance Work Order
                  </p>
                  <h2 className="mt-1 font-mono-tabular text-xl font-semibold text-[#3E2F23]">
                    {activeOrder.work_order_id} — {activeOrder.machine_id}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="no-print min-h-[40px] inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-4 py-2 text-sm font-medium text-[#3E2F23] hover:bg-[#F0E8DA] shrink-0 transition-colors"
                >
                  <Printer className="h-4 w-4" strokeWidth={1.75} />
                  <span>{t.workOrders.printPdf}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-[#EFE8DA] pb-5 text-sm print:border-neutral-300">
                <div>
                  <p className="text-xs text-[#7A6652]">{t.workOrders.priority}</p>
                  <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold print:p-0 print:rounded-none ${priorityBadge(activeOrder.priority)}`}>
                    {activeOrder.priority}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-[#7A6652]">{t.workOrders.downtimeHours}</p>
                  <p className="mt-1 font-mono-tabular font-semibold text-[#3E2F23]">
                    {activeOrder.estimated_downtime_hours} hrs
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#7A6652]">{t.workOrders.date}</p>
                  <p className="mt-1 font-mono-tabular font-semibold text-[#3E2F23]">
                    {activeOrder.date}
                  </p>
                </div>
                <div>
                  <label className="block text-xs text-[#7A6652]">
                    Status
                    <select
                      value={activeOrder.status}
                      onChange={(e) =>
                        onUpdateStatus(
                          activeOrder.work_order_id,
                          e.target.value as WorkOrderStatus
                        )
                      }
                      className="no-print mt-1 block w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-2.5 py-1.5 text-xs font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                    >
                      <option value="Open">{t.workOrders.statusOpen}</option>
                      <option value="In progress">{t.workOrders.statusInProgress}</option>
                      <option value="Done">{t.workOrders.statusDone}</option>
                    </select>
                    <span className="hidden print:block mt-1 font-semibold text-black">
                      {activeOrder.status}
                    </span>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#7A6652]">
                  {t.workOrders.assignedTech}
                  <select
                    value={activeOrder.assigned_technician}
                    onChange={(e) =>
                      onUpdateTechnician(activeOrder.work_order_id, e.target.value)
                    }
                    className="no-print mt-1.5 block w-full sm:w-64 rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3 py-2 text-sm font-medium text-[#3E2F23] focus:border-[#B08968] focus:outline-none"
                  >
                    {SAMPLE_TECHNICIANS.map((tech) => (
                      <option key={tech} value={tech}>
                        {tech}
                      </option>
                    ))}
                  </select>
                  <span className="hidden print:block mt-1 text-sm font-semibold text-black">
                    {activeOrder.assigned_technician}
                  </span>
                </label>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[#7A6652]">
                  Problem Summary
                </h3>
                <p className="text-sm text-[#3E2F23] leading-relaxed">
                  {activeOrder.problem}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#7A6652]">
                  {t.workOrders.repairSteps}
                </h3>
                <ol className="space-y-2.5 list-decimal list-inside text-sm text-[#3E2F23] leading-relaxed">
                  {activeOrder.steps.map((step, i) => (
                    <li key={i} className="pl-1">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
