import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  formatCompactDateRange,
  formatDateRange,
  getScheduleVariance,
  getWorkweekBounds,
  isOverdue,
  shiftWorkweek,
  validateScheduleDates,
} from './dates';
import { computeDashboardMetrics, filterAndSortTasks, normalizeProgressForStatus } from './metrics';
import { compileWeeklyReport } from './report';
import { parseWorkspaceBackup, tasksToCsv } from './csv';
import { buildPerformanceEvalSummary, generateTaskImpact } from './impact';
import { DEFAULT_FILTERS, type Project, type ReportOptions, type Task } from '../types';

const sampleProjects: Project[] = [
  {
    id: 'p1',
    name: 'Q4 Website Redesign',
    description: 'Refresh landing pages',
    color: 'blue',
    clientOrTeam: 'Marketing',
    targetDate: '2026-12-30',
    archived: false,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 'p2',
    name: 'Client Portal',
    description: 'Onboarding portal',
    color: 'emerald',
    clientOrTeam: 'Operations',
    targetDate: '2027-01-15',
    archived: false,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-20T08:00:00.000Z',
  },
  {
    id: 'p3',
    name: 'Archived Legacy App',
    description: 'Completed last quarter',
    color: 'slate',
    clientOrTeam: 'Internal',
    targetDate: '2026-11-01',
    archived: true,
    createdAt: '2026-09-01T08:00:00.000Z',
    updatedAt: '2026-11-01T08:00:00.000Z',
  },
];

const sampleTasks: Task[] = [
  {
    id: 't1',
    projectId: 'p1',
    title: 'Approve hero copy',
    status: 'completed',
    priority: 'high',
    dueDate: '2026-12-22',
    plannedStartDate: '2026-12-18',
    plannedEndDate: '2026-12-22',
    actualStartDate: '2026-12-18',
    actualEndDate: '2026-12-21',
    progress: 100,
    notes: 'Signed off by stakeholders.',
    impact: 'Aligned hero messaging with brand standards ahead of launch.',
    createdAt: '2026-12-18T08:00:00.000Z',
    updatedAt: '2026-12-22T15:00:00.000Z',
    completedAt: '2026-12-22T15:00:00.000Z',
  },
  {
    id: 't2',
    projectId: 'p1',
    title: 'Build responsive nav',
    status: 'in_progress',
    priority: 'medium',
    dueDate: '2026-12-25',
    plannedStartDate: '2026-12-19',
    plannedEndDate: '2026-12-25',
    actualStartDate: '2026-12-19',
    actualEndDate: '',
    progress: 60,
    notes: 'Testing mobile drawer transitions.',
    impact: 'Improved mobile navigation flow to 60% completion.',
    createdAt: '2026-12-19T08:00:00.000Z',
    updatedAt: '2026-12-23T10:00:00.000Z',
    completedAt: null,
  },
  {
    id: 't3',
    projectId: 'p2',
    title: 'Finalize vendor SLA',
    status: 'blocked',
    priority: 'urgent',
    dueDate: '2026-12-21',
    plannedStartDate: '2026-12-15',
    plannedEndDate: '2026-12-21',
    actualStartDate: '2026-12-16',
    actualEndDate: '',
    progress: 40,
    notes: 'Waiting for legal redlines.',
    impact: 'Escalated legal SLA dependency early to keep timeline visible.',
    createdAt: '2026-12-15T08:00:00.000Z',
    updatedAt: '2026-12-23T09:00:00.000Z',
    completedAt: null,
  },
  {
    id: 't4',
    projectId: 'p2',
    title: 'Run QA walkthrough',
    status: 'not_started',
    priority: 'high',
    dueDate: '2026-12-29',
    plannedStartDate: '2026-12-26',
    plannedEndDate: '2026-12-29',
    actualStartDate: '',
    actualEndDate: '',
    progress: 0,
    notes: 'Scheduled with ops lead.',
    impact: 'Planned QA readiness walkthrough with Operations.',
    createdAt: '2026-12-20T08:00:00.000Z',
    updatedAt: '2026-12-20T08:00:00.000Z',
    completedAt: null,
  },
  {
    id: 't5',
    projectId: 'p3',
    title: 'Old migration task',
    status: 'completed',
    priority: 'low',
    dueDate: '2026-10-20',
    plannedStartDate: '2026-10-01',
    plannedEndDate: '2026-10-20',
    actualStartDate: '2026-10-02',
    actualEndDate: '2026-10-20',
    progress: 100,
    notes: '',
    impact: '',
    createdAt: '2026-10-01T08:00:00.000Z',
    updatedAt: '2026-10-20T08:00:00.000Z',
    completedAt: '2026-10-20T08:00:00.000Z',
  },
];

