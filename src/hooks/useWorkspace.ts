import { useCallback, useEffect, useRef, useState } from 'react';
import { createSeedData } from '../data/seed';
import { loadWorkspace, saveWorkspace, type StorageBackend } from '../db/storage';
import type {
  Project,
  SavedReport,
  Task,
  TaskStatus,
  WorkspaceData,
  WorkspaceSettings,
} from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { normalizeProgressForStatus } from '../utils/metrics';
import { generateTaskImpact } from '../utils/impact';
import { getTodayString } from '../utils/dates';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export interface ProjectInput {
  name: string;
  description: string;
  color: Project['color'];
  clientOrTeam: string;
  targetDate: string;
}

export interface TaskInput {
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: Task['priority'];
  dueDate: string;
  plannedStartDate?: string;
  plannedEndDate?: string;
  actualStartDate?: string;
  actualEndDate?: string;
  progress: number;
  notes: string;
  impact?: string;
}

export function useWorkspace() {
  const [loading, setLoading] = useState(true);
  const [storageBackend, setStorageBackend] = useState<StorageBackend>('indexeddb');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const hydratedRef = useRef(false);

  // Initial load from IndexedDB / localStorage
  useEffect(() => {
    let active = true;
    loadWorkspace().then(({ data, backend }) => {
      if (!active) return;
      setStorageBackend(backend);
      if (data) {
        setProjects(data.projects);
        setTasks(data.tasks);
        setReports(data.reports);
        setSettings(data.settings);
      } else {
        const seed = createSeedData();
        setProjects(seed.projects);
        setTasks(seed.tasks);
        setReports(seed.reports);
        setSettings(seed.settings);
      }
      hydratedRef.current = true;
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist every change automatically after initial hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    const nowIso = new Date().toISOString();
    const payload: WorkspaceData = {
      version: 1,
      exportedAt: nowIso,
      projects,
      tasks,
      reports,
      settings,
    };
    const timer = window.setTimeout(() => {
      saveWorkspace(payload).then((backend) => {
        setStorageBackend(backend);
        setLastSavedAt(nowIso);
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [projects, tasks, reports, settings]);

  const addProject = useCallback((input: ProjectInput): Project => {
    const nowIso = new Date().toISOString();
    const project: Project = {
      id: createId('proj'),
      name: input.name.trim(),
      description: input.description.trim(),
      color: input.color,
      clientOrTeam: input.clientOrTeam.trim(),
      targetDate: input.targetDate,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setProjects((prev) => [project, ...prev]);
    return project;
  }, []);

  const updateProject = useCallback((id: string, input: Partial<ProjectInput> & { archived?: boolean }) => {
    const nowIso = new Date().toISOString();
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...(input.name !== undefined ? { name: input.name.trim() } : {}),
              ...(input.description !== undefined ? { description: input.description.trim() } : {}),
              ...(input.color !== undefined ? { color: input.color } : {}),
              ...(input.clientOrTeam !== undefined ? { clientOrTeam: input.clientOrTeam.trim() } : {}),
              ...(input.targetDate !== undefined ? { targetDate: input.targetDate } : {}),
              ...(input.archived !== undefined ? { archived: input.archived } : {}),
              updatedAt: nowIso,
            }
          : p
      )
    );
  }, []);

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setTasks((prev) => prev.filter((t) => t.projectId !== id));
  }, []);

  const addTask = useCallback(
    (input: TaskInput): Task => {
      const nowIso = new Date().toISOString();
      const today = getTodayString();
      const normalizedProgress = normalizeProgressForStatus(input.status, input.progress);
      const plannedEndDate = input.plannedEndDate !== undefined ? input.plannedEndDate : input.dueDate;
      const plannedStartDate = input.plannedStartDate ?? '';
      const actualStartDate =
        input.actualStartDate !== undefined && input.actualStartDate !== ''
          ? input.actualStartDate
          : input.status === 'in_progress'
          ? today
          : '';
      const actualEndDate =
        input.actualEndDate !== undefined && input.actualEndDate !== ''
          ? input.actualEndDate
          : input.status === 'completed'
          ? today
          : '';
      const project = projects.find((p) => p.id === input.projectId);
      const rawImpact = input.impact?.trim() ?? '';
      const impact =
        rawImpact ||
        generateTaskImpact(
          {
            title: input.title,
            status: input.status,
            priority: input.priority,
            progress: normalizedProgress,
            dueDate: plannedEndDate,
            plannedEndDate,
            actualEndDate,
            notes: input.notes,
          },
          project,
          today
        );
      const task: Task = {
        id: createId('task'),
        projectId: input.projectId,
        title: input.title.trim(),
        status: input.status,
        priority: input.priority,
        dueDate: plannedEndDate,
        plannedStartDate,
        plannedEndDate,
        actualStartDate,
        actualEndDate,
        progress: normalizedProgress,
        notes: input.notes.trim(),
        impact,
        createdAt: nowIso,
        updatedAt: nowIso,
        completedAt: input.status === 'completed' ? nowIso : null,
      };
      setTasks((prev) => [task, ...prev]);
      return task;
    },
    [projects]
  );

  const updateTask = useCallback((id: string, patch: Partial<TaskInput>) => {
    const nowIso = new Date().toISOString();
    const today = getTodayString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextStatus = patch.status ?? t.status;
        const rawProgress = patch.progress !== undefined ? patch.progress : t.progress;
        const nextProgress = normalizeProgressForStatus(nextStatus, rawProgress);
        const completedAt =
          nextStatus === 'completed' ? t.completedAt ?? nowIso : null;
        const nextPlannedEndDate =
          patch.plannedEndDate !== undefined
            ? patch.plannedEndDate
            : patch.dueDate !== undefined
            ? patch.dueDate
            : t.plannedEndDate || t.dueDate;
        const nextPlannedStartDate =
          patch.plannedStartDate !== undefined ? patch.plannedStartDate : t.plannedStartDate;
        let nextActualStartDate =
          patch.actualStartDate !== undefined ? patch.actualStartDate : t.actualStartDate;
        if (
          patch.actualStartDate === undefined &&
          patch.status === 'in_progress' &&
          !nextActualStartDate
        ) {
          nextActualStartDate = today;
        }
        let nextActualEndDate =
          patch.actualEndDate !== undefined ? patch.actualEndDate : t.actualEndDate;
        if (
          patch.actualEndDate === undefined &&
          patch.status === 'completed' &&
          !nextActualEndDate
        ) {
          nextActualEndDate = today;
        }
        return {
          ...t,
          projectId: patch.projectId ?? t.projectId,
          title: patch.title !== undefined ? patch.title.trim() : t.title,
          status: nextStatus,
          priority: patch.priority ?? t.priority,
          dueDate: nextPlannedEndDate,
          plannedStartDate: nextPlannedStartDate,
          plannedEndDate: nextPlannedEndDate,
          actualStartDate: nextActualStartDate,
          actualEndDate: nextActualEndDate,
          progress: nextProgress,
          notes: patch.notes !== undefined ? patch.notes.trim() : t.notes,
          impact: patch.impact !== undefined ? patch.impact.trim() : t.impact,
          updatedAt: nowIso,
          completedAt,
        };
      })
    );
  }, []);

  const generateAllImpacts = useCallback(
    (onlyMissing = true) => {
      const today = getTodayString();
      const nowIso = new Date().toISOString();
      const projectMap = new Map(projects.map((p) => [p.id, p]));
      setTasks((prev) =>
        prev.map((t) => {
          if (onlyMissing && t.impact.trim()) return t;
          return {
            ...t,
            impact: generateTaskImpact(t, projectMap.get(t.projectId), today),
            updatedAt: nowIso,
          };
        })
      );
    },
    [projects]
  );

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const saveReportSnapshot = useCallback(
    (snapshot: Omit<SavedReport, 'id' | 'createdAt'>): SavedReport => {
      const saved: SavedReport = {
        ...snapshot,
        id: createId('rpt'),
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [saved, ...prev]);
      return saved;
    },
    []
  );

  const deleteReportSnapshot = useCallback((id: string) => {
    setReports((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<WorkspaceSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const replaceWorkspaceData = useCallback((data: WorkspaceData) => {
    setProjects(data.projects);
    setTasks(data.tasks);
    setReports(data.reports);
    setSettings(data.settings);
  }, []);

  const resetToSampleData = useCallback(() => {
    const seed = createSeedData();
    setProjects(seed.projects);
    setTasks(seed.tasks);
    setReports([]);
    setSettings(seed.settings);
  }, []);

  const clearAllData = useCallback(() => {
    setProjects([]);
    setTasks([]);
    setReports([]);
  }, []);

  return {
    loading,
    storageBackend,
    lastSavedAt,
    projects,
    tasks,
    reports,
    settings,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    generateAllImpacts,
    deleteTask,
    saveReportSnapshot,
    deleteReportSnapshot,
    updateSettings,
    replaceWorkspaceData,
    resetToSampleData,
    clearAllData,
  };
}
