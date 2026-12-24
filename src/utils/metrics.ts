import type { Project, Task, TaskFilters, TaskPriority, TaskStatus } from '../types';
import { addDays, getWorkweekBounds, isOverdue } from './dates';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

export interface DashboardMetrics {
  activeProjects: number;
  archivedProjects: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  notStartedTasks: number;
  overdueTasks: number;
  dueThisWeekTasks: number;
  completionRate: number;
  averageProgress: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
}

export interface ProjectSummary {
  project: Project;
  total: number;
  completed: number;
  inProgress: number;
  blocked: number;
  notStarted: number;
  overdue: number;
  completionRate: number;
  averageProgress: number;
}

export function normalizeProgressForStatus(status: TaskStatus, progress: number): number {
  const clamped = Math.max(0, Math.min(100, Math.round(Number.isFinite(progress) ? progress : 0)));
  if (status === 'completed') return 100;
  if (status === 'not_started' && clamped === 100) return 0;
  return clamped;
}

export function computeDashboardMetrics(
  projects: Project[],
  tasks: Task[],
  todayStr: string
): DashboardMetrics {
  const archivedProjectIds = new Set(projects.filter((p) => p.archived).map((p) => p.id));
  const activeTasks = tasks.filter((t) => !archivedProjectIds.has(t.projectId));

  const byStatus: Record<TaskStatus, number> = {
    not_started: 0,
    in_progress: 0,
    blocked: 0,
    completed: 0,
  };

  const byPriority: Record<TaskPriority, number> = {
    low: 0,
    medium: 0,
    high: 0,
    urgent: 0,
  };

  const { weekStart, weekEnd } = getWorkweekBounds(todayStr);

  let overdueTasks = 0;
  let dueThisWeekTasks = 0;
  let progressSum = 0;

  for (const task of activeTasks) {
    byStatus[task.status] += 1;
    byPriority[task.priority] += 1;
    progressSum += task.status === 'completed' ? 100 : task.progress;
    if (isOverdue(task.dueDate, task.status, todayStr)) {
      overdueTasks += 1;
    }
    if (
      task.status !== 'completed' &&
      task.dueDate &&
      task.dueDate >= weekStart &&
      task.dueDate <= weekEnd
    ) {
      dueThisWeekTasks += 1;
    }
  }

  const totalTasks = activeTasks.length;
  const completedTasks = byStatus.completed;

  return {
    activeProjects: projects.filter((p) => !p.archived).length,
    archivedProjects: projects.filter((p) => p.archived).length,
    totalTasks,
    completedTasks,
    inProgressTasks: byStatus.in_progress,
    blockedTasks: byStatus.blocked,
    notStartedTasks: byStatus.not_started,
    overdueTasks,
    dueThisWeekTasks,
    completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    averageProgress: totalTasks > 0 ? Math.round(progressSum / totalTasks) : 0,
    byStatus,
    byPriority,
  };
}

export function computeProjectSummaries(
  projects: Project[],
  tasks: Task[],
  todayStr: string
): ProjectSummary[] {
  const tasksByProject = new Map<string, Task[]>();
  for (const task of tasks) {
    const list = tasksByProject.get(task.projectId) ?? [];
    list.push(task);
    tasksByProject.set(task.projectId, list);
  }

  return projects.map((project) => {
    const list = tasksByProject.get(project.id) ?? [];
    let completed = 0;
    let inProgress = 0;
    let blocked = 0;
    let notStarted = 0;
    let overdue = 0;
    let progressSum = 0;

    for (const t of list) {
      if (t.status === 'completed') completed += 1;
      else if (t.status === 'in_progress') inProgress += 1;
      else if (t.status === 'blocked') blocked += 1;
      else notStarted += 1;

      if (isOverdue(t.dueDate, t.status, todayStr)) overdue += 1;
      progressSum += t.status === 'completed' ? 100 : t.progress;
    }

    const total = list.length;
    return {
      project,
      total,
      completed,
      inProgress,
      blocked,
      notStarted,
      overdue,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      averageProgress: total > 0 ? Math.round(progressSum / total) : 0,
    };
  });
}

export function filterAndSortTasks(
  tasks: Task[],
  projects: Project[],
  filters: TaskFilters,
  todayStr: string
): Task[] {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const query = filters.query.trim().toLowerCase();
  const { weekStart, weekEnd } = getWorkweekBounds(todayStr);
  const next7End = addDays(todayStr, 7);

  const filtered = tasks.filter((task) => {
    const project = projectMap.get(task.projectId);
    if (!filters.includeArchived && project?.archived) return false;
    if (filters.projectId !== 'all' && task.projectId !== filters.projectId) return false;
    if (filters.status !== 'all' && task.status !== filters.status) return false;
    if (filters.priority !== 'all' && task.priority !== filters.priority) return false;

    if (filters.dueFilter === 'overdue') {
      if (!isOverdue(task.dueDate, task.status, todayStr)) return false;
    } else if (filters.dueFilter === 'this_week') {
      if (!task.dueDate || task.dueDate < weekStart || task.dueDate > weekEnd) return false;
    } else if (filters.dueFilter === 'next_7_days') {
      if (!task.dueDate || task.dueDate < todayStr || task.dueDate > next7End || task.status === 'completed') {
        return false;
      }
    } else if (filters.dueFilter === 'no_date') {
      if (task.dueDate) return false;
    }

    if (query) {
      const haystack = `${task.title} ${task.notes} ${project?.name ?? ''} ${project?.clientOrTeam ?? ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'due_asc': {
        const aDate = a.dueDate || '9999-12-31';
        const bDate = b.dueDate || '9999-12-31';
        if (aDate !== bDate) return aDate.localeCompare(bDate);
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      }
      case 'due_desc': {
        const aDate = a.dueDate || '0000-01-01';
        const bDate = b.dueDate || '0000-01-01';
        if (aDate !== bDate) return bDate.localeCompare(aDate);
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      }
      case 'priority_desc': {
        const diff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        if (diff !== 0) return diff;
        return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
      }
      case 'progress_desc':
        return b.progress - a.progress;
      case 'progress_asc':
        return a.progress - b.progress;
      case 'updated_desc':
        return b.updatedAt.localeCompare(a.updatedAt);
      case 'title_asc':
        return a.title.localeCompare(b.title);
      default:
        return 0;
    }
  });
}
