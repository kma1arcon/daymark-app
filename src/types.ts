export type TaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'completed';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type ProjectColor =
  | 'slate'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'teal';

export type DueDateFilter = 'all' | 'overdue' | 'this_week' | 'next_7_days' | 'no_date';

export type TaskSortBy =
  | 'due_asc'
  | 'due_desc'
  | 'priority_desc'
  | 'progress_desc'
  | 'progress_asc'
  | 'updated_desc'
  | 'title_asc';

export type NavSection = 'overview' | 'projects' | 'tasks' | 'report' | 'settings';

export type ReportTone = 'warm' | 'formal' | 'concise';

export interface Project {
  id: string;
  name: string;
  description: string;
  color: ProjectColor;
  clientOrTeam: string;
  targetDate: string; // YYYY-MM-DD or ''
  archived: boolean;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD or '' (kept synchronized with plannedEndDate)
  plannedStartDate: string; // YYYY-MM-DD or ''
  plannedEndDate: string; // YYYY-MM-DD or ''
  actualStartDate: string; // YYYY-MM-DD or ''
  actualEndDate: string; // YYYY-MM-DD or ''
  progress: number; // 0..100 integer
  notes: string;
  impact: string; // Performance evaluation impact statement
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  completedAt: string | null; // ISO string when completed
}

export interface WorkspaceSettings {
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  senderRole: string;
  defaultTone: ReportTone;
  hasSeeded: boolean;
}

export interface ReportOptions {
  weekStart: string; // YYYY-MM-DD (Monday)
  weekEnd: string; // YYYY-MM-DD (Friday)
  upcomingEnd: string; // YYYY-MM-DD (next Friday or custom)
  projectIds: string[]; // empty means all active projects
  includeCompleted: boolean;
  includeInProgress: boolean;
  includeBlocked: boolean;
  includeUpcoming: boolean;
  includeNotes: boolean;
  includeImpact: boolean;
  includeProgress: boolean;
  includeDueDates: boolean;
  includePriority: boolean;
  groupByProject: boolean;
  tone: ReportTone;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  senderRole: string;
  introNote: string;
  closingNote: string;
}

export interface SavedReport {
  id: string;
  createdAt: string; // ISO string
  weekStart: string;
  weekEnd: string;
  subject: string;
  recipientName: string;
  recipientEmail: string;
  bodyText: string;
  counts: {
    completed: number;
    inProgress: number;
    blocked: number;
    upcoming: number;
  };
}

export interface WorkspaceData {
  version: number;
  exportedAt: string;
  projects: Project[];
  tasks: Task[];
  reports: SavedReport[];
  settings: WorkspaceSettings;
}

export interface TaskFilters {
  query: string;
  projectId: string; // 'all' or project id
  status: TaskStatus | 'all';
  priority: TaskPriority | 'all';
  dueFilter: DueDateFilter;
  includeArchived: boolean;
  sortBy: TaskSortBy;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  blocked: 'Blocked',
  completed: 'Completed',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const PROJECT_COLOR_STYLES: Record<
  ProjectColor,
  { dot: string; bar: string; text: string; hex: string }
> = {
  blue: {
    dot: 'bg-blue-600',
    bar: 'bg-blue-600 dark:bg-blue-500',
    text: 'text-blue-700 dark:text-blue-400',
    hex: '#2563EB',
  },
  emerald: {
    dot: 'bg-emerald-600',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-400',
    hex: '#059669',
  },
  amber: {
    dot: 'bg-amber-600',
    bar: 'bg-amber-600 dark:bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
    hex: '#D97706',
  },
  rose: {
    dot: 'bg-rose-600',
    bar: 'bg-rose-600 dark:bg-rose-500',
    text: 'text-rose-700 dark:text-rose-400',
    hex: '#E11D48',
  },
  indigo: {
    dot: 'bg-indigo-600',
    bar: 'bg-indigo-600 dark:bg-indigo-500',
    text: 'text-indigo-700 dark:text-indigo-400',
    hex: '#4F46E5',
  },
  teal: {
    dot: 'bg-teal-600',
    bar: 'bg-teal-600 dark:bg-teal-500',
    text: 'text-teal-700 dark:text-teal-400',
    hex: '#0D9488',
  },
  slate: {
    dot: 'bg-slate-600',
    bar: 'bg-slate-600 dark:bg-slate-400',
    text: 'text-slate-700 dark:text-slate-300',
    hex: '#475569',
  },
};

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  recipientName: 'Ms. Thess',
  recipientEmail: '',
  senderName: 'Team Member',
  senderRole: 'Analyst',
  defaultTone: 'warm',
  hasSeeded: true,
};

export const DEFAULT_FILTERS: TaskFilters = {
  query: '',
  projectId: 'all',
  status: 'all',
  priority: 'all',
  dueFilter: 'all',
  includeArchived: false,
  sortBy: 'due_asc',
};
