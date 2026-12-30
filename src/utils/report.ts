import type { Project, ReportOptions, Task } from '../types';
import { PRIORITY_LABELS } from '../types';
import {
  addDays,
  formatCompactDateRange,
  formatDateRange,
  formatFullDate,
  formatShortDate,
  getScheduleVariance,
  isoToLocalDateString,
} from './dates';

export interface CompiledReport {
  subject: string;
  periodLabel: string;
  recipientLine: string;
  completed: Task[];
  inProgress: Task[];
  blocked: Task[];
  upcoming: Task[];
  plainText: string;
  html: string;
  counts: {
    completed: number;
    inProgress: number;
    blocked: number;
    upcoming: number;
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function taskSortForReport(a: Task, b: Task): number {
  const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
  const pDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
  if (pDiff !== 0) return pDiff;
  return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
}

/**
 * Classifies tasks into Completed, In Progress, Blocked, and Upcoming sections
 * for the selected Monday–Friday reporting period.
 */
export function selectReportTasks(
  projects: Project[],
  tasks: Task[],
  options: ReportOptions
): {
  completed: Task[];
  inProgress: Task[];
  blocked: Task[];
  upcoming: Task[];
  includedProjects: Project[];
} {
  const activeProjects = projects.filter((p) => !p.archived);
  const allowedIds =
    options.projectIds.length > 0
      ? new Set(options.projectIds)
      : new Set(activeProjects.map((p) => p.id));

  const includedProjects = projects.filter((p) => allowedIds.has(p.id));
  const scopedTasks = tasks.filter((t) => allowedIds.has(t.projectId));

  const completed: Task[] = [];
  const inProgress: Task[] = [];
  const blocked: Task[] = [];
  const upcoming: Task[] = [];

  const upcomingStart = addDays(options.weekEnd, 1);
  // Lookback weekend so Sunday completions still surface in the report week if selected
  const windowStart = options.weekStart;
  const windowEnd = addDays(options.weekEnd, 2);

  for (const task of scopedTasks) {
    if (task.status === 'completed') {
      const doneDate =
        isoToLocalDateString(task.completedAt) || isoToLocalDateString(task.updatedAt);
      if (doneDate && doneDate >= windowStart && doneDate <= windowEnd) {
        completed.push(task);
      }
      continue;
    }

    if (task.status === 'blocked') {
      blocked.push(task);
      continue;
    }

    if (task.status === 'in_progress') {
      inProgress.push(task);
      continue;
    }

    if (task.status === 'not_started') {
      if (!task.dueDate || (task.dueDate >= upcomingStart && task.dueDate <= options.upcomingEnd) || task.dueDate <= options.weekEnd) {
        upcoming.push(task);
      }
    }
  }

  completed.sort(taskSortForReport);
  inProgress.sort(taskSortForReport);
  blocked.sort(taskSortForReport);
  upcoming.sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));

  return { completed, inProgress, blocked, upcoming, includedProjects };
}

function formatTaskMetaText(task: Task, projectName: string, options: ReportOptions, includeProjectPrefix: boolean): string {
  const parts: string[] = [];
  if (includeProjectPrefix) parts.push(projectName);
  if (options.includePriority) parts.push(`${PRIORITY_LABELS[task.priority]} priority`);
  if (options.includeProgress && task.status !== 'completed') parts.push(`${task.progress}% complete`);
  if (options.includeDueDates) {
    const plannedEnd = task.plannedEndDate || task.dueDate;
    const plannedRange = formatCompactDateRange(task.plannedStartDate, plannedEnd);
    const actualRange = formatCompactDateRange(task.actualStartDate, task.actualEndDate);
    if (task.status === 'completed' && task.actualEndDate) {
      const variance = getScheduleVariance(plannedEnd, task.actualEndDate);
      if (plannedEnd && variance) {
        parts.push(`Actual ${formatShortDate(task.actualEndDate)} vs. Planned ${formatShortDate(plannedEnd)} — ${variance.label}`);
      } else {
        parts.push(`Actual ${actualRange || formatShortDate(task.actualEndDate)}`);
      }
    } else if (plannedRange) {
      parts.push(task.plannedStartDate ? `Planned ${plannedRange}` : `Due ${plannedRange}`);
      if (task.actualStartDate) {
        parts.push(`Started ${formatShortDate(task.actualStartDate)}`);
      }
    } else if (task.actualStartDate) {
      parts.push(`Started ${formatShortDate(task.actualStartDate)}`);
    }
  }
  return parts.length > 0 ? ` (${parts.join(' · ')})` : '';
}

