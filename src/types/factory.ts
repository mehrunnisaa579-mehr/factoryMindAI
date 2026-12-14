export type MachineType = 'L' | 'M' | 'H';
export type MachineStatus = 'red' | 'yellow' | 'green';

export interface AzureSensorReadings {
  volt: number;
  rotate: number;
  pressure: number;
  vibration: number;
}

export interface SensorReadings {
  air_temp: number;
  process_temp: number;
  rpm: number;
  torque: number;
  tool_wear: number;
}

export interface Machine {
  id: string;
  machineID?: number;
  risk: number;
  status: MachineStatus;
  reasons: string[];
  readings: AzureSensorReadings;
  age: number;
  model: string;
  snapshot_timestamp: string;
  actual_failure_next_24h: boolean;
  failed_component: string | null;
  type?: MachineType;
}

export interface TimelinePoint {
  datetime: string;
  risk: number;
  volt: number;
  rotate: number;
  pressure: number;
  vibration: number;
}

export type TimelineMap = Record<string, TimelinePoint[]>;

export interface SplitDates {
  train_start: string;
  train_end: string;
  val_start: string;
  val_end: string;
  test_start: string;
  test_end: string;
  snapshot_timestamp: string;
}

export interface MetricsData {
  threshold: number;
  yellow_threshold?: number;
  precision: number;
  recall: number;
  f1: number;
  pr_auc?: number;
  test_rows: number;
  test_positives?: number;
  train_rows?: number;
  train_positives?: number;
  val_rows?: number;
  val_positives?: number;
  split_dates?: SplitDates;
  model: string;
}

export interface FeatureImportanceItem {
  feature: string;
  importance_pct: number;
}

export interface BaselineComparison {
  name: string;
  cutoff: number;
  precision: number;
  recall: number;
  f1: number;
  pr_auc: number;
  confusion_matrix: {
    tp: number;
    fp: number;
    fn: number;
    tn: number;
  };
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
    pr_auc?: number;
  };
  baseline_comparison?: BaselineComparison;
  split_dates?: SplitDates;
  reproduction_matches_metrics_json: boolean;
}

export interface BaselineData {
  means_healthy: SensorReadings;
  threshold: number;
}

export type ManualKind = 'abb' | 'pump';

export interface ManualPage {
  page: number;
  text: string;
  manual?: ManualKind;
  manualLabel?: string;
}

export interface HistoryRecord {
  machine_id: string;
  date: string;
  error_code: string;
  symptom: string;
  symptom_roman_urdu?: string;
  component_replaced: string | null;
  technician?: string;
  downtime_hours?: number;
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
  manual: ManualKind;
  manualLabel: string;
  citation: string;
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
  provider?: 'gemini' | 'groq' | 'offline';
  errorBanner?: string;
  queryLanguage?: QueryLanguage;
}
