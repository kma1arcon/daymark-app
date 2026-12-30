import { useState } from 'react';
import { Columns3, List, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2 } from 'lucide-react';
import type {
  DueDateFilter,
  Project,
  Task,
  TaskFilters,
  TaskPriority,
  TaskSortBy,
  TaskStatus,
} from '../types';
import { PRIORITY_LABELS, PROJECT_COLOR_STYLES, STATUS_LABELS } from '../types';
import {
  formatCompactDateRange,
  formatShortDate,
  getRelativeDueLabel,
  getScheduleVariance,
  isOverdue,
} from '../utils/dates';

interface TasksViewProps {
  projects: Project[];
  filteredTasks: Task[];
  filters: TaskFilters;
  todayStr: string;
  onUpdateFilters: (patch: Partial<TaskFilters>) => void;
  onResetFilters: () => void;
  onNewTask: (defaultProjectId?: string) => void;
  onEditTask: (task: Task) => void;
  onQuickStatusChange: (taskId: string, status: TaskStatus) => void;
  onQuickProgressChange: (taskId: string, progress: number) => void;
  onRequestDelete: (task: Task) => void;
  onGenerateMissingImpacts?: () => void;
}

const STATUS_COLUMNS: TaskStatus[] = ['not_started', 'in_progress', 'blocked', 'completed'];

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

