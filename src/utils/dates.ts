/**
 * Pure date utilities operating strictly on local calendar dates (YYYY-MM-DD)
 * so timezone shifts never move a task's due date or Friday report boundary.
 */

export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr;
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
}

export function getTodayString(now: Date = new Date()): string {
  return toLocalDateString(now);
}

/**
 * Returns the Monday–Friday range for the workweek containing `referenceDateStr`.
 * If the reference date falls on Saturday or Sunday, it maps to the workweek that just ended.
 */
export function getWorkweekBounds(referenceDateStr: string): {
  weekStart: string;
  weekEnd: string;
  upcomingEnd: string;
} {
  const d = parseLocalDate(referenceDateStr) ?? new Date();
  const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMonday);
  const friday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 4);
  const nextFriday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 11);

  return {
    weekStart: toLocalDateString(monday),
    weekEnd: toLocalDateString(friday),
    upcomingEnd: toLocalDateString(nextFriday),
  };
}

export function shiftWorkweek(weekStart: string, offsetWeeks: number): {
  weekStart: string;
  weekEnd: string;
  upcomingEnd: string;
} {
  const nextStart = addDays(weekStart, offsetWeeks * 7);
  return getWorkweekBounds(nextStart);
}

export function formatShortDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  if (!d) return 'No date';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  if (!d) return 'No date';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateRange(startStr: string, endStr: string): string {
  const s = parseLocalDate(startStr);
  const e = parseLocalDate(endStr);
  if (!s || !e) return '';
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    const month = s.toLocaleDateString('en-US', { month: 'short' });
    return `${month} ${s.getDate()}–${e.getDate()}, ${e.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    const sLabel = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const eLabel = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${sLabel} – ${eLabel}, ${e.getFullYear()}`;
  }
  return `${formatFullDate(startStr)} – ${formatFullDate(endStr)}`;
}

export function isoToLocalDateString(isoStr: string | null | undefined): string {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return toLocalDateString(d);
}

export function daysBetween(fromDateStr: string, toDateStr: string): number | null {
  const a = parseLocalDate(fromDateStr);
  const b = parseLocalDate(toDateStr);
  if (!a || !b) return null;
  const msPerDay = 86_400_000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function isOverdue(dueDate: string, status: string, todayStr: string): boolean {
  if (!dueDate || status === 'completed') return false;
  return dueDate < todayStr;
}

export function getRelativeDueLabel(dueDate: string, status: string, todayStr: string): string {
  if (!dueDate) return 'No due date';
  if (status === 'completed') return `Due ${formatShortDate(dueDate)}`;
  const diff = daysBetween(todayStr, dueDate);
  if (diff === null) return formatShortDate(dueDate);
  if (diff < -1) return `${Math.abs(diff)}d overdue`;
  if (diff === -1) return '1d overdue';
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  if (diff <= 7) return `In ${diff}d`;
  return formatShortDate(dueDate);
}

export function formatDateTimeReadable(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export interface ScheduleDates {
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate: string;
  actualEndDate: string;
}

export function validateScheduleDates(dates: Partial<ScheduleDates>): string | null {
  if (dates.plannedStartDate && dates.plannedEndDate && dates.plannedEndDate < dates.plannedStartDate) {
    return 'Planned End Date cannot be earlier than Planned Start Date.';
  }
  if (dates.actualStartDate && dates.actualEndDate && dates.actualEndDate < dates.actualStartDate) {
    return 'Actual End Date cannot be earlier than Actual Start Date.';
  }
  return null;
}

export interface ScheduleVariance {
  label: string;
  tone: 'early' | 'ontime' | 'late';
  diffDays: number; // negative = early, 0 = on time, positive = late
}

export function getScheduleVariance(
  plannedEndDate: string,
  actualEndDate: string
): ScheduleVariance | null {
  if (!plannedEndDate || !actualEndDate) return null;
  const diffDays = daysBetween(plannedEndDate, actualEndDate);
  if (diffDays === null) return null;
  if (diffDays === 0) return { label: 'On time', tone: 'ontime', diffDays: 0 };
  if (diffDays < 0) {
    return { label: `${Math.abs(diffDays)}d early`, tone: 'early', diffDays };
  }
  return { label: `${diffDays}d late`, tone: 'late', diffDays };
}

export function formatCompactDateRange(startStr: string, endStr: string): string {
  if (!startStr && !endStr) return '';
  if (startStr && !endStr) return formatShortDate(startStr);
  if (!startStr && endStr) return formatShortDate(endStr);
  if (startStr === endStr) return formatShortDate(endStr);
  const s = parseLocalDate(startStr);
  const e = parseLocalDate(endStr);
  if (!s || !e) return '';
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    const month = s.toLocaleDateString('en-US', { month: 'short' });
    return `${month} ${s.getDate()}–${e.getDate()}`;
  }
  return `${formatShortDate(startStr)}–${formatShortDate(endStr)}`;
}

