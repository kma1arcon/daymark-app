import { useMemo, useState } from 'react';
import type { NavSection, Project, Task, TaskFilters, TaskStatus } from './types';
import { DEFAULT_FILTERS } from './types';
import { useWorkspace, type ProjectInput, type TaskInput } from './hooks/useWorkspace';
import { useTheme } from './hooks/useTheme';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { getTodayString } from './utils/dates';
import {
  computeDashboardMetrics,
  computeProjectSummaries,
  filterAndSortTasks,
} from './utils/metrics';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { ProjectsView } from './components/ProjectsView';
import { TasksView } from './components/TasksView';
import { ReportView } from './components/ReportView';
import { SettingsView } from './components/SettingsView';
import { TaskModal } from './components/TaskModal';
import { ProjectModal } from './components/ProjectModal';
import { ConfirmModal } from './components/ConfirmModal';

type ConfirmState =
  | { type: 'delete_task'; task: Task }
  | { type: 'delete_project'; project: Project }
  | { type: 'reset_sample' }
  | { type: 'clear_all' }
  | null;

export default function App() {
  const workspace = useWorkspace();
  const { theme, toggleTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const { isInstallable, install } = usePWAInstall();

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_FILTERS);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTaskProjectId, setDefaultTaskProjectId] = useState<string | undefined>(undefined);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  const todayStr = getTodayString();

  const metrics = useMemo(
    () => computeDashboardMetrics(workspace.projects, workspace.tasks, todayStr),
    [workspace.projects, workspace.tasks, todayStr]
  );

  const projectSummaries = useMemo(
    () => computeProjectSummaries(workspace.projects, workspace.tasks, todayStr),
    [workspace.projects, workspace.tasks, todayStr]
  );

  const taskCountsByProject = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const task of workspace.tasks) {
      counts[task.projectId] = (counts[task.projectId] ?? 0) + 1;
    }
    return counts;
  }, [workspace.tasks]);

  const filteredTasks = useMemo(
    () => filterAndSortTasks(workspace.tasks, workspace.projects, filters, todayStr),
    [workspace.tasks, workspace.projects, filters, todayStr]
  );

  const handleUpdateFilters = (patch: Partial<TaskFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const openNewTask = (projectId?: string) => {
    setEditingTask(null);
    setDefaultTaskProjectId(
      projectId ?? (filters.projectId !== 'all' ? filters.projectId : undefined)
    );
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setDefaultTaskProjectId(task.projectId);
    setTaskModalOpen(true);
  };

  const handleSaveTask = (input: TaskInput, existingId?: string) => {
    if (existingId) {
      workspace.updateTask(existingId, input);
    } else {
      workspace.addTask(input);
    }
  };

  const handleQuickStatusChange = (taskId: string, status: TaskStatus) => {
    workspace.updateTask(taskId, { status });
  };

  const handleQuickProgressChange = (taskId: string, progress: number) => {
    workspace.updateTask(taskId, { progress });
  };

  const openNewProject = () => {
    setEditingProject(null);
    setProjectModalOpen(true);
  };

  const openEditProject = (project: Project) => {
    setEditingProject(project);
    setProjectModalOpen(true);
  };

  const handleSaveProject = (input: ProjectInput, existingId?: string) => {
    if (existingId) {
      workspace.updateProject(existingId, input);
    } else {
      workspace.addProject(input);
    }
  };

  const handleOpenProjectTasks = (projectId: string) => {
    setFilters({
      ...DEFAULT_FILTERS,
      projectId,
      includeArchived: workspace.projects.some((p) => p.id === projectId && p.archived),
    });
    setActiveNav('tasks');
  };

  const selectedProjectName =
    activeNav === 'tasks' && filters.projectId !== 'all'
      ? workspace.projects.find((p) => p.id === filters.projectId)?.name
      : undefined;

  const handleConfirm = () => {
    if (!confirmState) return;
    if (confirmState.type === 'delete_task') {
      workspace.deleteTask(confirmState.task.id);
    } else if (confirmState.type === 'delete_project') {
      workspace.deleteProject(confirmState.project.id);
      if (filters.projectId === confirmState.project.id) {
        setFilters((prev) => ({ ...prev, projectId: 'all' }));
      }
    } else if (confirmState.type === 'reset_sample') {
      workspace.resetToSampleData();
      setFilters(DEFAULT_FILTERS);
    } else if (confirmState.type === 'clear_all') {
      workspace.clearAllData();
      setFilters(DEFAULT_FILTERS);
    }
    setConfirmState(null);
  };

  if (workspace.loading) {
    return (
      <div className="min-h-screen flex bg-[#F7F8FA] dark:bg-[#0B1120]">
        <div className="hidden lg:block w-[268px] shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]" />
        <div className="flex-1 p-8 space-y-6">
          <div className="h-8 w-56 rounded bg-slate-200/70 dark:bg-slate-800 animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-lg bg-slate-200/60 dark:bg-slate-800/80 animate-pulse" />
            ))}
          </div>
          <div className="h-64 rounded-lg bg-slate-200/50 dark:bg-slate-800/60 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          if (nav === 'tasks') {
            setFilters(DEFAULT_FILTERS);
          } else if (filters.includeArchived) {
            setFilters((prev) => ({ ...prev, includeArchived: false }));
          }
        }}
        projects={workspace.projects}
        taskCountsByProject={taskCountsByProject}
        selectedProjectId={filters.projectId}
        onOpenProject={handleOpenProjectTasks}
        onNewProject={openNewProject}
        theme={theme}
        onToggleTheme={toggleTheme}
        isOnline={isOnline}
        isInstallable={isInstallable}
        onInstallPWA={install}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        blockedCount={metrics.blockedTasks}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeNav={activeNav}
          breadcrumbDetail={selectedProjectName}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNewTask={() => openNewTask()}
          onNewProject={openNewProject}
          hasProjects={workspace.projects.length > 0}
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeNav === 'overview' && (
            <OverviewView
              metrics={metrics}
              projectSummaries={projectSummaries}
              projects={workspace.projects}
              filteredTasks={filteredTasks}
              filters={filters}
              todayStr={todayStr}
              recipientName={workspace.settings.recipientName}
              onUpdateFilters={handleUpdateFilters}
              onResetFilters={handleResetFilters}
              onEditTask={openEditTask}
              onQuickStatusChange={handleQuickStatusChange}
              onOpenReport={() => setActiveNav('report')}
              onOpenAllTasks={() => setActiveNav('tasks')}
              onNewProject={openNewProject}
              onNewTask={() => openNewTask()}
            />
          )}

          {activeNav === 'projects' && (
            <ProjectsView
              summaries={projectSummaries}
              onNewProject={openNewProject}
              onEditProject={openEditProject}
              onToggleArchive={(project) =>
                workspace.updateProject(project.id, { archived: !project.archived })
              }
              onRequestDelete={(project) => setConfirmState({ type: 'delete_project', project })}
              onOpenProjectTasks={handleOpenProjectTasks}
              onAddTaskInProject={(projectId) => openNewTask(projectId)}
            />
          )}

          {activeNav === 'tasks' && (
            <TasksView
              projects={workspace.projects}
              filteredTasks={filteredTasks}
              filters={filters}
              todayStr={todayStr}
              onUpdateFilters={handleUpdateFilters}
              onResetFilters={handleResetFilters}
              onNewTask={openNewTask}
              onEditTask={openEditTask}
              onQuickStatusChange={handleQuickStatusChange}
              onQuickProgressChange={handleQuickProgressChange}
              onRequestDelete={(task) => setConfirmState({ type: 'delete_task', task })}
              onGenerateMissingImpacts={() => workspace.generateAllImpacts(true)}
            />
          )}

          {activeNav === 'report' && (
            <ReportView
              projects={workspace.projects}
              tasks={workspace.tasks}
              reports={workspace.reports}
              settings={workspace.settings}
              todayStr={todayStr}
              onSaveSnapshot={workspace.saveReportSnapshot}
              onDeleteSnapshot={workspace.deleteReportSnapshot}
              onUpdateSettings={workspace.updateSettings}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              projects={workspace.projects}
              tasks={workspace.tasks}
              reports={workspace.reports}
              settings={workspace.settings}
              storageBackend={workspace.storageBackend}
              lastSavedAt={workspace.lastSavedAt}
              onUpdateSettings={workspace.updateSettings}
              onImportWorkspace={workspace.replaceWorkspaceData}
              onRequestResetSample={() => setConfirmState({ type: 'reset_sample' })}
              onRequestClearAll={() => setConfirmState({ type: 'clear_all' })}
            />
          )}
        </main>
      </div>

      {/* Accessible Modals */}
      <TaskModal
        open={taskModalOpen}
        editingTask={editingTask}
        projects={workspace.projects}
        defaultProjectId={defaultTaskProjectId}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        onRequestDelete={(task) => setConfirmState({ type: 'delete_task', task })}
      />

      <ProjectModal
        open={projectModalOpen}
        editingProject={editingProject}
        onClose={() => setProjectModalOpen(false)}
        onSave={handleSaveProject}
      />

      <ConfirmModal
        open={confirmState !== null}
        title={
          confirmState?.type === 'delete_task'
            ? 'Delete task?'
            : confirmState?.type === 'delete_project'
            ? 'Delete project?'
            : confirmState?.type === 'reset_sample'
            ? 'Reset to sample data?'
            : 'Clear all workspace data?'
        }
        description={
          confirmState?.type === 'delete_task'
            ? `This will permanently remove "${confirmState.task.title}" from local storage.`
            : confirmState?.type === 'delete_project'
            ? `This will delete "${confirmState.project.name}" and all ${
                taskCountsByProject[confirmState.project.id] ?? 0
              } tasks inside it. Consider archiving instead if you want to keep history.`
            : confirmState?.type === 'reset_sample'
            ? 'This replaces your current local projects, tasks, and saved reports with the default starter dataset.'
            : 'This deletes all projects, tasks, and saved reports from this browser. Export a JSON backup first if you may need them later.'
        }
        confirmLabel={
          confirmState?.type === 'reset_sample'
            ? 'Reset Data'
            : confirmState?.type === 'clear_all'
            ? 'Clear Everything'
            : 'Delete'
        }
        destructive={confirmState?.type !== 'reset_sample'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
