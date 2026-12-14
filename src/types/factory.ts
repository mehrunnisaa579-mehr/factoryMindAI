export type MachineType = 'L' | 'M' | 'H';
export type MachineStatus = 'red' | 'yellow' | 'green';

export interface SensorReadings {
  air_temp: number;
  process_temp: number;
  rpm: number;
  torque: number;
  tool_wear: number;
}

export interface Machine {
  id: string;
  risk: number;
  status: MachineStatus;
  reasons: string[];
  readings: SensorReadings;
  type: MachineType;
}

export interface MetricsData {
  threshold: number;
  precision: number;
  recall: number;
  f1: number;
  test_rows: number;
  model: string;
}

export interface FeatureImportanceItem {
  feature: string;
  importance_pct: number;
}

export interface ModelCardData {
  confusion_matrix: {
    tp: number;
    fp: number;
    fn: number;
    tn: number;
  };
  support: {
    failures: number;
    non_failures: number;
  };
  feature_importance: FeatureImportanceItem[];
  reproduced_metrics: {
    precision: number;
    recall: number;
    f1: number;
  };
  reproduction_matches_metrics_json: boolean;
}

export interface BaselineData {
  means_healthy: SensorReadings;
  threshold: number;
}

export interface ManualPage {
  page: number;
  text: string;
}

export interface HistoryRecord {
  machine_id: string;
  date: string;
  error_code: string;
  symptom: string;
  component_replaced: string;
  technician: string;
  downtime_hours: number;
  fix_notes: string;
}

export type WorkOrderStatus = 'Open' | 'In progress' | 'Done';
export type WorkOrderPriority = 'High' | 'Medium' | 'Low';

export const SAMPLE_TECHNICIANS = [
  'Ahmed Raza',
  'Bilal Khan',
  'Usman Ali',
  'Imran Shah',
] as const;

export type SampleTechnician = (typeof SAMPLE_TECHNICIANS)[number];

export interface WorkOrder {
  work_order_id: string;
  machine_id: string;
  problem: string;
  priority: WorkOrderPriority;
  steps: string[];
  assigned_technician: string;
  estimated_downtime_hours: number;
  date: string;
  status: WorkOrderStatus;
}

export interface AlertItem {
  id: string;
  machine_id: string;
  risk: number;
  reasons: string[];
  time: string;
  work_order_id?: string;
  simulated?: boolean;
}

export interface RetrievedPage {
  page: number;
  text: string;
  score: number;
  matchedKeywords: string[];
  snippet: string;
}

export type QueryLanguage = 'english' | 'roman_urdu' | 'urdu_script';
export type UILanguage = 'en' | 'ur';
export type NavSection =
  | 'dashboard'
  | 'chat'
  | 'work-orders'
  | 'alerts'
  | 'accuracy'
  | 'test-reading';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  machineId?: string;
  timestamp: string;
  retrievedPages?: RetrievedPage[];
  matchedHistory?: HistoryRecord[];
  citedPages?: number[];
  isFallback?: boolean;
  errorBanner?: string;
  queryLanguage?: QueryLanguage;
}
