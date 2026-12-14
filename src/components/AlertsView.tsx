import React from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Mail,
  MessageCircle,
  Zap,
} from 'lucide-react';
import type { AlertItem, UILanguage, WorkOrder } from '../types/factory';
import type { UIStrings } from '../utils/translations';

interface AlertsViewProps {
  alerts: AlertItem[];
  workOrders: WorkOrder[];
  supervisorPhone: string;
  onChangeSupervisorPhone: (val: string) => void;
  supervisorEmail: string;
  onChangeSupervisorEmail: (val: string) => void;
  onSimulateRed: () => void;
  onCreateWorkOrderForAlert: (alert: AlertItem) => void;
  creatingWo: boolean;
  uiLang: UILanguage;
  t: UIStrings;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  alerts,
  workOrders,
  supervisorPhone,
  onChangeSupervisorPhone,
  supervisorEmail,
  onChangeSupervisorEmail,
  onSimulateRed,
  onCreateWorkOrderForAlert,
  creatingWo,
  uiLang,
  t,
}) => {
  const buildAlertMessage = (alert: AlertItem) => {
    const linkedWo =
      alert.work_order_id ||
      workOrders.find((w) => w.machine_id === alert.machine_id)?.work_order_id;
    const lines = [
      `FactoryMind AI CRITICAL ALERT`,
      `Machine: ${alert.machine_id}`,
      `Risk: ${alert.risk.toFixed(1)}%`,
      `Reasons: ${alert.reasons.join('; ')}`,
      linkedWo ? `Work Order: ${linkedWo}` : `Action: Immediate inspection required`,
      `Logged: ${alert.time}`,
    ];
    return lines.join('\n');
  };

  const sanitizedPhone = supervisorPhone.replace(/[^\d]/g, '') || '923000000000';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className={`font-display text-xl font-semibold text-[#3E2F23] tracking-tight ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.alerts.title}
          </h1>
          <p className={`mt-1 text-sm text-[#7A6652] ${uiLang === 'ur' ? 'font-urdu' : ''}`}>
            {t.alerts.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onSimulateRed}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#8B6B4A] px-4 py-2 text-sm font-medium text-[#FAF6EE] hover:bg-[#755A3D] transition-colors shrink-0"
        >
          <Zap className="h-4 w-4" strokeWidth={1.75} />
          <span>{t.alerts.simulateRedButton}</span>
        </button>
      </div>

      {/* Supervisor Contact Settings */}
      <section className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-5 sm:p-6 shadow-[0_1px_3px_rgba(90,60,30,0.06)] space-y-4">
        <h2 className="text-sm font-semibold text-[#3E2F23]">
          {t.alerts.supervisorSettings}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block text-xs font-medium text-[#7A6652]">
            {t.alerts.supervisorPhoneLabel}
            <input
              type="tel"
              value={supervisorPhone}
              onChange={(e) => onChangeSupervisorPhone(e.target.value)}
              placeholder="923000000000"
              className="mt-1.5 min-h-[40px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3.5 font-mono-tabular text-sm text-[#3E2F23] placeholder:text-[#9A8570] focus:border-[#B08968] focus:outline-none"
            />
          </label>
          <label className="block text-xs font-medium text-[#7A6652]">
            {t.alerts.supervisorEmailLabel}
            <input
              type="email"
              value={supervisorEmail}
              onChange={(e) => onChangeSupervisorEmail(e.target.value)}
              placeholder="supervisor@factorymind.pk"
              className="mt-1.5 min-h-[40px] w-full rounded-[8px] border border-[#E2D6C3] bg-[#FFFDF8] px-3.5 text-sm text-[#3E2F23] placeholder:text-[#9A8570] focus:border-[#B08968] focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Alerts List */}
      {alerts.length === 0 ? (
        <div className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-10 text-center text-sm text-[#7A6652] shadow-[0_1px_3px_rgba(90,60,30,0.06)]">
          {t.alerts.emptyAlerts}
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => {
            const linkedWo =
              alert.work_order_id ||
              workOrders.find((w) => w.machine_id === alert.machine_id)?.work_order_id;
            const messageText = buildAlertMessage(alert);
            const whatsappUrl = `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(
              messageText
            )}`;
            const emailSubject = encodeURIComponent(
              `[FactoryMind AI] Critical Alert: ${alert.machine_id} (${alert.risk.toFixed(1)}% risk)`
            );
            const emailBody = encodeURIComponent(messageText);
            const mailtoUrl = `mailto:${encodeURIComponent(
              supervisorEmail || 'supervisor@factorymind.pk'
            )}?subject=${emailSubject}&body=${emailBody}`;

            return (
              <div
                key={alert.id}
                className="rounded-[12px] border border-[#E8DFD0] bg-[#FFFDF8] p-5 shadow-[0_1px_3px_rgba(90,60,30,0.06)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#D98E86] shrink-0" aria-hidden="true" />
                    <span className="font-mono-tabular text-base font-semibold text-[#3E2F23]">
                      {alert.machine_id}
                    </span>
                    <span className="rounded-full bg-[#F8E3E0] px-2.5 py-0.5 font-mono-tabular text-xs font-semibold text-[#8F3A33]">
                      {alert.risk.toFixed(1)}% Risk
                    </span>
                    {linkedWo && (
                      <span className="rounded-full bg-[#F0E8DA] px-2.5 py-0.5 font-mono-tabular text-xs font-medium text-[#3E2F23]">
                        {linkedWo}
                      </span>
                    )}
                    {alert.simulated && (
                      <span className="rounded-full bg-[#FAF0D7] px-2.5 py-0.5 text-xs font-medium text-[#8A6A1F]">
                        Demo simulation
                      </span>
                    )}
                    <span className="font-mono-tabular text-xs text-[#7A6652]">
                      {alert.time}
                    </span>
                  </div>
                  <p className="text-sm text-[#7A6652]">
                    {alert.reasons.join(' · ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-2 rounded-[8px] bg-[#8B6B4A] px-3.5 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-[#755A3D] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                    <span>{t.alerts.sendWhatsApp}</span>
                  </a>

                  <a
                    href={mailtoUrl}
                    className="min-h-[40px] inline-flex items-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] transition-colors"
                  >
                    <Mail className="h-4 w-4" strokeWidth={1.75} />
                    <span>{t.alerts.sendEmail}</span>
                  </a>

                  {!linkedWo && (
                    <button
                      type="button"
                      disabled={creatingWo}
                      onClick={() => onCreateWorkOrderForAlert(alert)}
                      className="min-h-[40px] inline-flex items-center gap-2 rounded-[8px] border border-[#9C7E5E] bg-[#FAF6EE] px-3.5 py-2 text-xs font-medium text-[#3E2F23] hover:bg-[#F0E8DA] disabled:opacity-60 transition-colors"
                    >
                      <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
                      <span>{t.alerts.createWo}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
