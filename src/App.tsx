import { useEffect, useMemo, useRef, useState } from 'react';
import machinesRaw from './data/machines.json';
import metricsRaw from './data/metrics.json';
import baselineRaw from './data/baseline.json';
import manualRaw from './data/manual.json';
import manualPumpRaw from './data/manual_pump.json';
import historyRaw from './data/history.json';
import modelCardRaw from './data/model_card.json';
import timelineRaw from './data/timeline.json';
import azureModelRaw from './data/azure_model.json';
import metricsAi4iRaw from './data/metrics_ai4i.json';
import modelCardAi4iRaw from './data/model_card_ai4i.json';

import type {
  AlertItem,
  BaselineData,
  ChatMessage,
  HistoryRecord,
  Machine,
  MachineStatus,
  ManualPage,
  MetricsData,
  ModelCardData,
  NavSection,
  TimelineMap,
  UILanguage,
  WorkOrder,
  WorkOrderStatus,
} from './types/factory';
import { SAMPLE_TECHNICIANS } from './types/factory';
import { UI_TRANSLATIONS } from './utils/translations';
import { buildFallbackWorkOrder } from './utils/fallbackResponses';
import {
  createAutoFallbackWorkOrder,
  getNextWorkOrderId,
} from './utils/workOrderAutomation';
import { mergeManuals } from './utils/retrieval';
import type { AzureModelData } from './utils/azureModel';

import { Sidebar } from './components/Sidebar';
import { HeaderBar } from './components/HeaderBar';
import { HealthDashboard } from './components/HealthDashboard';
import { MachineDetailPanel } from './components/MachineDetailPanel';
import { AiTechnicianChat } from './components/AiTechnicianChat';
import { WorkOrdersView } from './components/WorkOrdersView';
import { AlertsView } from './components/AlertsView';
import { AccuracyView } from './components/AccuracyView';
import { TestReadingView } from './components/TestReadingView';

const STORAGE_WORK_ORDERS = 'factorymind_work_orders_v1';
const STORAGE_PHONE = 'factorymind_supervisor_phone_v1';
const STORAGE_EMAIL = 'factorymind_supervisor_email_v1';
const STORAGE_LANG = 'factorymind_ui_lang_v1';

const initialMachines = machinesRaw as Machine[];
const metricsData = metricsRaw as MetricsData;
const baselineData = baselineRaw as BaselineData;
const manualData = mergeManuals(
  manualRaw as ManualPage[],
  manualPumpRaw as ManualPage[]
);
const historyData = historyRaw as HistoryRecord[];
const modelCardData = modelCardRaw as ModelCardData;
const timelineData = timelineRaw as TimelineMap;
const azureModelData = azureModelRaw as AzureModelData;
const ai4iMetricsData = metricsAi4iRaw as MetricsData;
const ai4iModelCardData = modelCardAi4iRaw as ModelCardData;

function loadStoredWorkOrders(): WorkOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_WORK_ORDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkOrder[]) : [];
  } catch {
    return [];
  }
}

