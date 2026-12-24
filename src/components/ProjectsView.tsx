import { useState } from 'react';
import { Archive, ArchiveRestore, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Project } from '../types';
import { PROJECT_COLOR_STYLES } from '../types';
import { formatShortDate } from '../utils/dates';
import type { ProjectSummary } from '../utils/metrics';

interface ProjectsViewProps {
  summaries: ProjectSummary[];
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onToggleArchive: (project: Project) => void;
  onRequestDelete: (project: Project) => void;
  onOpenProjectTasks: (projectId: string) => void;
  onAddTaskInProject: (projectId: string) => void;
}

export function ProjectsView({
  summaries,
  onNewProject,
  onEditProject,
  onToggleArchive,
  onRequestDelete,
  onOpenProjectTasks,
  onAddTaskInProject,
}: ProjectsViewProps) {
  const [tab, setTab] = useState<'active' | 'archived'>('active');

  const activeList = summaries.filter((s) => !s.project.archived);
  const archivedList = summaries.filter((s) => s.project.archived);
  const visible = tab === 'active' ? activeList : archivedList;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Projects
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Organize multiple initiatives and track completion progress across each stream.
          </p>
        </div>

        <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-ring ${
              tab === 'active'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Active ({activeList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('archived')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-ring ${
              tab === 'archived'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Archived ({archivedList.length})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {tab === 'active'
              ? 'No active projects yet. Create a project to begin recording tasks.'
              : 'No archived projects.'}
          </p>
          {tab === 'active' && (
            <button
              type="button"
              onClick={onNewProject}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors focus-ring"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Project</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visible.map((summary) => {
            const { project } = summary;
            const style = PROJECT_COLOR_STYLES[project.color];
            return (
              <article
                key={project.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-xs shrink-0 ${style.dot}`}
                        />
                        <span className="truncate">{project.clientOrTeam || 'General'}</span>
                        {project.targetDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums whitespace-nowrap">
                              Target {formatShortDate(project.targetDate)}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {project.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        aria-label={`Edit project ${project.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors focus-ring"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchive(project)}
                        aria-label={
                          project.archived
                            ? `Restore project ${project.name}`
                            : `Archive project ${project.name}`
                        }
                        title={project.archived ? 'Restore project' : 'Archive project'}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors focus-ring"
                      >
                        {project.archived ? (
                          <ArchiveRestore className="h-4 w-4" />
                        ) : (
                          <Archive className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDelete(project)}
                        aria-label={`Delete project ${project.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors focus-ring"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {project.description && (
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {project.description}
                    </p>
                  )}

                  {/* Progress meter */}
                  <div className="mt-5">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Average progress
                      </span>
                      <span className="font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-slate-100">
                        {summary.averageProgress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${summary.averageProgress}%` }}
                        className={`h-full rounded-full ${style.bar}`}
                      />
                    </div>
                  </div>

                  {/* Unboxed task counts */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    <span>
                      <strong className="font-mono font-medium text-slate-900 dark:text-slate-100">
                        {summary.total}
                      </strong>{' '}
                      tasks
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      <strong className="font-mono font-medium">{summary.completed}</strong> done
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-blue-700 dark:text-blue-400">
                      <strong className="font-mono font-medium">{summary.inProgress}</strong> active
                    </span>
                    {summary.blocked > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-700 dark:text-red-400">
                          <strong className="font-mono font-medium">{summary.blocked}</strong> blocked
                        </span>
                      </>
                    )}
                    {summary.overdue > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400">
                          <strong className="font-mono font-medium">{summary.overdue}</strong> overdue
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onAddTaskInProject(project.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white focus-ring rounded"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add task</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenProjectTasks(project.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus-ring rounded"
                  >
                    <span>View tasks</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