test('workweek bounds map weekday and weekend dates to Monday–Friday', () => {
  // 2026-12-23 is a Wednesday
  const bounds = getWorkweekBounds('2026-12-23');
  assert.equal(bounds.weekStart, '2026-12-21');
  assert.equal(bounds.weekEnd, '2026-12-25');
  assert.equal(bounds.upcomingEnd, '2027-01-01');

  // Sunday 2026-12-27 belongs to week ending Friday 2026-12-25
  const sundayBounds = getWorkweekBounds('2026-12-27');
  assert.equal(sundayBounds.weekStart, '2026-12-21');
  assert.equal(sundayBounds.weekEnd, '2026-12-25');

  const prev = shiftWorkweek(bounds.weekStart, -1);
  assert.equal(prev.weekStart, '2026-12-14');
  assert.equal(prev.weekEnd, '2026-12-18');
  assert.equal(addDays('2026-12-25', 7), '2027-01-01');
  assert.equal(formatDateRange('2026-12-21', '2026-12-25'), 'Dec 21–25, 2026');
});

test('overdue detection ignores completed tasks and empty dates', () => {
  assert.equal(isOverdue('2026-12-21', 'blocked', '2026-12-23'), true);
  assert.equal(isOverdue('2026-12-21', 'completed', '2026-12-23'), false);
  assert.equal(isOverdue('', 'in_progress', '2026-12-23'), false);
  assert.equal(isOverdue('2026-12-23', 'in_progress', '2026-12-23'), false);
});

test('dashboard metrics exclude archived projects and compute accurate averages', () => {
  const m = computeDashboardMetrics(sampleProjects, sampleTasks, '2026-12-23');
  assert.equal(m.activeProjects, 2);
  assert.equal(m.archivedProjects, 1);
  assert.equal(m.totalTasks, 4);
  assert.equal(m.completedTasks, 1);
  assert.equal(m.inProgressTasks, 1);
  assert.equal(m.blockedTasks, 1);
  assert.equal(m.notStartedTasks, 1);
  assert.equal(m.overdueTasks, 1);
  assert.equal(m.dueThisWeekTasks, 2); // t2 (Dec 25) and t3 (Dec 21)
  assert.equal(m.completionRate, 25);
  assert.equal(m.averageProgress, 50); // (100 + 60 + 40 + 0) / 4 = 50
});

test('normalizeProgressForStatus locks completed to 100 and resets invalid ranges', () => {
  assert.equal(normalizeProgressForStatus('completed', 20), 100);
  assert.equal(normalizeProgressForStatus('not_started', 100), 0);
  assert.equal(normalizeProgressForStatus('in_progress', 140), 100);
  assert.equal(normalizeProgressForStatus('in_progress', -10), 0);
});

test('filterAndSortTasks filters by status, search query, and overdue scope', () => {
  const blocked = filterAndSortTasks(
    sampleTasks,
    sampleProjects,
    { ...DEFAULT_FILTERS, status: 'blocked' },
    '2026-12-23'
  );
  assert.deepEqual(blocked.map((t) => t.id), ['t3']);

  const searched = filterAndSortTasks(
    sampleTasks,
    sampleProjects,
    { ...DEFAULT_FILTERS, query: 'mobile drawer' },
    '2026-12-23'
  );
  assert.deepEqual(searched.map((t) => t.id), ['t2']);

  const overdue = filterAndSortTasks(
    sampleTasks,
    sampleProjects,
    { ...DEFAULT_FILTERS, dueFilter: 'overdue' },
    '2026-12-23'
  );
  assert.deepEqual(overdue.map((t) => t.id), ['t3']);

  const sortedByPriority = filterAndSortTasks(
    sampleTasks,
    sampleProjects,
    { ...DEFAULT_FILTERS, sortBy: 'priority_desc' },
    '2026-12-23'
  );
  assert.equal(sortedByPriority[0].id, 't3'); // urgent
});

test('compileWeeklyReport compiles all 4 sections addressed to Ms. Thess', () => {
  const options: ReportOptions = {
    weekStart: '2026-12-21',
    weekEnd: '2026-12-25',
    upcomingEnd: '2027-01-01',
    projectIds: [],
    includeCompleted: true,
    includeInProgress: true,
    includeBlocked: true,
    includeUpcoming: true,
    includeNotes: true,
    includeImpact: true,
    includeProgress: true,
    includeDueDates: true,
    includePriority: true,
    groupByProject: true,
    tone: 'formal',
    recipientName: 'Ms. Thess',
    recipientEmail: 'thess@company.com',
    senderName: 'KM Alarcon',
    senderRole: 'Analyst',
    introNote: '',
    closingNote: '',
  };

  const compiled = compileWeeklyReport(sampleProjects, sampleTasks, options);
  assert.equal(compiled.counts.completed, 1);
  assert.equal(compiled.counts.inProgress, 1);
  assert.equal(compiled.counts.blocked, 1);
  assert.equal(compiled.counts.upcoming, 1);
  assert.match(compiled.plainText, /Dear Ms\. Thess,/);
  assert.match(compiled.plainText, /Approve hero copy/);
  assert.match(compiled.plainText, /Impact: Aligned hero messaging/);
  assert.match(compiled.plainText, /Waiting for legal redlines\./);
  assert.match(compiled.plainText, /Run QA walkthrough/);
  assert.match(compiled.subject, /Dec 21–25, 2026/);
  assert.match(compiled.html, /Q4 Website Redesign/);
  assert.match(compiled.html, /<strong>Impact:<\/strong>/);
});

