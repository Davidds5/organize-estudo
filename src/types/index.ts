export type CategoryType = 
  | 'javascript' 
  | 'typescript' 
  | 'nextjs' 
  | 'java' 
  | 'devops' 
  | 'carreira' 
  | 'buffer';

export type TaskStatus = 'completed' | 'in_progress' | 'pending';

export interface StudyTask {
  id: string;
  month: number;
  week: number;
  category: CategoryType;
  title: string;
  description: string;
  status: TaskStatus;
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
}

export interface AppState {
  version: number;
  settings: StudySettings;
  tasks: StudyTask[];
  history: StudyDayRecord[];
  quickSummary: string; // Resumo rápido / notas gerais do momento
}

export interface TimerStep {
  label: string;
  durationMinutes: number;
  iconName: string;
  tip: string;
}