function getGreeting(options: ReportOptions): string {
  const name = options.recipientName.trim() || 'Ms. Thess';
  if (options.tone === 'formal') return `Dear ${name},`;
  if (options.tone === 'concise') return `Hi ${name},`;
  return `Hi ${name},`;
}

function getDefaultIntro(options: ReportOptions, periodLabel: string): string {
  if (options.introNote.trim()) return options.introNote.trim();
  if (options.tone === 'formal') {
    return `Please find below my weekly project status report covering the period of ${periodLabel}.`;
  }
  if (options.tone === 'concise') {
    return `Here is a quick summary of project progress for ${periodLabel}:`;
  }
  return `Here is my weekly update covering ${periodLabel}, including completed deliverables, active work, current blockers, and upcoming priorities.`;
}

function getDefaultClosing(options: ReportOptions): string {
  if (options.closingNote.trim()) return options.closingNote.trim();
  if (options.tone === 'formal') {
    return 'Please let me know if you require additional detail or would like to review any of the items above.';
  }
  if (options.tone === 'concise') {
    return 'Let me know if you need any details or want to adjust priorities.';
  }
  return 'Happy to walk through any of these items or adjust priorities for next week. Thank you!';
}

function getSignOff(options: ReportOptions): string {
  const salutation =
    options.tone === 'formal' ? 'Respectfully,' : options.tone === 'concise' ? 'Thanks,' : 'Best regards,';
  const sender = options.senderName.trim() || 'Team Member';
  const role = options.senderRole.trim();
  return role ? `${salutation}\n${sender}\n${role}` : `${salutation}\n${sender}`;
}

