import type { TaskPriority, TaskStatus } from '../types';
import { PRIORITY_LABELS, PROJECT_COLOR_STYLES, STATUS_LABELS } from '../types';
import type { DashboardMetrics, ProjectSummary } from '../utils/metrics';

interface StatusBreakdownChartProps {
  metrics: DashboardMetrics;
  activeStatus: TaskStatus | 'all';
  onSelectStatus: (status: TaskStatus | 'all') => void;
}

const STATUS_META: Array<{
  key: TaskStatus;
  barClass: string;
  strokeHex: string;
  labelClass: string;
}> = [
  {
    key: 'completed',
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
    strokeHex: '#16A34A',
    labelClass: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    key: 'in_progress',
    barClass: 'bg-blue-600 dark:bg-blue-500',
    strokeHex: '#2563EB',
    labelClass: 'text-blue-700 dark:text-blue-400',
  },
  {
    key: 'blocked',
    barClass: 'bg-red-600 dark:bg-red-500',
    strokeHex: '#DC2626',
    labelClass: 'text-red-700 dark:text-red-400',
  },
  {
    key: 'not_started',
    barClass: 'bg-slate-400 dark:bg-slate-500',
    strokeHex: '#64748B',
    labelClass: 'text-slate-600 dark:text-slate-400',
  },
];

export function StatusBreakdownChart({
  metrics,
  activeStatus,
  onSelectStatus,
}: StatusBreakdownChartProps) {
  const total = Math.max(metrics.totalTasks, 1);

  return (
    <div className="space-y-4">
      {/* Stacked proportion bar */}
      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        role="img"
        aria-label={`Task breakdown: ${metrics.completedTasks} completed, ${metrics.inProgressTasks} in progress, ${metrics.blockedTasks} blocked, ${metrics.notStartedTasks} not started`}
      >
        {STATUS_META.map((item) => {
          const count = metrics.byStatus[item.key];
          if (count === 0) return null;
          const pct = (count / total) * 100;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectStatus(activeStatus === item.key ? 'all' : item.key)}
              style={{ width: `${pct}%` }}
              title={`${STATUS_LABELS[item.key]}: ${count}`}
              aria-label={`Filter by ${STATUS_LABELS[item.key]} (${count})`}
              className={`${item.barClass} h-full transition-opacity hover:opacity-85 ${
                activeStatus !== 'all' && activeStatus !== item.key ? 'opacity-30' : ''
              }`}
            />
          );
        })}
      </div>

      {/* Interactive legend rows */}
      <div className="space-y-1.5">
        {STATUS_META.map((item) => {
          const count = metrics.byStatus[item.key];
          const pct = metrics.totalTasks > 0 ? Math.round((count / metrics.totalTasks) * 100) : 0;
          const isSelected = activeStatus === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectStatus(isSelected ? 'all' : item.key)}
              className={`flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors focus-ring ${
                isSelected
                  ? 'bg-slate-100 text-slate-900 font-medium dark:bg-slate-800 dark:text-white'
                  : 'hover:bg-slate-50 text-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm shrink-0 ${item.barClass}`} />
                <span className="truncate">{STATUS_LABELS[item.key]}</span>
              </span>
              <span className="flex items-center gap-3 font-mono text-xs tabular-nums shrink-0">
                <span className="text-slate-500 dark:text-slate-400">{pct}%</span>
                <span className="w-6 text-right font-medium text-slate-900 dark:text-slate-100">
                  {count}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface PriorityMixChartProps {
  metrics: DashboardMetrics;
  activePriority: TaskPriority | 'all';
  onSelectPriority: (priority: TaskPriority | 'all') => void;
}

const PRIORITY_META: Array<{ key: TaskPriority; barClass: string }> = [
  { key: 'urgent', barClass: 'bg-red-600 dark:bg-red-500' },
  { key: 'high', barClass: 'bg-amber-600 dark:bg-amber-500' },
  { key: 'medium', barClass: 'bg-blue-600 dark:bg-blue-500' },
  { key: 'low', barClass: 'bg-slate-400 dark:bg-slate-500' },
];

export function PriorityMixChart({
  metrics,
  activePriority,
  onSelectPriority,
}: PriorityMixChartProps) {
  const maxCount = Math.max(
    1,
    metrics.byPriority.urgent,
    metrics.byPriority.high,
    metrics.byPriority.medium,
    metrics.byPriority.low
  );

  return (
    <div className="space-y-2">
      {PRIORITY_META.map((item) => {
        const count = metrics.byPriority[item.key];
        const widthPct = (count / maxCount) * 100;
        const isSelected = activePriority === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelectPriority(isSelected ? 'all' : item.key)}
            className={`group flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors focus-ring ${
              isSelected
                ? 'bg-slate-100 dark:bg-slate-800'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <span className="w-16 text-xs font-medium text-slate-700 dark:text-slate-300 shrink-0">
              {PRIORITY_LABELS[item.key]}
            </span>
            <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${widthPct}%` }}
                className={`h-full rounded-full transition-all duration-200 ${item.barClass}`}
              />
            </div>
            <span className="w-6 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface ProjectProgressListProps {
  summaries: ProjectSummary[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
}

export function ProjectProgressList({
  summaries,
  activeProjectId,
  onSelectProject,
}: ProjectProgressListProps) {
  const active = summaries.filter((s) => !s.project.archived);

  if (active.length === 0) {
    return (
      <p className="py-4 text-sm text-slate-500 dark:text-slate-400">
        No active projects to display yet.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {active.map((summary) => {
        const style = PROJECT_COLOR_STYLES[summary.project.color];
        const isSelected = activeProjectId === summary.project.id;
        return (
          <button
            key={summary.project.id}
            type="button"
            onClick={() =>
              onSelectProject(isSelected ? 'all' : summary.project.id)
            }
            className={`w-full rounded-md px-2.5 py-2 text-left transition-colors focus-ring ${
              isSelected
                ? 'bg-slate-100 dark:bg-slate-800'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-baseline justify-between gap-3 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span aria-hidden="true" className={`h-2 w-2 rounded-sm shrink-0 ${style.dot}`} />
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {summary.project.name}
                </span>
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                {summary.averageProgress}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${summary.averageProgress}%` }}
                className={`h-full rounded-full ${style.bar}`}
              />
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {summary.completed}/{summary.total} done
              </span>
              {summary.blocked > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-700 dark:text-red-400">
                    {summary.blocked} blocked
                  </span>
                </>
              )}
              {summary.overdue > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400">
                    {summary.overdue} overdue
                  </span>
                </>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
