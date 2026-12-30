import type { Project, SavedReport, Task, WorkspaceSettings } from '../types';
import { addDays, getTodayString, getWorkweekBounds } from '../utils/dates';

export function createSeedData(now: Date = new Date()): {
  projects: Project[];
  tasks: Task[];
  reports: SavedReport[];
  settings: WorkspaceSettings;
} {
  const today = getTodayString(now);
  const { weekStart, weekEnd, upcomingEnd } = getWorkweekBounds(today);
  const nowIso = now.toISOString();

  // Construct ISO timestamps anchored inside the current workweek so Completed items always appear in Friday report
  const completedIso = (dayOffsetFromMonday: number, hour = 15): string => {
    const dateStr = addDays(weekStart, dayOffsetFromMonday);
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d, hour, 30, 0).toISOString();
  };

  const projects: Project[] = [
    {
      id: 'proj-ops-refresh',
      name: 'Client Onboarding Refresh',
      description:
        'Streamline intake forms, welcome checklists, and SLA handoff templates for new client engagements.',
      color: 'blue',
      clientOrTeam: 'Client Operations',
      targetDate: addDays(weekEnd, 14),
      archived: false,
      createdAt: completedIso(-14, 9),
      updatedAt: nowIso,
    },
    {
      id: 'proj-q1-budget',
      name: 'Q1 Budget & Forecast',
      description:
        'Consolidate vendor renewals, staffing estimates, and variance notes for executive review.',
      color: 'emerald',
      clientOrTeam: 'Finance & Admin',
      targetDate: addDays(weekEnd, 10),
      archived: false,
      createdAt: completedIso(-10, 10),
      updatedAt: nowIso,
    },
    {
      id: 'proj-portal-migration',
      name: 'Document Portal Migration',
      description:
        'Move shared contracts and SOP binders to the new structured folder taxonomy with role permissions.',
      color: 'indigo',
      clientOrTeam: 'Internal Systems',
      targetDate: addDays(weekEnd, 21),
      archived: false,
      createdAt: completedIso(-18, 11),
      updatedAt: nowIso,
    },
    {
      id: 'proj-annual-summit',
      name: 'Partner Briefing Deck',
      description:
        'Prepare performance highlights, regional milestones, and Q1 priorities presentation for leadership.',
      color: 'amber',
      clientOrTeam: 'Executive Support',
      targetDate: addDays(weekEnd, 7),
      archived: false,
      createdAt: completedIso(-7, 14),
      updatedAt: nowIso,
    },
  ];

  const tasks: Task[] = [
    // Completed this week
    {
      id: 'task-1',
      projectId: 'proj-ops-refresh',
      title: 'Finalize new client intake questionnaire',
      status: 'completed',
      priority: 'high',
      dueDate: addDays(weekStart, 1),
      plannedStartDate: addDays(weekStart, -4),
      plannedEndDate: addDays(weekStart, 1),
      actualStartDate: addDays(weekStart, -4),
      actualEndDate: addDays(weekStart, 1),
      progress: 100,
      notes: 'Removed redundant billing questions and added kickoff contact fields.',
      impact:
        'Reduced intake friction and standardized kickoff data capture across Client Operations, enabling faster, cleaner onboarding handoffs.',
      createdAt: completedIso(-6, 9),
      updatedAt: completedIso(1, 14),
      completedAt: completedIso(1, 14),
    },
    {
      id: 'task-2',
      projectId: 'proj-q1-budget',
      title: 'Reconcile Q4 software subscription renewals',
      status: 'completed',
      priority: 'high',
      dueDate: addDays(weekStart, 2),
      plannedStartDate: addDays(weekStart, -3),
      plannedEndDate: addDays(weekStart, 2),
      actualStartDate: addDays(weekStart, -3),
      actualEndDate: addDays(weekStart, 1),
      progress: 100,
      notes: 'Confirmed 3 legacy seats can be retired before January billing cycle.',
      impact:
        'Identified 3 unused legacy software seats for retirement ahead of the January billing cycle, lowering recurring Q1 operating spend.',
      createdAt: completedIso(-5, 10),
      updatedAt: completedIso(2, 16),
      completedAt: completedIso(2, 16),
    },
    {
      id: 'task-3',
      projectId: 'proj-portal-migration',
      title: 'Audit archived vendor contracts for tagging',
      status: 'completed',
      priority: 'medium',
      dueDate: addDays(weekStart, 2),
      plannedStartDate: addDays(weekStart, -5),
      plannedEndDate: addDays(weekStart, 2),
      actualStartDate: addDays(weekStart, -4),
      actualEndDate: addDays(weekStart, 2),
      progress: 100,
      notes: 'Verified 48 PDFs with renewal dates and assigned department owners.',
      impact:
        'Audited and tagged 48 vendor contracts with verified renewal dates and owners, improving audit readiness and preventing missed renewals.',
      createdAt: completedIso(-8, 11),
      updatedAt: completedIso(2, 11),
      completedAt: completedIso(2, 11),
    },
    {
      id: 'task-4',
      projectId: 'proj-annual-summit',
      title: 'Gather Q4 milestone metrics from regional leads',
      status: 'completed',
      priority: 'medium',
      dueDate: addDays(weekStart, 3),
      plannedStartDate: addDays(weekStart, -2),
      plannedEndDate: addDays(weekStart, 3),
      actualStartDate: addDays(weekStart, -2),
      actualEndDate: addDays(weekStart, 4),
      progress: 100,
      notes: 'All 4 regional summaries received and cross-checked against tracker.',
      impact:
        'Consolidated and reconciled 4 regional milestone summaries into a single validated dataset for leadership reporting.',
      createdAt: completedIso(-4, 9),
      updatedAt: completedIso(3, 13),
      completedAt: completedIso(3, 13),
    },

    // In progress
    {
      id: 'task-5',
      projectId: 'proj-ops-refresh',
      title: 'Draft automated kickoff checklist template',
      status: 'in_progress',
      priority: 'high',
      dueDate: weekEnd,
      plannedStartDate: addDays(weekStart, -1),
      plannedEndDate: weekEnd,
      actualStartDate: addDays(weekStart, -1),
      actualEndDate: '',
      progress: 75,
      notes: 'First draft ready; polishing handoff ownership table before sharing.',
      impact:
        'Standardizing kickoff ownership to 75% completion, reducing ad-hoc follow-ups and improving consistency for new client launches.',
      createdAt: completedIso(-3, 9),
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-6',
      projectId: 'proj-q1-budget',
      title: 'Compile Q1 variance commentary spreadsheet',
      status: 'in_progress',
      priority: 'high',
      dueDate: weekEnd,
      plannedStartDate: weekStart,
      plannedEndDate: weekEnd,
      actualStartDate: weekStart,
      actualEndDate: '',
      progress: 60,
      notes: 'Marketing and ops tabs complete; awaiting travel line-item updates.',
      impact:
        'Built structured variance commentary across Marketing and Ops tabs (60% complete) to give leadership clearer visibility into budget drivers.',
      createdAt: completedIso(-2, 10),
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-7',
      projectId: 'proj-annual-summit',
      title: 'Build visual slide layout for partner briefing',
      status: 'in_progress',
      priority: 'medium',
      dueDate: addDays(weekEnd, 3),
      plannedStartDate: addDays(weekStart, 1),
      plannedEndDate: addDays(weekEnd, 3),
      actualStartDate: addDays(weekStart, 1),
      actualEndDate: '',
      progress: 45,
      notes: 'Completed executive summary and KPI overview slides; adding roadmap chart.',
      impact:
        'Translating complex Q4 metrics into clear executive visuals (45% complete) to support faster decision-making at the partner briefing.',
      createdAt: completedIso(-1, 14),
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-8',
      projectId: 'proj-portal-migration',
      title: 'Configure role-based folder permissions',
      status: 'in_progress',
      priority: 'medium',
      dueDate: addDays(weekEnd, 5),
      plannedStartDate: addDays(weekStart, 2),
      plannedEndDate: addDays(weekEnd, 5),
      actualStartDate: addDays(weekStart, 2),
      actualEndDate: '',
      progress: 35,
      notes: 'Finance folders restricted; Operations read/write groups in testing.',
      impact:
        'Tightened access controls on Finance folders and validated Operations permissions (35% complete) to reduce data exposure risk.',
      createdAt: completedIso(0, 9),
      updatedAt: nowIso,
      completedAt: null,
    },

    // Blocked (including one overdue to showcase overdue alert)
    {
      id: 'task-9',
      projectId: 'proj-ops-refresh',
      title: 'Finalize revised SLA response time wording',
      status: 'blocked',
      priority: 'urgent',
      dueDate: addDays(weekStart, -2),
      plannedStartDate: addDays(weekStart, -8),
      plannedEndDate: addDays(weekStart, -2),
      actualStartDate: addDays(weekStart, -7),
      actualEndDate: '',
      progress: 40,
      notes: 'Waiting on legal review of Section 4.2 escalation clause; follow-up sent.',
      impact:
        'Proactively escalated an urgent legal review dependency on SLA Section 4.2, preserving contractual accuracy and keeping delivery risk visible.',
      createdAt: completedIso(-9, 10),
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-10',
      projectId: 'proj-portal-migration',
      title: 'Confirm legacy archive retention period',
      status: 'blocked',
      priority: 'high',
      dueDate: weekEnd,
      plannedStartDate: addDays(weekStart, -2),
      plannedEndDate: weekEnd,
      actualStartDate: addDays(weekStart, -2),
      actualEndDate: '',
      progress: 25,
      notes: 'Needs compliance sign-off on whether pre-2023 files stay read-only.',
      impact:
        'Flagged compliance retention approval early for pre-2023 archives, preventing premature deletion or rework during migration.',
      createdAt: completedIso(-4, 15),
      updatedAt: nowIso,
      completedAt: null,
    },

    // Upcoming (not started, scheduled through next Friday)
    {
      id: 'task-11',
      projectId: 'proj-q1-budget',
      title: 'Schedule Q1 budget walkthrough with Ms. Thess',
      status: 'not_started',
      priority: 'high',
      dueDate: addDays(weekEnd, 3),
      plannedStartDate: addDays(weekEnd, 1),
      plannedEndDate: addDays(weekEnd, 3),
      actualStartDate: '',
      actualEndDate: '',
      progress: 0,
      notes: 'Target 30-minute slot early next week after variance sheet is final.',
      impact:
        'Proactively planning leadership alignment immediately after variance modeling finishes to accelerate Q1 budget approval.',
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-12',
      projectId: 'proj-annual-summit',
      title: 'Run dry-run timing check on briefing deck',
      status: 'not_started',
      priority: 'medium',
      dueDate: addDays(weekEnd, 5),
      plannedStartDate: addDays(weekEnd, 3),
      plannedEndDate: addDays(weekEnd, 5),
      actualStartDate: '',
      actualEndDate: '',
      progress: 0,
      notes: 'Confirm speaker notes fit within 20-minute leadership slot.',
      impact:
        'Prepared pacing validation before leadership delivery so the 20-minute briefing stays focused and on schedule.',
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-13',
      projectId: 'proj-ops-refresh',
      title: 'Pilot updated welcome packet with one new client',
      status: 'not_started',
      priority: 'medium',
      dueDate: upcomingEnd,
      plannedStartDate: addDays(weekEnd, 4),
      plannedEndDate: upcomingEnd,
      actualStartDate: '',
      actualEndDate: '',
      progress: 0,
      notes: 'Collect onboarding feedback score after week 1.',
      impact:
        'Structured a live pilot with feedback tracking to validate onboarding improvements before full team rollout.',
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    },
    {
      id: 'task-14',
      projectId: 'proj-portal-migration',
      title: 'Write one-page staff migration quick guide',
      status: 'not_started',
      priority: 'low',
      dueDate: upcomingEnd,
      plannedStartDate: addDays(weekEnd, 4),
      plannedEndDate: upcomingEnd,
      actualStartDate: '',
      actualEndDate: '',
      progress: 0,
      notes: 'Include screenshots of folder shortcuts and search tips.',
      impact:
        'Planned concise self-service documentation to ease team adoption and cut post-migration support questions.',
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    },
  ];

  const settings: WorkspaceSettings = {
    recipientName: 'Ms. Thess',
    recipientEmail: '',
    senderName: 'KM Alarcon',
    senderRole: 'Analyst',
    defaultTone: 'warm',
    hasSeeded: true,
  };

  return {
    projects,
    tasks,
    reports: [],
    settings,
  };
}
