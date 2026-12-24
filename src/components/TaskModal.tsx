import { useEffect, useState, type FormEvent } from 'react';
import { RefreshCw, Trash2, X } from 'lucide-react';
import type { Project, Task, TaskPriority, TaskStatus } from '../types';
import { PRIORITY_LABELS, STATUS_LABELS } from '../types';
import type { TaskInput } from '../hooks/useWorkspace';
import { getTodayString } from '../utils/dates';
import { generateTaskImpact } from '../utils/impact';

interface TaskModalProps {
  open: boolean;
  editingTask: Task | null;
  projects: Project[];
  defaultProjectId?: string;
  onClose: () => void;
  onSave: (input: TaskInput, existingId?: string) => void;
  onRequestDelete?: (task: Task) => void;
}

const STATUS_OPTIONS: TaskStatus[] = ['not_started', 'in_progress', 'blocked', 'completed'];
const PRIORITY_OPTIONS: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

export function TaskModal({
  open,
  editingTask,
  projects,
  defaultProjectId,
  onClose,
  onSave,
  onRequestDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState<TaskStatus>('not_started');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [impact, setImpact] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const activeProjects = projects.filter((p) => !p.archived);
    if (editingTask) {
      setTitle(editingTask.title);
      setProjectId(editingTask.projectId);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setDueDate(editingTask.dueDate);
      setProgress(editingTask.status === 'completed' ? 100 : editingTask.progress);
      setNotes(editingTask.notes);
      setImpact(editingTask.impact ?? '');
    } else {
      const initialProject =
        defaultProjectId && projects.some((p) => p.id === defaultProjectId)
          ? defaultProjectId
          : activeProjects[0]?.id ?? projects[0]?.id ?? '';
      setTitle('');
      setProjectId(initialProject);
      setStatus('in_progress');
      setPriority('medium');
      setDueDate(getTodayString());
      setProgress(0);
      setNotes('');
      setImpact('');
    }
    setError('');
  }, [open, editingTask, projects, defaultProjectId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleStatusChange = (next: TaskStatus) => {
    setStatus(next);
    if (next === 'completed') {
      setProgress(100);
    } else if (next === 'not_started' && progress === 100) {
      setProgress(0);
    } else if (next === 'in_progress' && progress === 0) {
      setProgress(25);
    }
  };

  const handleGenerateImpact = () => {
    if (!title.trim()) {
      setError('Enter a task title before generating an impact statement.');
      return;
    }
    const project = projects.find((p) => p.id === projectId);
    const drafted = generateTaskImpact(
      {
        title: title.trim(),
        status,
        priority,
        progress: status === 'completed' ? 100 : progress,
        dueDate,
        notes: notes.trim(),
      },
      project,
      getTodayString()
    );
    setImpact(drafted);
    if (error) setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    if (!projectId) {
      setError('Please select a project for this task.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        projectId,
        status,
        priority,
        dueDate,
        progress: status === 'completed' ? 100 : progress,
        notes: notes.trim(),
        impact: impact.trim(),
      },
      editingTask?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2
            id="task-modal-title"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task dialog"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="task-title"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Task Title *
            </label>
            <input
              id="task-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Finalize Q1 budget variance summary"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-project"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Project *
              </label>
              <select
                id="task-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {projects.length === 0 && <option value="">No projects yet</option>}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.archived ? ' (Archived)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-due"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="task-status"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {STATUS_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {PRIORITY_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="task-progress"
                className="text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Progress
              </label>
              <span className="font-mono text-xs tabular-nums font-medium text-slate-900 dark:text-slate-100">
                {status === 'completed' ? 100 : progress}%
              </span>
            </div>
            <input
              id="task-progress"
              type="range"
              min={0}
              max={100}
              step={5}
              disabled={status === 'completed'}
              value={status === 'completed' ? 100 : progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-blue-600 disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="task-notes"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {status === 'blocked' ? 'Blocker Reason & Next Steps' : 'Notes'}
            </label>
            <textarea
              id="task-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                status === 'blocked'
                  ? 'Explain what is blocking progress and who/what is needed to unblock it.'
                  : 'Key updates, links, or context to include in your Friday report.'
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="task-impact"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Impact (for performance evaluation)
              </label>
              <button
                type="button"
                onClick={handleGenerateImpact}
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50 transition-colors focus-ring whitespace-nowrap"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Generate Impact</span>
              </button>
            </div>
            <textarea
              id="task-impact"
              rows={4}
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
              placeholder="Evaluation-ready outcome statement. Leave blank to auto-generate on save."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div>
              {editingTask && onRequestDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestDelete(editingTask);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors focus-ring"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors focus-ring"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors focus-ring"
              >
                {editingTask ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