export function TasksView({
  projects,
  filteredTasks,
  filters,
  todayStr,
  onUpdateFilters,
  onResetFilters,
  onNewTask,
  onEditTask,
  onQuickStatusChange,
  onQuickProgressChange,
  onRequestDelete,
  onGenerateMissingImpacts,
}: TasksViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const selectedProject =
    filters.projectId !== 'all' ? projectMap.get(filters.projectId) : undefined;
  const missingImpactCount = filteredTasks.filter((t) => !t.impact?.trim()).length;

  const hasActiveFilter =
    Boolean(filters.query.trim()) ||
    filters.projectId !== 'all' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.dueFilter !== 'all' ||
    filters.includeArchived;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {selectedProject ? selectedProject.name : 'All Tasks'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {selectedProject?.description ||
              'Track status, priority, due dates, progress, notes, and evaluation impact across every project.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors focus-ring whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              aria-pressed={viewMode === 'board'}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors focus-ring whitespace-nowrap ${
                viewMode === 'board'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827] space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => onUpdateFilters({ query: e.target.value })}
              placeholder="Search task titles, notes, or team..."
              aria-label="Search task titles, notes, or team"
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter tasks by project"
              value={filters.projectId}
              onChange={(e) => onUpdateFilters({ projectId: e.target.value })}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.archived ? ' (Archived)' : ''}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter tasks by status"
              value={filters.status}
              onChange={(e) => onUpdateFilters({ status: e.target.value as TaskStatus | 'all' })}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">All Statuses</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="blocked">Blocked</option>
              <option value="completed">Completed</option>
            </select>

            <select
              aria-label="Filter tasks by priority"
              value={filters.priority}
              onChange={(e) => onUpdateFilters({ priority: e.target.value as TaskPriority | 'all' })}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter tasks by due date"
              value={filters.dueFilter}
              onChange={(e) => onUpdateFilters({ dueFilter: e.target.value as DueDateFilter })}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">Any Due Date</option>
              <option value="overdue">Overdue</option>
              <option value="this_week">Due This Week</option>
              <option value="next_7_days">Next 7 Days</option>
              <option value="no_date">No Due Date</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={filters.sortBy}
              onChange={(e) => onUpdateFilters({ sortBy: e.target.value as TaskSortBy })}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="due_asc">Due Date (Earliest)</option>
              <option value="due_desc">Due Date (Latest)</option>
              <option value="priority_desc">Priority (Highest)</option>
              <option value="progress_desc">Progress (High–Low)</option>
              <option value="progress_asc">Progress (Low–High)</option>
              <option value="updated_desc">Recently Updated</option>
              <option value="title_asc">Title (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
          <div className="flex items-center gap-4">
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.includeArchived}
                onChange={(e) => onUpdateFilters({ includeArchived: e.target.checked })}
                className="rounded border-slate-300 accent-blue-600 dark:border-slate-600"
              />
              <span>Include archived projects</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {missingImpactCount > 0 && onGenerateMissingImpacts && (
              <button
                type="button"
                onClick={onGenerateMissingImpacts}
                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus-ring rounded"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Generate Missing Impacts ({missingImpactCount})</span>
              </button>
            )}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus-ring rounded"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {hasActiveFilter
              ? 'No tasks match your active filters.'
              : 'No tasks recorded yet.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring"
              >
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onNewTask(filters.projectId !== 'all' ? filters.projectId : undefined)}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 focus-ring"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111827]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-4 font-medium">Task, Notes &amp; Impact</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium">Priority</th>
                  <th className="py-3 px-3 font-medium w-44">Progress</th>
                  <th className="py-3 px-3 font-medium text-right">Schedule</th>
                  <th className="py-3 pl-3 pr-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredTasks.map((task) => {
                  const project = projectMap.get(task.projectId);
                  const colorStyle = project ? PROJECT_COLOR_STYLES[project.color] : null;
                  const plannedEnd = task.plannedEndDate || task.dueDate;
                  const plannedRange = formatCompactDateRange(task.plannedStartDate, plannedEnd);
                  const actualRange = formatCompactDateRange(task.actualStartDate, task.actualEndDate);
                  const variance = getScheduleVariance(plannedEnd, task.actualEndDate);
                  const overdue = isOverdue(plannedEnd, task.status, todayStr);
                  const displayedProgress = task.status === 'completed' ? 100 : task.progress;
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors align-top"
                    >
                      <td className="py-3.5 pl-5 pr-4 min-w-[260px]">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="text-left focus-ring rounded"
                        >
                          <div
                            className={`font-medium leading-snug ${
                              task.status === 'completed'
                                ? 'line-through text-slate-500 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400'
                            }`}
                          >
                            {task.title}
                          </div>
                        </button>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          {colorStyle && (
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-xs shrink-0 ${colorStyle.dot}`}
                            />
                          )}
                          <span>{project?.name ?? 'Unassigned'}</span>
                        </div>
                        {task.notes && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                            {task.notes}
                          </p>
                        )}
                        {task.impact && (
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 max-w-md leading-relaxed">
                            <span className="font-medium text-slate-700 dark:text-slate-200">Impact:</span>{' '}
                            {task.impact}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            onQuickStatusChange(task.id, e.target.value as TaskStatus)
                          }
                          className={`rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium dark:border-slate-700 dark:bg-slate-900 focus:border-blue-600 focus:outline-none ${STATUS_TEXT_CLASS[task.status]}`}
                        >
                          {STATUS_COLUMNS.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="text-slate-900 dark:text-slate-100 dark:bg-slate-900"
                            >
                              {STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap text-xs pt-4">
                        <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            disabled={task.status === 'completed'}
                            value={displayedProgress}
                            aria-label={`Progress for ${task.title}`}
                            onChange={(e) =>
                              onQuickProgressChange(task.id, Number(e.target.value))
                            }
                            className="w-24 accent-blue-600 disabled:opacity-50"
                          />
                          <span className="w-9 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                            {displayedProgress}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right whitespace-nowrap pt-4">
                        <div
                          className={`font-mono text-xs tabular-nums ${
                            overdue
                              ? 'text-red-700 dark:text-red-400 font-medium'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {plannedRange ? `P: ${plannedRange}` : '—'}
                        </div>
                        {actualRange && (
                          <div className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400 mt-0.5">
                            A: {actualRange}
                          </div>
                        )}
                        {variance ? (
                          <div
                            className={`text-[11px] tabular-nums font-medium mt-0.5 ${
                              variance.tone === 'late'
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {variance.label}
                          </div>
                        ) : (
                          plannedEnd && (
                            <div
                              className={`text-[11px] tabular-nums mt-0.5 ${
                                overdue
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {getRelativeDueLabel(plannedEnd, task.status, todayStr)}
                            </div>
                          )
                        )}
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap pt-3">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            aria-label={`Edit task ${task.title}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors focus-ring"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDelete(task)}
                            aria-label={`Delete task ${task.title}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors focus-ring"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Status Board view */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {STATUS_COLUMNS.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div
                key={status}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/40"
              >
                <div className="flex items-center justify-between px-1 pb-3">
                  <h2 className={`font-display text-xs font-semibold ${STATUS_TEXT_CLASS[status]}`}>
                    {STATUS_LABELS[status]}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                      No tasks
                    </p>
                  ) : (
                    colTasks.map((task) => {
                      const project = projectMap.get(task.projectId);
                      const colorStyle = project ? PROJECT_COLOR_STYLES[project.color] : null;
                      const plannedEnd = task.plannedEndDate || task.dueDate;
                      const variance = getScheduleVariance(plannedEnd, task.actualEndDate);
                      const overdue = isOverdue(plannedEnd, task.status, todayStr);
                      const displayedProgress = task.status === 'completed' ? 100 : task.progress;
                      return (
                        <article
                          key={task.id}
                          className="rounded-md border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#111827] space-y-2.5"
                        >
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {colorStyle && (
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-xs shrink-0 ${colorStyle.dot}`}
                              />
                            )}
                            <span className="truncate">{project?.name ?? 'Unassigned'}</span>
                            <span aria-hidden="true">·</span>
                            <span className={PRIORITY_TEXT_CLASS[task.priority]}>
                              {PRIORITY_LABELS[task.priority]}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="block text-left text-sm font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400 leading-snug focus-ring rounded"
                          >
                            {task.title}
                          </button>

                          {task.notes && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                              {task.notes}
                            </p>
                          )}
                          {task.impact && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                              <span className="font-medium text-slate-700 dark:text-slate-200">Impact:</span>{' '}
                              {task.impact}
                            </p>
                          )}

                          <div className="space-y-1">
                            <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                style={{ width: `${displayedProgress}%` }}
                                className={`h-full rounded-full ${
                                  status === 'completed'
                                    ? 'bg-emerald-600'
                                    : status === 'blocked'
                                    ? 'bg-red-600'
                                    : 'bg-blue-600'
                                }`}
                              />
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                              <span className="text-slate-500 dark:text-slate-400">
                                {displayedProgress}%
                              </span>
                              <span
                                className={
                                  variance
                                    ? variance.tone === 'late'
                                      ? 'text-red-700 dark:text-red-400 font-medium'
                                      : 'text-emerald-700 dark:text-emerald-400 font-medium'
                                    : overdue
                                    ? 'text-red-700 dark:text-red-400 font-medium'
                                    : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                {variance
                                  ? `${formatShortDate(task.actualEndDate)} · ${variance.label}`
                                  : plannedEnd
                                  ? formatShortDate(plannedEnd)
                                  : 'No date'}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <select
                              aria-label={`Move status for ${task.title}`}
                              value={task.status}
                              onChange={(e) =>
                                onQuickStatusChange(task.id, e.target.value as TaskStatus)
                              }
                              className="rounded border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
                            >
                              {STATUS_COLUMNS.map((s) => (
                                <option key={s} value={s}>
                                  {STATUS_LABELS[s]}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onEditTask(task)}
                              aria-label={`Open details for ${task.title}`}
                              className="text-[11px] font-medium text-blue-700 hover:underline dark:text-blue-400 focus-ring rounded"
                            >
                              Edit
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
