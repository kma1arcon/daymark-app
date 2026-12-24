import { ArrowRight, RotateCcw, Search } from 'lucide-react';
import type {
  DueDateFilter,
  Project,
  Task,
  TaskFilters,
  TaskPriority,
  TaskStatus,
} from '../types';
import { PRIORITY_LABELS, PROJECT_COLOR_STYLES, STATUS_LABELS } from '../types';
import { formatDateRange, getRelativeDueLabel, getWorkweekBounds, isOverdue } from '../utils/dates';
import type { DashboardMetrics, ProjectSummary } from '../utils/metrics';
import { PriorityMixChart, ProjectProgressList, StatusBreakdownChart } from './Charts';

interface OverviewViewProps {
  metrics: DashboardMetrics;
  projectSummaries: ProjectSummary[];
  projects: Project[];
  filteredTasks: Task[];
  filters: TaskFilters;
  todayStr: string;
  recipientName: string;
  onUpdateFilters: (patch: Partial<TaskFilters>) => void;
  onResetFilters: () => void;
  onEditTask: (task: Task) => void;
  onQuickStatusChange: (taskId: string, status: TaskStatus) => void;
  onOpenReport: () => void;
  onOpenAllTasks: () => void;
  onNewProject: () => void;
  onNewTask: () => void;
}

const STATUS_TEXT_CLASS: Record<TaskStatus, string> = {
  completed: 'text-emerald-700 dark:text-emerald-400',
  in_progress: 'text-blue-700 dark:text-blue-400',
  blocked: 'text-red-700 dark:text-red-400',
  not_started: 'text-slate-600 dark:text-slate-400',
};

const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  urgent: 'text-red-700 dark:text-red-400 font-medium',
  high: 'text-amber-700 dark:text-amber-400',
  medium: 'text-slate-700 dark:text-slate-300',
  low: 'text-slate-500 dark:text-slate-400',
};

const DUE_FILTER_OPTIONS: Array<{ key: DueDateFilter; label: string }> = [
  { key: 'all', label: 'All Dates' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'this_week', label: 'This Week' },
  { key: 'next_7_days', label: 'Next 7 Days' },
];