function buildInitialAlerts(machines: Machine[]): AlertItem[] {
  const nowStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  return machines
    .filter((m) => m.status === 'red')
    .sort((a, b) => b.risk - a.risk)
    .map((m) => ({
      id: `alert-${m.id}`,
      machine_id: m.id,
      risk: m.risk,
      reasons: m.reasons,
      time: nowStr,
    }));
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [uiLang, setUiLang] = useState<UILanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG);
      return saved === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });

  const [machines, setMachines] = useState<Machine[]>(initialMachines);
  const machinesRef = useRef<Machine[]>(machines);
  machinesRef.current = machines;
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayStep, setReplayStep] = useState(0);
  const [detailMachineId, setDetailMachineId] = useState<string | null>(null);
  const [chatMachineId, setChatMachineId] = useState<string>(
    () =>
      initialMachines
        .slice()
        .sort((a, b) => b.risk - a.risk)[0]?.id ?? 'M-001'
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(loadStoredWorkOrders);
  const [activeWorkOrderId, setActiveWorkOrderId] = useState<string | null>(
    () => loadStoredWorkOrders()[0]?.work_order_id ?? null
  );
  const [creatingWo, setCreatingWo] = useState(false);

  const [alerts, setAlerts] = useState<AlertItem[]>(() =>
    buildInitialAlerts(initialMachines)
  );
  const workOrdersRef = useRef<WorkOrder[]>(workOrders);
  workOrdersRef.current = workOrders;
  const alertsRef = useRef<AlertItem[]>(alerts);
  alertsRef.current = alerts;
  const processedAutoWoAlertIdsRef = useRef<Set<string>>(new Set());
  const [supervisorPhone, setSupervisorPhone] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_PHONE) || '923000000000';
    } catch {
      return '923000000000';
    }
  });
  const [supervisorEmail, setSupervisorEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_EMAIL) || 'supervisor@factorymind.pk';
    } catch {
      return 'supervisor@factorymind.pk';
    }
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WORK_ORDERS, JSON.stringify(workOrders));
    } catch {
      // ignore storage quota errors
    }
  }, [workOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PHONE, supervisorPhone);
    } catch {
      // ignore
    }
  }, [supervisorPhone]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EMAIL, supervisorEmail);
    } catch {
      // ignore
    }
  }, [supervisorEmail]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG, uiLang);
    } catch {
      // ignore
    }
  }, [uiLang]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const t = UI_TRANSLATIONS[uiLang];

  const redCount = useMemo(
    () => machines.filter((m) => m.status === 'red').length,
    [machines]
  );

  const openWorkOrdersCount = useMemo(
    () => workOrders.filter((w) => w.status !== 'Done').length,
    [workOrders]
  );

  const detailMachine = useMemo(
    () => machines.find((m) => m.id === detailMachineId) ?? null,
    [machines, detailMachineId]
  );

  const buildGeminiWorkOrderPayload = async (params: {
    machine?: Machine;
    machineId: string;
    risk: number;
    status: string;
    reasons: string[];
    diagnosis?: string;
    nextId: string;
  }): Promise<WorkOrder> => {
    const res = await fetch('/api/work-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        machineId: params.machineId,
        risk: params.risk,
        status: params.status,
        reasons: params.reasons,
        diagnosis: params.diagnosis,
        nextWorkOrderId: params.nextId,
      }),
    });

    const data = (await res.json()) as { workOrder?: Partial<WorkOrder> };
    if (!res.ok || !data.workOrder) {
      throw new Error('Fallback work order');
    }

    const rawWo = data.workOrder;
    const validTech = SAMPLE_TECHNICIANS.includes(
      rawWo.assigned_technician as (typeof SAMPLE_TECHNICIANS)[number]
    )
      ? (rawWo.assigned_technician as string)
      : SAMPLE_TECHNICIANS[0];

    const validPriority =
      rawWo.priority === 'High' ||
      rawWo.priority === 'Medium' ||
      rawWo.priority === 'Low'
        ? rawWo.priority
        : params.status === 'red' || params.risk >= 80
          ? 'High'
          : 'Medium';

    return {
      work_order_id: params.nextId,
      machine_id: rawWo.machine_id || params.machineId,
      problem:
        rawWo.problem ||
        params.reasons.join('; ') ||
        'Inspection required',
      priority: validPriority,
      steps:
        Array.isArray(rawWo.steps) && rawWo.steps.length > 0
          ? rawWo.steps
          : buildFallbackWorkOrder({
              machine: params.machine,
              machineId: params.machineId,
              diagnosis: params.diagnosis,
              nextId: params.nextId,
            }).steps,
      assigned_technician: validTech,
      estimated_downtime_hours:
        typeof rawWo.estimated_downtime_hours === 'number'
          ? rawWo.estimated_downtime_hours
          : 2,
      date: rawWo.date || new Date().toISOString().slice(0, 10),
      status: 'Open',
    };
  };

  const generateAndSaveWorkOrder = async (params: {
    machine?: Machine;
    machineId: string;
    risk: number;
    status: string;
    reasons: string[];
    diagnosis?: string;
  }) => {
    if (creatingWo) return;
    setCreatingWo(true);
    const nextId = getNextWorkOrderId(workOrdersRef.current);

    try {
      const created = await buildGeminiWorkOrderPayload({
        ...params,
        nextId,
      });

      setWorkOrders((prev) => [created, ...prev]);
      setActiveWorkOrderId(created.work_order_id);
      setAlerts((prev) =>
        prev.map((a) =>
          a.machine_id === created.machine_id && !a.work_order_id
            ? { ...a, work_order_id: created.work_order_id }
            : a
        )
      );
      setDetailMachineId(null);
      setActiveSection('work-orders');
      setToastMessage(`Created ${created.work_order_id} for ${created.machine_id}`);
    } catch {
      const fallback = buildFallbackWorkOrder({
        machine: params.machine,
        machineId: params.machineId,
        diagnosis: params.diagnosis,
        nextId,
      });
      setWorkOrders((prev) => [fallback, ...prev]);
      setActiveWorkOrderId(fallback.work_order_id);
      setAlerts((prev) =>
        prev.map((a) =>
          a.machine_id === fallback.machine_id && !a.work_order_id
            ? { ...a, work_order_id: fallback.work_order_id }
            : a
        )
      );
      setDetailMachineId(null);
      setActiveSection('work-orders');
      setToastMessage(`Created ${fallback.work_order_id} for ${fallback.machine_id}`);
    } finally {
      setCreatingWo(false);
    }
  };

  const autoCreateWorkOrderForAlert = (
    alert: AlertItem,
    machine?: Machine
  ): AlertItem => {
    const auto = createAutoFallbackWorkOrder({
      alert,
      machine,
      existingWorkOrders: workOrdersRef.current,
      existingAlerts: alertsRef.current,
      processedAlertIds: processedAutoWoAlertIdsRef.current,
    });
    if (!auto) {
      return alert;
    }

    const { workOrder: fallbackWo, linkedAlert } = auto;
    const nextWorkOrders = [fallbackWo, ...workOrdersRef.current];
    workOrdersRef.current = nextWorkOrders;
    setWorkOrders(nextWorkOrders);
    setActiveWorkOrderId((prev) => prev ?? fallbackWo.work_order_id);
    setToastMessage(`Work order ${fallbackWo.work_order_id} created automatically`);

    void buildGeminiWorkOrderPayload({
      machine,
      machineId: alert.machine_id,
      risk: alert.risk,
      status: 'red',
      reasons: alert.reasons,
      nextId: fallbackWo.work_order_id,
    })
      .then((upgraded) => {
        setWorkOrders((prev) =>
          prev.map((w) =>
            w.work_order_id === fallbackWo.work_order_id
              ? { ...upgraded, status: w.status }
              : w
          )
        );
      })
      .catch(() => {
        // Keep the offline fallback work order silently
      });

    return linkedAlert;
  };

  const handleSimulateRedMachine = () => {
    const candidates = machines
      .filter((m) => m.status !== 'red')
      .sort((a, b) => b.risk - a.risk);
    const target = candidates[0] ?? machines[0];
    if (!target) return;

    const updatedReasons = [
      'Simulated bearing vibration & overheating fault (demo)',
      ...target.reasons.slice(0, 1),
    ];

    const simulatedMachine: Machine = {
      ...target,
      status: 'red',
      risk: 94.8,
      reasons: updatedReasons,
    };

    setMachines((prev) =>
      prev.map((m) => (m.id === target.id ? simulatedMachine : m))
    );

    const newAlert: AlertItem = {
      id: `alert-sim-${target.id}-${Date.now()}`,
      machine_id: target.id,
      risk: 94.8,
      reasons: updatedReasons,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      simulated: true,
    };

    const linkedAlert = autoCreateWorkOrderForAlert(newAlert, simulatedMachine);
    const nextAlerts = [linkedAlert, ...alertsRef.current];
    alertsRef.current = nextAlerts;
    setAlerts(nextAlerts);
  };

  const maxTimelineSteps = useMemo(
    () =>
      Math.max(
        0,
        ...Object.values(timelineData).map((pts) => pts?.length ?? 0)
      ),
    []
  );

  const snapshotTimestamp =
    machines[0]?.snapshot_timestamp ??
    metricsData.split_dates?.snapshot_timestamp ??
    '';

  const applyReplayHour = (step: number) => {
    const redThresholdPct = (metricsData.threshold ?? 0.89) * 100;
    const yellowThresholdPct =
      (metricsData.yellow_threshold ?? (metricsData.threshold ?? 0.89) * 0.4) *
      100;
    const newlyRedAlerts: Array<{ alert: AlertItem; machine: Machine }> = [];

    const updated = machinesRef.current.map((m) => {
      const point = timelineData[m.id]?.[step];
      if (!point) return m;
      const nextStatus: MachineStatus =
        point.risk >= redThresholdPct
          ? 'red'
          : point.risk >= yellowThresholdPct
            ? 'yellow'
            : 'green';

      const nextReasons =
        nextStatus === 'red' && m.status !== 'red'
          ? [
              `Replay threshold crossed at ${point.datetime} (risk ${point.risk.toFixed(1)}%)`,
              ...m.reasons
                .filter((r) => !r.startsWith('Replay threshold'))
                .slice(0, 1),
            ]
          : m.reasons;

      const updatedMachine: Machine = {
        ...m,
        risk: Number(point.risk.toFixed(1)),
        status: nextStatus,
        snapshot_timestamp: point.datetime,
        readings: {
          ...m.readings,
          volt: point.volt,
          rotate: point.rotate,
          pressure: point.pressure,
          vibration: point.vibration,
        },
        reasons: nextReasons,
      };

      if (m.status !== 'red' && nextStatus === 'red') {
        newlyRedAlerts.push({
          alert: {
            id: `alert-replay-${m.id}`,
            machine_id: m.id,
            risk: Number(point.risk.toFixed(1)),
            reasons: nextReasons,
            time: point.datetime.slice(11, 16) || point.datetime,
            simulated: true,
          },
          machine: updatedMachine,
        });
      }
      return updatedMachine;
    });

    machinesRef.current = updated;
    setMachines(updated);

    if (newlyRedAlerts.length > 0) {
      const linkedItems = newlyRedAlerts.map(({ alert, machine }) =>
        autoCreateWorkOrderForAlert(alert, machine)
      );
      const existingIds = new Set(alertsRef.current.map((a) => a.id));
      const dedupedNew = linkedItems.filter((a) => !existingIds.has(a.id));
      const updatedExisting = alertsRef.current.map((existing) => {
        const replacement = linkedItems.find((a) => a.id === existing.id);
        return replacement ?? existing;
      });
      const nextAlerts = [...dedupedNew, ...updatedExisting];
      alertsRef.current = nextAlerts;
      setAlerts(nextAlerts);
    }
  };

  useEffect(() => {
    if (!isReplaying || maxTimelineSteps === 0) return;
    applyReplayHour(replayStep);
    if (replayStep >= maxTimelineSteps - 1) {
      setIsReplaying(false);
      setToastMessage('72-hour replay completed.');
      return;
    }
    const timer = window.setTimeout(() => {
      setReplayStep((s) => s + 1);
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReplaying, replayStep, maxTimelineSteps]);

  const handleToggleReplay = () => {
    if (isReplaying) {
      setIsReplaying(false);
      return;
    }
    setReplayStep(0);
    setIsReplaying(true);
  };

  const handleCreateAlertFromTest = (
    machineId: string,
    evaluation: { risk: number; status: MachineStatus; reasons: string[] },
    virtualMachine?: Machine
  ) => {
    const newAlert: AlertItem = {
      id: `alert-test-${Date.now()}`,
      machine_id: machineId,
      risk: evaluation.risk,
      reasons: evaluation.reasons,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      simulated: true,
    };

    if (evaluation.status === 'red') {
      const linkedAlert = autoCreateWorkOrderForAlert(newAlert, virtualMachine);
      const nextAlerts = [linkedAlert, ...alertsRef.current];
      alertsRef.current = nextAlerts;
      setAlerts(nextAlerts);
      return;
    }

    const nextAlerts = [newAlert, ...alertsRef.current];
    alertsRef.current = nextAlerts;
    setAlerts(nextAlerts);
    setToastMessage(`Logged supervisor alert for ${machineId}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE] text-[#3E2F23]">
      <HeaderBar
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        uiLang={uiLang}
        onToggleLanguage={setUiLang}
        t={t}
      />

      <div className="flex-1 flex min-w-0">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          uiLang={uiLang}
          t={t}
          redCount={redCount}
          openWorkOrdersCount={openWorkOrdersCount}
        />

        <div className="flex-1 flex flex-col min-w-0">
          {toastMessage && (
            <div
              role="status"
              className="no-print mx-5 lg:mx-8 mt-5 rounded-[12px] border border-[#E2D3BC] bg-[#FFFDF8] shadow-[0_1px_3px_rgba(90,60,30,0.06)] px-5 py-3 text-sm font-medium text-[#3E2F23] flex items-center justify-between gap-4"
            >
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="text-xs font-medium text-[#B08968] hover:text-[#755A3D] underline shrink-0"
              >
                Close
              </button>
            </div>
          )}

          <main className="flex-1 px-5 py-6 lg:px-8 lg:py-7 max-w-[1380px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <HealthDashboard
              machines={machines}
              selectedMachineId={detailMachineId}
              onSelectMachine={(m) => setDetailMachineId(m.id)}
              onGoToAlerts={() => setActiveSection('alerts')}
              snapshotTimestamp={snapshotTimestamp}
              isReplaying={isReplaying}
              onToggleReplay={handleToggleReplay}
              uiLang={uiLang}
              t={t}
            />
          )}

          {activeSection === 'chat' && (
            <AiTechnicianChat
              machines={machines}
              manualPages={manualData}
              historyRecords={historyData}
              selectedMachineId={chatMachineId}
              onChangeSelectedMachine={setChatMachineId}
              messages={chatMessages}
              onAddMessages={(msgs) =>
                setChatMessages((prev) => [...prev, ...msgs])
              }
              onReplaceMessage={(id, updated) =>
                setChatMessages((prev) =>
                  prev.map((m) => (m.id === id ? updated : m))
                )
              }
              onCreateWorkOrderFromChat={(machineId, diagnosis) => {
                const found = machines.find((m) => m.id === machineId);
                generateAndSaveWorkOrder({
                  machine: found,
                  machineId,
                  risk: found?.risk ?? 82,
                  status: found?.status ?? 'yellow',
                  reasons: found?.reasons ?? ['Technician chat diagnosis'],
                  diagnosis,
                });
              }}
              creatingWo={creatingWo}
              uiLang={uiLang}
              t={t}
            />
          )}

          {activeSection === 'work-orders' && (
            <WorkOrdersView
              workOrders={workOrders}
              activeWorkOrderId={activeWorkOrderId}
              onSelectWorkOrder={setActiveWorkOrderId}
              onUpdateStatus={(id, status: WorkOrderStatus) =>
                setWorkOrders((prev) =>
                  prev.map((w) =>
                    w.work_order_id === id ? { ...w, status } : w
                  )
                )
              }
              onUpdateTechnician={(id, technician) =>
                setWorkOrders((prev) =>
                  prev.map((w) =>
                    w.work_order_id === id
                      ? { ...w, assigned_technician: technician }
                      : w
                  )
                )
              }
              machines={machines}
              onCreateForMachine={(m) =>
                generateAndSaveWorkOrder({
                  machine: m,
                  machineId: m.id,
                  risk: m.risk,
                  status: m.status,
                  reasons: m.reasons,
                })
              }
              creatingWo={creatingWo}
              onGoToDashboard={() => setActiveSection('dashboard')}
              uiLang={uiLang}
              t={t}
            />
          )}

          {activeSection === 'alerts' && (
            <AlertsView
              alerts={alerts}
              workOrders={workOrders}
              supervisorPhone={supervisorPhone}
              onChangeSupervisorPhone={setSupervisorPhone}
              supervisorEmail={supervisorEmail}
              onChangeSupervisorEmail={setSupervisorEmail}
              onSimulateRed={handleSimulateRedMachine}
              onCreateWorkOrderForAlert={(alert) => {
                const found = machines.find((m) => m.id === alert.machine_id);
                generateAndSaveWorkOrder({
                  machine: found,
                  machineId: alert.machine_id,
                  risk: alert.risk,
                  status: 'red',
                  reasons: alert.reasons,
                });
              }}
              creatingWo={creatingWo}
              uiLang={uiLang}
              t={t}
            />
          )}

          {activeSection === 'accuracy' && (
            <AccuracyView
              azureMetrics={metricsData}
              azureModelCard={modelCardData}
              ai4iMetrics={ai4iMetricsData}
              ai4iModelCard={ai4iModelCardData}
              uiLang={uiLang}
              t={t}
            />
          )}

          {activeSection === 'test-reading' && (
            <TestReadingView
              baseline={baselineData}
              azureModel={azureModelData}
              onCreateWorkOrderFromTest={(machine, evaluation) =>
                generateAndSaveWorkOrder({
                  machine,
                  machineId: machine.id,
                  risk: evaluation.risk,
                  status: evaluation.status,
                  reasons: evaluation.reasons,
                })
              }
              onCreateAlertFromTest={(machine, evaluation) =>
                handleCreateAlertFromTest(machine.id, evaluation, machine)
              }
              creatingWo={creatingWo}
              uiLang={uiLang}
              t={t}
            />
          )}
          </main>

          <footer className="no-print border-t border-[#E8DFD0] bg-[#FAF6EE] px-5 py-3.5 lg:px-8 text-xs text-[#7A6652] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
            <span>FactoryMind AI — {t.tagline}</span>
            <span>{t.footerNote}</span>
          </footer>
        </div>
      </div>

      <MachineDetailPanel
        machine={detailMachine}
        onClose={() => setDetailMachineId(null)}
        fleetMedians={azureModelData.fleet_medians}
        threshold={(metricsData.threshold ?? 0.89) * 100}
        timeline={detailMachine ? timelineData[detailMachine.id] ?? [] : []}
        history={historyData}
        onAskAi={(machineId) => {
          setChatMachineId(machineId);
          setDetailMachineId(null);
          setActiveSection('chat');
        }}
        onCreateWorkOrder={(m) =>
          generateAndSaveWorkOrder({
            machine: m,
            machineId: m.id,
            risk: m.risk,
            status: m.status,
            reasons: m.reasons,
          })
        }
        creatingWo={creatingWo}
        uiLang={uiLang}
        t={t}
      />
    </div>
  );
}
