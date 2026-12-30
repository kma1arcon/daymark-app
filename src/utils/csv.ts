import type { Project, SavedReport, Task, WorkspaceData, WorkspaceSettings } from '../types';
import { DEFAULT_SETTINGS, PRIORITY_LABELS, STATUS_LABELS } from '../types';
import { isoToLocalDateString } from './dates';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function tasksToCsv(projects: Project[], tasks: Task[]): string {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const headers = [
    'Project',
    'Task',
    'Status',
    'Priority',
    'Progress (%)',
    'Planned Start Date',
    'Planned End Date',
    'Actual Start Date',
    'Actual End Date',
    'Notes',
    'Impact (Performance Eval)',
    'Completed At',
    'Updated At',
  ];

  const rows = tasks.map((task) => {
    const projectName = projectMap.get(task.projectId)?.name ?? 'Unassigned';
    return [
      projectName,
      task.title,
      STATUS_LABELS[task.status],
      PRIORITY_LABELS[task.priority],
      task.status === 'completed' ? 100 : task.progress,
      task.plannedStartDate || '',
      task.plannedEndDate || task.dueDate || '',
      task.actualStartDate || '',
      task.actualEndDate || '',
      task.notes || '',
      task.impact || '',
      task.completedAt || '',
      task.updatedAt || '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\r\n');
}

const VALID_STATUSES = new Set(['not_started', 'in_progress', 'blocked', 'completed']);
const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
const VALID_COLORS = new Set(['slate', 'blue', 'emerald', 'amber', 'rose', 'indigo', 'teal']);

export function parseWorkspaceBackup(rawJson: string): {
  ok: true;
  data: WorkspaceData;
} | {
  ok: false;
  error: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'The selected file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup file format is invalid.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.projects) || !Array.isArray(obj.tasks)) {
    return { ok: false, error: 'Backup file must contain "projects" and "tasks" arrays.' };
  }

  const nowIso = new Date().toISOString();

  const projects: Project[] = [];
  for (const raw of obj.projects) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw as Record<string, unknown>;
    if (typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name.trim()) continue;
    projects.push({
      id: p.id,
      name: p.name.trim(),
      description: typeof p.description === 'string' ? p.description : '',
      color: (typeof p.color === 'string' && VALID_COLORS.has(p.color)
        ? p.color
        : 'blue') as Project['color'],
      clientOrTeam: typeof p.clientOrTeam === 'string' ? p.clientOrTeam : '',
      targetDate: typeof p.targetDate === 'string' ? p.targetDate : '',
      archived: Boolean(p.archived),
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : nowIso,
      updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : nowIso,
    });
  }

  const validProjectIds = new Set(projects.map((p) => p.id));
  const tasks: Task[] = [];
  for (const raw of obj.tasks) {
    if (!raw || typeof raw !== 'object') continue;
    const t = raw as Record<string, unknown>;
    if (
      typeof t.id !== 'string' ||
      typeof t.title !== 'string' ||
      !t.title.trim() ||
      typeof t.projectId !== 'string' ||
      !validProjectIds.has(t.projectId)
    ) {
      continue;
    }
    const status = (typeof t.status === 'string' && VALID_STATUSES.has(t.status)
      ? t.status
      : 'not_started') as Task['status'];
    const priority = (typeof t.priority === 'string' && VALID_PRIORITIES.has(t.priority)
      ? t.priority
      : 'medium') as Task['priority'];
    const rawProgress = typeof t.progress === 'number' ? t.progress : 0;
    const rawDue = typeof t.dueDate === 'string' ? t.dueDate : '';
    const plannedEndDate =
      typeof t.plannedEndDate === 'string' && t.plannedEndDate ? t.plannedEndDate : rawDue;
    const plannedStartDate = typeof t.plannedStartDate === 'string' ? t.plannedStartDate : '';
    const actualStartDate = typeof t.actualStartDate === 'string' ? t.actualStartDate : '';
    const completedAt =
      typeof t.completedAt === 'string'
        ? t.completedAt
        : status === 'completed'
        ? nowIso
        : null;
    const actualEndDate =
      typeof t.actualEndDate === 'string' && t.actualEndDate
        ? t.actualEndDate
        : status === 'completed' && completedAt
        ? isoToLocalDateString(completedAt)
        : '';
    tasks.push({
      id: t.id,
      projectId: t.projectId,
      title: t.title.trim(),
      status,
      priority,
      dueDate: plannedEndDate,
      plannedStartDate,
      plannedEndDate,
      actualStartDate,
      actualEndDate,
      progress: status === 'completed' ? 100 : Math.max(0, Math.min(100, Math.round(rawProgress))),
      notes: typeof t.notes === 'string' ? t.notes : '',
      impact: typeof t.impact === 'string' ? t.impact : '',
      createdAt: typeof t.createdAt === 'string' ? t.createdAt : nowIso,
      updatedAt: typeof t.updatedAt === 'string' ? t.updatedAt : nowIso,
      completedAt,
    });
  }

  const reports: SavedReport[] = Array.isArray(obj.reports)
    ? obj.reports
        .filter((r): r is SavedReport => Boolean(r && typeof r === 'object' && typeof (r as SavedReport).id === 'string'))
        .map((r) => ({
          id: r.id,
          createdAt: typeof r.createdAt === 'string' ? r.createdAt : nowIso,
          weekStart: typeof r.weekStart === 'string' ? r.weekStart : '',
          weekEnd: typeof r.weekEnd === 'string' ? r.weekEnd : '',
          subject: typeof r.subject === 'string' ? r.subject : 'Weekly Status Report',
          recipientName: typeof r.recipientName === 'string' ? r.recipientName : 'Ms. Thess',
          recipientEmail: typeof r.recipientEmail === 'string' ? r.recipientEmail : '',
          bodyText: typeof r.bodyText === 'string' ? r.bodyText : '',
          counts: r.counts ?? { completed: 0, inProgress: 0, blocked: 0, upcoming: 0 },
        }))
    : [];

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Partial<WorkspaceSettings>;

  const settings: WorkspaceSettings = {
    recipientName:
      typeof rawSettings.recipientName === 'string' && rawSettings.recipientName.trim()
        ? rawSettings.recipientName.trim()
        : DEFAULT_SETTINGS.recipientName,
    recipientEmail: typeof rawSettings.recipientEmail === 'string' ? rawSettings.recipientEmail : '',
    senderName:
      typeof rawSettings.senderName === 'string' && rawSettings.senderName.trim()
        ? rawSettings.senderName.trim()
        : DEFAULT_SETTINGS.senderName,
    senderRole: typeof rawSettings.senderRole === 'string' ? rawSettings.senderRole : '',
    defaultTone:
      rawSettings.defaultTone === 'formal' || rawSettings.defaultTone === 'concise'
        ? rawSettings.defaultTone
        : 'warm',
    hasSeeded: true,
  };

  return {
    ok: true,
    data: {
      version: 1,
      exportedAt: nowIso,
      projects,
      tasks,
      reports,
      settings,
    },
  };
}