export function compileWeeklyReport(
  projects: Project[],
  tasks: Task[],
  options: ReportOptions
): CompiledReport {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const { completed, inProgress, blocked, upcoming, includedProjects } = selectReportTasks(
    projects,
    tasks,
    options
  );

  const periodLabel = formatDateRange(options.weekStart, options.weekEnd);
  const scopeLabel =
    options.projectIds.length === 1 && includedProjects[0]
      ? `${includedProjects[0].name} — `
      : '';
  const subject = `Weekly Status Report: ${scopeLabel}${periodLabel}`;

  const sections: Array<{
    key: 'completed' | 'in_progress' | 'blocked' | 'upcoming';
    title: string;
    emptyText: string;
    items: Task[];
  }> = [];

  if (options.includeCompleted) {
    sections.push({
      key: 'completed',
      title: 'Completed This Week',
      emptyText: 'No tasks marked completed during this reporting window.',
      items: completed,
    });
  }
  if (options.includeInProgress) {
    sections.push({
      key: 'in_progress',
      title: 'In Progress',
      emptyText: 'No tasks currently in progress.',
      items: inProgress,
    });
  }
  if (options.includeBlocked) {
    sections.push({
      key: 'blocked',
      title: 'Blocked / Needs Attention',
      emptyText: 'No blockers reported.',
      items: blocked,
    });
  }
  if (options.includeUpcoming) {
    sections.push({
      key: 'upcoming',
      title: `Upcoming Priorities (Through ${formatShortDate(options.upcomingEnd)})`,
      emptyText: 'No upcoming tasks scheduled for the next window.',
      items: upcoming,
    });
  }

  // Plain-text email assembly
  const lines: string[] = [];
  lines.push(getGreeting(options));
  lines.push('');
  lines.push(getDefaultIntro(options, periodLabel));
  lines.push('');

  // Quick snapshot line
  const summaryParts: string[] = [];
  if (options.includeCompleted) summaryParts.push(`${completed.length} completed`);
  if (options.includeInProgress) summaryParts.push(`${inProgress.length} in progress`);
  if (options.includeBlocked) summaryParts.push(`${blocked.length} blocked`);
  if (options.includeUpcoming) summaryParts.push(`${upcoming.length} upcoming`);
  if (summaryParts.length > 0 && options.tone !== 'concise') {
    lines.push(`At a glance: ${summaryParts.join(' · ')}`);
    lines.push('');
  }

  for (const section of sections) {
    lines.push(section.title.toUpperCase());
    if (section.items.length === 0) {
      lines.push(`- ${section.emptyText}`);
    } else if (options.groupByProject) {
      const grouped = new Map<string, Task[]>();
      for (const item of section.items) {
        const list = grouped.get(item.projectId) ?? [];
        list.push(item);
        grouped.set(item.projectId, list);
      }
      for (const [projectId, groupTasks] of grouped.entries()) {
        const projName = projectMap.get(projectId)?.name ?? 'General';
        lines.push(`${projName}:`);
        for (const task of groupTasks) {
          const meta = formatTaskMetaText(task, projName, options, false);
          lines.push(`  - ${task.title}${meta}`);
          if (options.includeNotes && task.notes.trim()) {
            const noteLabel = task.status === 'blocked' ? 'Blocker / Next step' : 'Note';
            lines.push(`    ${noteLabel}: ${task.notes.trim().replace(/\s*\n+\s*/g, ' ')}`);
          }
          if (options.includeImpact && task.impact.trim()) {
            lines.push(`    Impact: ${task.impact.trim().replace(/\s*\n+\s*/g, ' ')}`);
          }
        }
      }
    } else {
      for (const task of section.items) {
        const projName = projectMap.get(task.projectId)?.name ?? 'General';
        const meta = formatTaskMetaText(task, projName, options, true);
        lines.push(`- ${task.title}${meta}`);
        if (options.includeNotes && task.notes.trim()) {
          const noteLabel = task.status === 'blocked' ? 'Blocker / Next step' : 'Note';
          lines.push(`  ${noteLabel}: ${task.notes.trim().replace(/\s*\n+\s*/g, ' ')}`);
        }
        if (options.includeImpact && task.impact.trim()) {
          lines.push(`  Impact: ${task.impact.trim().replace(/\s*\n+\s*/g, ' ')}`);
        }
      }
    }
    lines.push('');
  }

  lines.push(getDefaultClosing(options));
  lines.push('');
  lines.push(getSignOff(options));

  const plainText = lines.join('\n').trimEnd();

  // Clean HTML email (safe for pasting into Gmail / Outlook)
  const htmlSections = sections
    .map((section) => {
      const accentColor =
        section.key === 'completed'
          ? '#15803D'
          : section.key === 'in_progress'
          ? '#1D4ED8'
          : section.key === 'blocked'
          ? '#B91C1C'
          : '#475569';

      let bodyHtml = '';
      if (section.items.length === 0) {
        bodyHtml = `<p style="margin:6px 0 0;color:#64748B;font-size:13px;">${escapeHtml(section.emptyText)}</p>`;
      } else if (options.groupByProject) {
        const grouped = new Map<string, Task[]>();
        for (const item of section.items) {
          const list = grouped.get(item.projectId) ?? [];
          list.push(item);
          grouped.set(item.projectId, list);
        }
        bodyHtml = Array.from(grouped.entries())
          .map(([projectId, groupTasks]) => {
            const projName = projectMap.get(projectId)?.name ?? 'General';
            const rows = groupTasks
              .map((task) => {
                const meta = formatTaskMetaText(task, projName, options, false);
                const noteHtml =
                  options.includeNotes && task.notes.trim()
                    ? `<div style="margin:2px 0 0;font-size:12px;color:#475569;">${
                        task.status === 'blocked' ? '<strong>Blocker / Next step:</strong> ' : ''
                      }${escapeHtml(task.notes.trim())}</div>`
                    : '';
                const impactHtml =
                  options.includeImpact && task.impact.trim()
                    ? `<div style="margin:2px 0 0;font-size:12px;color:#334155;"><strong>Impact:</strong> ${escapeHtml(
                        task.impact.trim()
                      )}</div>`
                    : '';
                return `<li style="margin:6px 0;font-size:14px;color:#0F172A;"><strong>${escapeHtml(
                  task.title
                )}</strong><span style="color:#64748B;font-size:12px;">${escapeHtml(
                  meta
                )}</span>${noteHtml}${impactHtml}</li>`;
              })
              .join('');
            return `<div style="margin-top:8px;"><div style="font-size:12px;font-weight:600;color:#334155;">${escapeHtml(
              projName
            )}</div><ul style="margin:4px 0 0 18px;padding:0;">${rows}</ul></div>`;
          })
          .join('');
      } else {
        const rows = section.items
          .map((task) => {
            const projName = projectMap.get(task.projectId)?.name ?? 'General';
            const meta = formatTaskMetaText(task, projName, options, true);
            const noteHtml =
              options.includeNotes && task.notes.trim()
                ? `<div style="margin:2px 0 0;font-size:12px;color:#475569;">${
                    task.status === 'blocked' ? '<strong>Blocker / Next step:</strong> ' : ''
                  }${escapeHtml(task.notes.trim())}</div>`
                : '';
            const impactHtml =
              options.includeImpact && task.impact.trim()
                ? `<div style="margin:2px 0 0;font-size:12px;color:#334155;"><strong>Impact:</strong> ${escapeHtml(
                    task.impact.trim()
                  )}</div>`
                : '';
            return `<li style="margin:6px 0;font-size:14px;color:#0F172A;"><strong>${escapeHtml(
              task.title
            )}</strong><span style="color:#64748B;font-size:12px;">${escapeHtml(
              meta
            )}</span>${noteHtml}${impactHtml}</li>`;
          })
          .join('');
        bodyHtml = `<ul style="margin:6px 0 0 18px;padding:0;">${rows}</ul>`;
      }

      return `
        <div style="margin-top:18px;padding-top:12px;border-top:1px solid #E2E8F0;">
          <h3 style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:${accentColor};">${escapeHtml(
        section.title
      )}</h3>
          ${bodyHtml}
        </div>
      `;
    })
    .join('');

  const summaryHtml =
    summaryParts.length > 0 && options.tone !== 'concise'
      ? `<p style="margin:12px 0 4px;font-size:13px;color:#334155;"><strong>At a glance:</strong> ${escapeHtml(
          summaryParts.join(' · ')
        )}</p>`
      : '';

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#0F172A;max-width:680px;">
  <p style="margin:0 0 10px;">${escapeHtml(getGreeting(options))}</p>
  <p style="margin:0 0 10px;">${escapeHtml(getDefaultIntro(options, periodLabel))}</p>
  ${summaryHtml}
  ${htmlSections}
  <p style="margin:20px 0 12px;padding-top:12px;border-top:1px solid #E2E8F0;">${escapeHtml(
    getDefaultClosing(options)
  )}</p>
  <p style="margin:0;white-space:pre-line;">${escapeHtml(getSignOff(options))}</p>
</div>`;

  const recipientLine = options.recipientEmail.trim()
    ? `${options.recipientName.trim() || 'Ms. Thess'} <${options.recipientEmail.trim()}>`
    : options.recipientName.trim() || 'Ms. Thess';

  return {
    subject,
    periodLabel,
    recipientLine,
    completed,
    inProgress,
    blocked,
    upcoming,
    plainText,
    html,
    counts: {
      completed: completed.length,
      inProgress: inProgress.length,
      blocked: blocked.length,
      upcoming: upcoming.length,
    },
  };
}

export function buildEmlFileContent(
  recipientEmail: string,
  subject: string,
  bodyText: string
): string {
  const dateHeader = new Date().toUTCString();
  const safeTo = recipientEmail.trim() || 'ms.thess@example.com';
  return [
    `To: ${safeTo}`,
    `Subject: ${subject}`,
    `Date: ${dateHeader}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    bodyText.replace(/\r?\n/g, '\r\n'),
  ].join('\r\n');
}

export function buildMailtoHref(recipientEmail: string, subject: string, bodyText: string): string {
  const email = encodeURIComponent(recipientEmail.trim());
  const params = new URLSearchParams({
    subject,
    body: bodyText,
  });
  return `mailto:${email}?${params.toString().replace(/\+/g, '%20')}`;
}

export function describeReportFriday(weekEnd: string): string {
  return `Friday, ${formatFullDate(weekEnd)}`;
}
