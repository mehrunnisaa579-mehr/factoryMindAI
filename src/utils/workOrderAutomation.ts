import type { AlertItem, Machine, WorkOrder } from '../types/factory';
import { buildFallbackWorkOrder } from './fallbackResponses';

export function getNextWorkOrderId(workOrders: WorkOrder[]): string {
  const maxNum = workOrders.reduce((max, wo) => {
    const match = wo.work_order_id.match(/WO-(\d+)/i);
    const val = match ? Number(match[1]) : 0;
    return Math.max(max, val);
  }, 0);
  return `WO-${String(maxNum + 1).padStart(4, '0')}`;
}

export function canAutoCreateWorkOrderForAlert(
  alert: AlertItem,
  processedAlertIds: ReadonlySet<string>,
  existingAlerts: readonly AlertItem[]
): boolean {
  if (alert.work_order_id) {
    return false;
  }
  if (processedAlertIds.has(alert.id)) {
    return false;
  }
  const existing = existingAlerts.find((a) => a.id === alert.id);
  if (existing?.work_order_id) {
    return false;
  }
  return true;
}

export function createAutoFallbackWorkOrder(params: {
  alert: AlertItem;
  machine?: Machine;
  existingWorkOrders: WorkOrder[];
  existingAlerts: AlertItem[];
  processedAlertIds: Set<string>;
}): { workOrder: WorkOrder; linkedAlert: AlertItem } | null {
  const { alert, machine, existingWorkOrders, existingAlerts, processedAlertIds } =
    params;

  if (!canAutoCreateWorkOrderForAlert(alert, processedAlertIds, existingAlerts)) {
    return null;
  }

  processedAlertIds.add(alert.id);
  const nextId = getNextWorkOrderId(existingWorkOrders);
  const workOrder = buildFallbackWorkOrder({
    machine,
    machineId: alert.machine_id,
    diagnosis: alert.reasons.join('; '),
    nextId,
  });

  const linkedAlert: AlertItem = {
    ...alert,
    work_order_id: workOrder.work_order_id,
  };

  return { workOrder, linkedAlert };
}

