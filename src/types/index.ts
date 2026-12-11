export type CategoryType = 
  | 'javascript' 
  | 'typescript' 
  | 'nextjs' 
  | 'java' 
  | 'devops' 
  | 'carreira' 
  | 'buffer'
  | 'geral';

export type TaskStatus = 'completed' | 'in_progress' | 'pending';

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudyTask {
  id: string;
  month: number; // ou moduleId
  week: number;
  category: CategoryType;
  title: string;
  description: string;
  status: TaskStatus;
  order?: number;
  estimatedHours?: number;
  spentHours?: number;
  link?: string;
  notes?: string;
  subtasks?: TaskSubtask[];
  completedAt?: string;
  isCustom?: boolean;
  userEdited?: boolean;
  updatedAt?: string;
  templateKey?: string;
  priority?: 'alta' | 'media' | 'baixa';
}

export interface StudyDayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  topics: string[];
  notes: string;
  dayType: 'trabalho' | 'folga';
  rating?: number; // 1 to 10
  taskId?: string;
  taskTitle?: string;
  source?: 'pomodoro' | 'manual';
}

export interface MonthModule {
  month: number;
  title: string;
  subtitle: string;
  weeks: string;
  focus: string;
  milestone: string;
  isBuffer?: boolean;
  userEdited?: boolean;
  updatedAt?: string;
}

export interface PomodoroConfig {
  focusMinutes: number; // padrão: 30
  shortBreakMinutes: number; // padrão: 5
  longBreakMinutes: number; // padrão: 15
  cyclesBeforeLongBreak: number; // padrão: 4
}

export interface LeaderboardUser {
  id: string;
  name: string;
  avatarUrl?: string;
  hoursThisWeek: number;
  hoursTotal: number;
  streakDays: number;
  currentGoal: string;
  isCurrentUser?: boolean;
}

export interface StudySettings {
  totalTargetDays: number; // default: 180
  baseDays: number; // default: 0 (ou 26 na conta do David)
  seedCompletedDays?: number; // mantido para compatibilidade
  dailyWorkTargetHours: number; // default: 2
  dailyOffTargetHours: number; // default: 4
  currentMonth: number;
  currentWeek: number;
  lastBackupDate: string; // ISO string
  pomodoroConfig: PomodoroConfig;
  deletedTemplateKeys?: string[];
}

export interface AppState {
  version: number;
  settings: StudySettings;
  tasks: StudyTask[];
  history: StudyDayRecord[];
  months: MonthModule[];
  planItems?: PlanItem[];
  leaderboard: LeaderboardUser[];
  quickSummary: string;
  deletedTemplateKeys?: string[];
}

export interface AuthUser {
  isDemo?: boolean;
  id: string;
  name: string;
  displayName: string;
  email: string;
  role: string; // "USER" | "ADMIN"
  status: string; // "ACTIVE" | "SUSPENDED"
  baseDays: number;
  timezone: string;
  showInRanking: boolean;
  targetDays: number;
  acceptedTermsAt?: string | null;
  termsVersion?: string | null;
  migratedAt?: string | null;
  createdAt?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

export type PlanItemPriority = 'alta' | 'media' | 'baixa';
export type PlanItemStatus = 'pendente' | 'em_andamento' | 'concluido' | 'pulado';

export interface PlanItem {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  taskId?: string | null;
  taskTitle?: string | null;
  title: string;
  priority: PlanItemPriority;
  plannedMinutes: number;
  doneMinutes: number;
  status: PlanItemStatus;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