export function OverviewView({
  metrics,
  projectSummaries,
  projects,
  filteredTasks,
  filters,
  todayStr,
  recipientName,
  onUpdateFilters,
  onResetFilters,
  onEditTask,
  onQuickStatusChange,
  onOpenReport,
  onOpenAllTasks,
  onNewProject,
  onNewTask,
}: OverviewViewProps) {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const { weekStart, weekEnd } = getWorkweekBounds(todayStr);
  const weekLabel = formatDateRange(weekStart, weekEnd);

  const hasActiveFilter =
    Boolean(filters.query.trim()) ||
    filters.projectId !== 'all' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.dueFilter !== 'all';

  const attentionTasks = filteredTasks
    .filter((t) => t.status === 'blocked' || isOverdue(t.dueDate, t.status, todayStr))
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Page header & Friday report shortcut */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Workweek {weekLabel}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Project &amp; Task Overview
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenReport}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-ring self-start sm:self-auto"
        >
          <span>Prepare Report for {recipientName || 'Ms. Thess'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* KPI summary strip — single flat row with symmetrical hairline dividers */}
      <section
        aria-label="Key project and task metrics"
        className="grid grid-cols-2 md:grid-cols-4 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827] overflow-hidden"
      >
        <button
          type="button"
          onClick={() => onUpdateFilters({ status: 'all', dueFilter: 'all' })}
          className="p-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors focus-ring"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Projects
          </div>
          <div className="mt-2 font-mono text-3xl font-medium tabular-nums tracking-tight text-slate-900 dark:text-white">
            {metrics.activeProjects}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.totalTasks} tasks tracked
          </div>
        </button>

        <button
          type="button"
          onClick={() => onUpdateFilters({ status: filters.status === 'completed' ? 'all' : 'completed', dueFilter: 'all' })}
          className="p-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors focus-ring border-l border-slate-200 dark:border-slate-800"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completion Rate
          </div>
          <div className="mt-2 font-mono text-3xl font-medium tabular-nums tracking-tight text-slate-900 dark:text-white">
            {metrics.completionRate}%
          </div>
          <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            {metrics.completedTasks} done · avg {metrics.averageProgress}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => onUpdateFilters({ status: filters.status === 'in_progress' ? 'all' : 'in_progress', dueFilter: 'all' })}
          className="p-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors focus-ring border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            In Progress
          </div>
          <div className="mt-2 font-mono text-3xl font-medium tabular-nums tracking-tight text-slate-900 dark:text-white">
            {metrics.inProgressTasks}
          </div>
          <div className="mt-1 text-xs text-blue-700 dark:text-blue-400 tabular-nums">
            {metrics.dueThisWeekTasks} due this week
          </div>
        </button>

        <button
          type="button"
          onClick={() => onUpdateFilters({ status: filters.status === 'blocked' ? 'all' : 'blocked', dueFilter: 'all' })}
          className="p-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors focus-ring border-t border-l md:border-t-0 border-slate-200 dark:border-slate-800"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Blocked Tasks
          </div>
          <div
            className={`mt-2 font-mono text-3xl font-medium tabular-nums tracking-tight ${
              metrics.blockedTasks > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {metrics.blockedTasks}
          </div>
          <div
            className={`mt-1 text-xs tabular-nums ${
              metrics.overdueTasks > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {metrics.overdueTasks} overdue total
          </div>
        </button>
      </section>

      {/* Interactive charts row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Status Breakdown
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Click to filter
              </span>
            </div>
            <StatusBreakdownChart
              metrics={metrics}
              activeStatus={filters.status}
              onSelectStatus={(status) => onUpdateFilters({ status })}
            />
          </div>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Priority Mix
            </h3>
            <PriorityMixChart
              metrics={metrics}
              activePriority={filters.priority}
              onSelectPriority={(priority) => onUpdateFilters({ priority })}
            />
          </div>
        </div>

        <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827] flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Progress by Project
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Overall avg {metrics.averageProgress}%
              </span>
            </div>
            {projects.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No projects yet. Create your first project to start tracking tasks.
                </p>
                <button
                  type="button"
                  onClick={onNewProject}
                  className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors focus-ring"
                >
                  Create First Project
                </button>
              </div>
            ) : (
              <ProjectProgressList
                summaries={projectSummaries}
                activeProjectId={filters.projectId}
                onSelectProject={(projectId) => onUpdateFilters({ projectId })}
              />
            )}
          </div>

          {/* Actionable Needs Attention summary balances column height */}
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-baseline justify-between mb-2.5">
              <h3 className="font-display text-xs font-semibold text-slate-700 dark:text-slate-300">
                Needs Attention
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {attentionTasks.length === 0 ? 'All clear' : `${attentionTasks.length} flagged`}
              </span>
            </div>
            {attentionTasks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
                No blocked or overdue tasks in the current view.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {attentionTasks.map((task) => {
                  const proj = projectMap.get(task.projectId);
                  const overdue = isOverdue(task.dueDate, task.status, todayStr);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onEditTask(task)}
                      className="flex w-full items-baseline justify-between gap-4 py-2 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded px-1.5 -mx-1.5 transition-colors focus-ring"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                          {task.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {proj?.name ?? 'Unassigned'}
                          {task.notes ? ` · ${task.notes}` : ''}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[11px] tabular-nums whitespace-nowrap ${
                          overdue
                            ? 'text-red-700 dark:text-red-400 font-medium'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {task.status === 'blocked' ? 'Blocked' : 'Overdue'} ·{' '}
                        {getRelativeDueLabel(task.dueDate, task.status, todayStr)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Filtered Task Overview Table */}
      <section className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Task Queue
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {filteredTasks.length} shown
              </span>
            </div>

            <div className="flex items-center gap-3">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus-ring rounded"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset filters</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAllTasks}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 focus-ring rounded"
              >
                Open full task view
              </button>
            </div>
          </div>

          {/* Search & Filter bar */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={filters.query}
                onChange={(e) => onUpdateFilters({ query: e.target.value })}
                placeholder="Search tasks, notes, or projects..."
                aria-label="Search tasks, notes, or projects"
                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by project"
                value={filters.projectId}
                onChange={(e) => onUpdateFilters({ projectId: e.target.value })}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">All Projects</option>
                {projects
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>

              <select
                aria-label="Filter by status"
                value={filters.status}
                onChange={(e) => onUpdateFilters({ status: e.target.value as TaskStatus | 'all' })}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">All Statuses</option>
                <option value="in_progress">In Progress</option>
                <option value="blocked">Blocked</option>
                <option value="not_started">Not Started</option>
                <option value="completed">Completed</option>
              </select>

              <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                {DUE_FILTER_OPTIONS.map((opt) => {
                  const active = filters.dueFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onUpdateFilters({ dueFilter: opt.key })}
                      className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-ring ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {hasActiveFilter
                ? 'No tasks match your current filters.'
                : 'No tasks recorded yet. Add your first task to populate the dashboard.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={projects.length > 0 ? onNewTask : onNewProject}
                  className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 focus-ring"
                >
                  {projects.length > 0 ? 'Add First Task' : 'Create Project'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-4 font-medium">Task</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Priority</th>
                  <th className="py-3 px-4 font-medium text-right">Progress</th>
                  <th className="py-3 pl-4 pr-5 font-medium text-right">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredTasks.slice(0, 12).map((task) => {
                  const project = projectMap.get(task.projectId);
                  const overdue = isOverdue(task.dueDate, task.status, todayStr);
                  const colorStyle = project ? PROJECT_COLOR_STYLES[project.color] : null;
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3 pl-5 pr-4 min-w-[240px]">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="text-left focus-ring rounded"
                        >
                          <div
                            className={`font-medium ${
                              task.status === 'completed'
                                ? 'line-through text-slate-500 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400'
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            {colorStyle && (
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-xs shrink-0 ${colorStyle.dot}`}
                              />
                            )}
                            <span className="truncate">{project?.name ?? 'Unassigned'}</span>
                            {task.notes && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-[260px]">{task.notes}</span>
                              </>
                            )}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            onQuickStatusChange(task.id, e.target.value as TaskStatus)
                          }
                          className={`rounded border border-transparent bg-transparent py-0.5 pr-1 text-xs font-medium hover:border-slate-300 dark:hover:border-slate-700 focus:border-blue-600 focus:outline-none dark:bg-transparent ${STATUS_TEXT_CLASS[task.status]}`}
                        >
                          <option value="not_started" className="text-slate-900 dark:text-slate-100 dark:bg-slate-900">
                            {STATUS_LABELS.not_started}
                          </option>
                          <option value="in_progress" className="text-slate-900 dark:text-slate-100 dark:bg-slate-900">
                            {STATUS_LABELS.in_progress}
                          </option>
                          <option value="blocked" className="text-slate-900 dark:text-slate-100 dark:bg-slate-900">
                            {STATUS_LABELS.blocked}
                          </option>
                          <option value="completed" className="text-slate-900 dark:text-slate-100 dark:bg-slate-900">
                            {STATUS_LABELS.completed}
                          </option>
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                        {task.status === 'completed' ? 100 : task.progress}%
                      </td>
                      <td
                        className={`py-3 pl-4 pr-5 text-right whitespace-nowrap font-mono text-xs tabular-nums ${
                          overdue
                            ? 'text-red-700 dark:text-red-400 font-medium'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {getRelativeDueLabel(task.dueDate, task.status, todayStr)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
