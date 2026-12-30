import type { Project, SavedReport, WorkspaceData, WorkspaceSettings, Task } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { generateTaskImpact } from '../utils/impact';

import { isoToLocalDateString } from '../utils/dates';

const DB_NAME = 'CadenceTrackerDB';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const SNAPSHOT_KEY = 'state';
const LS_FALLBACK_KEY = 'cadence_workspace_v1';

export type StorageBackend = 'indexeddb' | 'localstorage';

function hydrateWorkspaceData(raw: WorkspaceData): WorkspaceData {
  const projects = (raw.projects as Project[]) ?? [];
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const rawSettings = { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) };

  // Seamless migration from initial placeholder role to the updated default "Analyst"
  const settings: WorkspaceSettings = {
    ...rawSettings,
    senderRole:
      rawSettings.senderRole === 'Project Coordinator' ? 'Analyst' : rawSettings.senderRole,
  };

  // Seamless migration ensuring older stored tasks gain schedule dates and impact automatically
  const tasks: Task[] = ((raw.tasks as Task[]) ?? []).map((task) => {
    const plannedEndDate = task.plannedEndDate || task.dueDate || '';
    const plannedStartDate = typeof task.plannedStartDate === 'string' ? task.plannedStartDate : '';
    const actualStartDate = typeof task.actualStartDate === 'string' ? task.actualStartDate : '';
    const actualEndDate =
      typeof task.actualEndDate === 'string' && task.actualEndDate
        ? task.actualEndDate
        : task.status === 'completed' && task.completedAt
        ? isoToLocalDateString(task.completedAt)
        : '';
    const nextTask: Task = {
      ...task,
      dueDate: plannedEndDate,
      plannedStartDate,
      plannedEndDate,
      actualStartDate,
      actualEndDate,
    };
    if (typeof nextTask.impact === 'string' && nextTask.impact.trim()) {
      return nextTask;
    }
    return {
      ...nextTask,
      impact: generateTaskImpact(nextTask, projectMap.get(nextTask.projectId)),
    };
  });

  return {
    version: 1,
    exportedAt: raw.exportedAt ?? new Date().toISOString(),
    projects,
    tasks,
    reports: Array.isArray(raw.reports) ? (raw.reports as SavedReport[]) : [],
    settings,
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readFromLocalStorage(): WorkspaceData | null {
  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkspaceData;
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) return null;
    return hydrateWorkspaceData(parsed);
  } catch {
    return null;
  }
}

function writeToLocalStorage(data: WorkspaceData): void {
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in restricted private browsing modes
  }
}

export async function loadWorkspace(): Promise<{
  data: WorkspaceData | null;
  backend: StorageBackend;
}> {
  try {
    const db = await openDatabase();
    const record = await new Promise<WorkspaceData | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve(req.result as WorkspaceData | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record && Array.isArray(record.projects) && Array.isArray(record.tasks)) {
      return {
        data: hydrateWorkspaceData(record),
        backend: 'indexeddb',
      };
    }
    const fallback = readFromLocalStorage();
    return { data: fallback, backend: 'indexeddb' };
  } catch {
    return { data: readFromLocalStorage(), backend: 'localstorage' };
  }
}

export async function saveWorkspace(data: WorkspaceData): Promise<StorageBackend> {
  // Always mirror to localStorage as an instant backup for rapid reloads
  writeToLocalStorage(data);

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
    return 'indexeddb';
  } catch {
    return 'localstorage';
  }
}