test('generateTaskImpact and buildPerformanceEvalSummary craft evaluation-ready statements', () => {
  const completedImpact = generateTaskImpact(sampleTasks[0], sampleProjects[0], '2026-12-23');
  assert.match(completedImpact, /Completed "Approve hero copy"/);
  assert.match(completedImpact, /Q4 Website Redesign/);

  const blockedImpact = generateTaskImpact(sampleTasks[2], sampleProjects[1], '2026-12-23');
  assert.match(blockedImpact, /past target date/);
  assert.match(blockedImpact, /escalation/i);

  const summary = buildPerformanceEvalSummary(sampleProjects, sampleTasks, {
    senderName: 'KM Alarcon',
    senderRole: 'Analyst',
    periodLabel: 'Dec 21–25, 2026',
    includeActiveProjectsOnly: true,
  });
  assert.match(summary, /Prepared by: KM Alarcon \(Analyst\)/);
  assert.match(summary, /KEY DELIVERED OUTCOMES/);
  assert.match(summary, /Aligned hero messaging/);
});

test('CSV export escapes commas and JSON backup validator rejects malformed data', () => {
  const csv = tasksToCsv(sampleProjects, [
    { ...sampleTasks[0], notes: 'Updated copy, reviewed with "team"' },
  ]);
  assert.match(csv, /Planned Start Date,Planned End Date,Actual Start Date,Actual End Date/);
  assert.match(csv, /Impact \(Performance Eval\)/);
  assert.match(csv, /"Updated copy, reviewed with ""team"""/);

  const bad = parseWorkspaceBackup('not json');
  assert.equal(bad.ok, false);

  // Legacy backup without planned/actual schedule fields should hydrate cleanly
  const legacyTask = {
    id: 'legacy-1',
    projectId: 'p1',
    title: 'Legacy item',
    status: 'completed',
    priority: 'medium',
    dueDate: '2026-12-22',
    progress: 100,
    notes: '',
    createdAt: '2026-12-18T08:00:00.000Z',
    updatedAt: '2026-12-22T15:00:00.000Z',
    completedAt: '2026-12-22T15:00:00.000Z',
  };
  const valid = parseWorkspaceBackup(
    JSON.stringify({
      version: 1,
      projects: sampleProjects.slice(0, 1),
      tasks: [legacyTask],
      reports: [],
      settings: { recipientName: 'Ms. Thess', senderName: 'KM', senderRole: 'Analyst' },
    })
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.projects.length, 1);
    assert.equal(valid.data.tasks.length, 1);
    assert.equal(valid.data.tasks[0].plannedEndDate, '2026-12-22');
    assert.equal(valid.data.tasks[0].plannedStartDate, '');
    assert.equal(valid.data.tasks[0].actualEndDate, '2026-12-22');
    assert.equal(valid.data.settings.recipientName, 'Ms. Thess');
    assert.equal(valid.data.settings.senderRole, 'Analyst');
  }
});

test('schedule date validation, variance calculation, and compact range formatting work accurately', () => {
  assert.equal(
    validateScheduleDates({
      plannedStartDate: '2026-12-20',
      plannedEndDate: '2026-12-22',
      actualStartDate: '2026-12-20',
      actualEndDate: '2026-12-21',
    }),
    null
  );
  assert.match(
    validateScheduleDates({ plannedStartDate: '2026-12-25', plannedEndDate: '2026-12-20' }) ?? '',
    /Planned End Date/
  );
  assert.match(
    validateScheduleDates({ actualStartDate: '2026-12-25', actualEndDate: '2026-12-20' }) ?? '',
    /Actual End Date/
  );

  assert.deepEqual(getScheduleVariance('2026-12-22', '2026-12-20'), {
    label: '2d early',
    tone: 'early',
    diffDays: -2,
  });
  assert.deepEqual(getScheduleVariance('2026-12-22', '2026-12-22'), {
    label: 'On time',
    tone: 'ontime',
    diffDays: 0,
  });
  assert.deepEqual(getScheduleVariance('2026-12-22', '2026-12-25'), {
    label: '3d late',
    tone: 'late',
    diffDays: 3,
  });
  assert.equal(getScheduleVariance('2026-12-22', ''), null);

  assert.equal(formatCompactDateRange('2026-12-18', '2026-12-22'), 'Dec 18–22');
  assert.equal(formatCompactDateRange('2026-12-28', '2027-01-03'), 'Dec 28–Jan 3');
  assert.equal(formatCompactDateRange('', '2026-12-22'), 'Dec 22');
});
