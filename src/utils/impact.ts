import type { Project, Task, TaskPriority, TaskStatus } from '../types';
import { PRIORITY_LABELS } from '../types';
import { formatShortDate, getScheduleVariance, isOverdue } from './dates';

export interface ImpactDraftInput {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  dueDate: string;
  plannedEndDate?: string;
  actualEndDate?: string;
  notes: string;
}

const PRIORITY_VALUE_PHRASE: Record<TaskPriority, string> = {
  urgent: 'urgent business priority',
  high: 'high-priority initiative',
  medium: 'core operational workstream',
  low: 'supporting operational improvement',
};

function cleanSentenceFragment(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.!?;,\s]+$/g, '');
}

function lowerFirstIfProse(text: string): string {
  if (!text) return text;
  // Preserve acronyms (e.g., SLA, Q1, PDF, KPI, NDA) and capitalized proper names followed by lowercase
  if (/^[A-Z]{2,}/.test(text)) return text;
  if (/^[A-Z][a-z]+/.test(text)) {
    return text.charAt(0).toLowerCase() + text.slice(1);
  }
  return text;
}

/**
 * Generates a concise, performance-evaluation-ready impact statement
 * from a task's structured attributes and notes (100% offline, deterministic).
 */
export function generateTaskImpact(
  task: ImpactDraftInput,
  project?: Pick<Project, 'name' | 'clientOrTeam'> | null,
  todayStr?: string
): string {
  const title = cleanSentenceFragment(task.title) || 'this deliverable';
  const notes = cleanSentenceFragment(task.notes);
  const projectLabel = project?.name?.trim() || 'assigned project work';
  const teamLabel = project?.clientOrTeam?.trim()
    ? ` (${project.clientOrTeam.trim()})`
    : '';
  const scope = `${projectLabel}${teamLabel}`;
  const valuePhrase = PRIORITY_VALUE_PHRASE[task.priority];
  const progress = task.status === 'completed' ? 100 : Math.max(0, Math.min(100, Math.round(task.progress)));

  if (task.status === 'completed') {
    const plannedEnd = task.plannedEndDate || task.dueDate;
    const actualEnd = task.actualEndDate || '';
    const variance = getScheduleVariance(plannedEnd, actualEnd);
    let timeliness = 'within the reporting cycle';
    if (actualEnd && variance) {
      if (variance.tone === 'early') {
        timeliness = `on ${formatShortDate(actualEnd)} (${variance.label} vs. ${formatShortDate(plannedEnd)} target)`;
      } else if (variance.tone === 'ontime') {
        timeliness = `on schedule (${formatShortDate(actualEnd)})`;
      } else {
        timeliness = `on ${formatShortDate(actualEnd)} (${variance.label} vs. ${formatShortDate(plannedEnd)} target)`;
      }
    } else if (actualEnd) {
      timeliness = `on ${formatShortDate(actualEnd)}`;
    } else if (plannedEnd) {
      timeliness = `by ${formatShortDate(plannedEnd)}`;
    }
    if (notes) {
      return `Completed "${title}" ${timeliness} for ${scope}, supporting a ${valuePhrase}. Outcome: ${notes}.`;
    }
    return `Completed "${title}" ${timeliness} for ${scope}, advancing reliable execution and stakeholder readiness on a ${valuePhrase}.`;
  }

  if (task.status === 'blocked') {
    const overdueTag =
      todayStr && isOverdue(task.dueDate, task.status, todayStr) ? ' (past target date)' : '';
    if (notes) {
      return `Proactively surfaced and tracked a blocker on "${title}" for ${scope} (${progress}% complete${overdueTag}, ${PRIORITY_LABELS[task.priority].toLowerCase()} priority): ${lowerFirstIfProse(notes)} — protecting delivery visibility and escalation speed.`;
    }
    return `Flagged an active dependency blocking "${title}" for ${scope} (${progress}% complete${overdueTag}) so leadership can unblock this ${valuePhrase} early.`;
  }

  if (task.status === 'in_progress') {
    const targetPhrase = task.dueDate ? ` targeting ${formatShortDate(task.dueDate)}` : '';
    if (notes) {
      return `Advanced "${title}" to ${progress}% completion for ${scope}${targetPhrase} (${valuePhrase}). Progress highlight: ${notes}.`;
    }
    return `Advanced "${title}" to ${progress}% completion for ${scope}${targetPhrase}, maintaining steady momentum on a ${valuePhrase}.`;
  }

  // Not started / upcoming
  const schedulePhrase = task.dueDate
    ? `scheduled for ${formatShortDate(task.dueDate)}`
    : 'queued for the upcoming cycle';
  if (notes) {
    return `Scoped and prepared upcoming work for "${title}" under ${scope} (${schedulePhrase}, ${PRIORITY_LABELS[task.priority].toLowerCase()} priority): ${lowerFirstIfProse(notes)}.`;
  }
  return `Planned upcoming deliverable "${title}" for ${scope} (${schedulePhrase}), supporting proactive execution on a ${valuePhrase}.`;
}

/**
 * Generates a structured plain-text Performance Evaluation Impact Summary
 * ready to paste into annual, mid-year, or quarterly self-assessments.
 */
export function buildPerformanceEvalSummary(
  projects: Project[],
  tasks: Task[],
  options: {
    senderName: string;
    senderRole: string;
    periodLabel?: string;
    includeActiveProjectsOnly?: boolean;
  }
): string {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const allowedIds = new Set(
    (options.includeActiveProjectsOnly ? projects.filter((p) => !p.archived) : projects).map(
      (p) => p.id
    )
  );
  const scoped = tasks.filter((t) => allowedIds.has(t.projectId));

  const completed = scoped.filter((t) => t.status === 'completed');
  const inProgress = scoped.filter((t) => t.status === 'in_progress');
  const blocked = scoped.filter((t) => t.status === 'blocked');

  const lines: string[] = [];
  const headerName = options.senderName.trim() || 'Team Member';
  const headerRole = options.senderRole.trim() || 'Analyst';
  lines.push(`PERFORMANCE EVALUATION — IMPACT SUMMARY`);
  lines.push(`Prepared by: ${headerName} (${headerRole})`);
  if (options.periodLabel) lines.push(`Period: ${options.periodLabel}`);
  lines.push(
    `Summary: ${completed.length} completed · ${inProgress.length} in progress · ${blocked.length} escalated/blocked`
  );
  lines.push('');

  const appendGroup = (heading: string, group: Task[]) => {
    lines.push(heading.toUpperCase());
    if (group.length === 0) {
      lines.push('- No items in this category.');
      lines.push('');
      return;
    }
    for (const t of group) {
      const proj = projectMap.get(t.projectId);
      const impactText = t.impact.trim() || generateTaskImpact(t, proj);
      lines.push(`- ${t.title} [${proj?.name ?? 'General'} · ${PRIORITY_LABELS[t.priority]}]`);
      lines.push(`  Impact: ${impactText}`);
    }
    lines.push('');
  };

  appendGroup('Key Delivered Outcomes (Completed)', completed);
  appendGroup('Ongoing Contributions (In Progress)', inProgress);
  if (blocked.length > 0) {
    appendGroup('Risks Surfaced & Escalated (Blocked)', blocked);
  }

  return lines.join('\n').trimEnd();
}
