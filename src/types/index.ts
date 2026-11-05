export type CategoryType = 
  | 'javascript' 
  | 'typescript' 
  | 'nextjs' 
  | 'java' 
  | 'devops' 
  | 'carreira' 
  | 'buffer';

export type TaskStatus = 'completed' | 'in_progress' | 'pending';

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudyTask {
  id: string;
  month: number;
  week: number;
  category: CategoryType;
  title: string;
  description: string;
  status: TaskStatus;
  order?: number; // Para ordenação personalizada
  estimatedHours?: number;
  spentHours?: number;
  link?: string;
  notes?: string;
  subtasks?: TaskSubtask[];
  completedAt?: string;
  isCustom?: boolean;
}

export interface StudyDayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  topics: string[];
  notes: string;
  dayType: 'trabalho' | 'folga';
  rating?: number; // 1 to 10
  taskId?: string; // Vínculo com a aula da trilha
  taskTitle?: string;
}

export interface MonthModule {
  month: number;
  title: string;
  subtitle: string;
  weeks: string;
  focus: string;
  milestone: string;
  isBuffer?: boolean;
}

export interface StudySettings {
  totalTargetDays: number; // default: 180
  seedCompletedDays: number; // default: 26 (dias cumpridos antes do app)
  dailyWorkTargetHours: number; // default: 2
  dailyOffTargetHours: number; // default: 4
  currentMonth: number;
  currentWeek: number;
  lastBackupDate: string; // ISO string
  timerStepMinutes?: number[]; // [10, 5, 10, 5]
}

export interface AppState {
  version: number;
  settings: StudySettings;
  tasks: StudyTask[];
  history: StudyDayRecord[];
  months: MonthModule[]; // Agora os meses podem ser editados!
  quickSummary: string; // Resumo rápido / notas gerais do momento
}

export interface ToastItem {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}
