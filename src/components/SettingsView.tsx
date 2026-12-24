import { useRef, useState, type ChangeEvent } from 'react';
import { Check, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { Project, ReportTone, SavedReport, Task, WorkspaceData, WorkspaceSettings } from '../types';
import type { StorageBackend } from '../db/storage';
import { formatDateTimeReadable, getTodayString } from '../utils/dates';
import { parseWorkspaceBackup, tasksToCsv } from '../utils/csv';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsViewProps {
  projects: Project[];
  tasks: Task[];
  reports: SavedReport[];
  settings: WorkspaceSettings;
  storageBackend: StorageBackend;
  lastSavedAt: string | null;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
  onImportWorkspace: (data: WorkspaceData) => void;
  onRequestResetSample: () => void;
  onRequestClearAll: () => void;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsView({
  projects,
  tasks,
  reports,
  settings,
  storageBackend,
  lastSavedAt,
  onUpdateSettings,
  onImportWorkspace,
  onRequestResetSample,
  onRequestClearAll,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleExportJson = () => {
    const payload: WorkspaceData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      projects,
      tasks,
      reports,
      settings,
    };
    triggerDownload(
      `daymark-backup-${getTodayString()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const handleExportCsv = () => {
    const csv = tasksToCsv(projects, tasks);
    triggerDownload(`daymark-tasks-${getTodayString()}.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseWorkspaceBackup(content);
      if (!result.ok) {
        setImportStatus({ type: 'error', message: result.error });
        return;
      }
      onImportWorkspace(result.data);
      setImportStatus({
        type: 'success',
        message: `Imported ${result.data.projects.length} projects, ${result.data.tasks.length} tasks, and ${result.data.reports.length} saved reports.`,
      });
    };
    reader.onerror = () => {
      setImportStatus({ type: 'error', message: 'Failed to read the selected file.' });
    };
    reader.readAsText(file);
  };

  const flashSaved = () => {
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 1800);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings &amp; Backup
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your Friday report defaults, offline storage backups, and CSV exports.
        </p>
      </div>

      {/* Report Defaults */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Weekly Report Defaults
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pre-fills recipient and signature details whenever you open the Friday Report generator.
            </p>
          </div>
          {savedBanner && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="set-recipient-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Boss / Recipient Name
            </label>
            <input
              id="set-recipient-name"
              type="text"
              value={settings.recipientName}
              onChange={(e) => {
                onUpdateSettings({ recipientName: e.target.value });
                flashSaved();
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label
              htmlFor="set-recipient-email"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Boss / Recipient Email
            </label>
            <input
              id="set-recipient-email"
              type="email"
              value={settings.recipientEmail}
              onChange={(e) => {
                onUpdateSettings({ recipientEmail: e.target.value });
                flashSaved();
              }}
              placeholder="ms.thess@company.com"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
          <div>
            <label
              htmlFor="set-sender-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Your Name
            </label>
            <input
              id="set-sender-name"
              type="text"
              value={settings.senderName}
              onChange={(e) => {
                onUpdateSettings({ senderName: e.target.value });
                flashSaved();
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label
              htmlFor="set-sender-role"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Your Role / Title
            </label>
            <input
              id="set-sender-role"
              type="text"
              value={settings.senderRole}
              onChange={(e) => {
                onUpdateSettings({ senderRole: e.target.value });
                flashSaved();
              }}
              placeholder="Analyst"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="set-default-tone"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Default Email Tone
          </label>
          <select
            id="set-default-tone"
            value={settings.defaultTone}
            onChange={(e) => {
              onUpdateSettings({ defaultTone: e.target.value as ReportTone });
              flashSaved();
            }}
            className="w-full sm:w-56 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="warm">Warm &amp; Collaborative</option>
            <option value="formal">Formal Executive</option>
            <option value="concise">Concise Summary</option>
          </select>
        </div>
      </section>

      {/* Local Storage & Offline Backup */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Offline Data &amp; Backups
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            All projects, tasks, and saved Friday reports stay strictly in this browser using{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              {storageBackend === 'indexeddb' ? 'IndexedDB' : 'localStorage'}
            </strong>
            {lastSavedAt ? ` (last saved ${formatDateTimeReadable(lastSavedAt)})` : ''}. No backend or
            external account is required. Export a JSON backup periodically if you switch browsers or
            clear site data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
          <span>{projects.length} projects</span>
          <span aria-hidden="true">·</span>
          <span>{tasks.length} tasks</span>
          <span aria-hidden="true">·</span>
          <span>{reports.length} saved reports</span>
        </div>

        {importStatus && (
          <div
            role="status"
            className={`rounded-md border px-3 py-2 text-xs font-medium ${
              importStatus.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
            }`}
          >
            {importStatus.message}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors focus-ring"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors focus-ring"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Tasks CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors focus-ring"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import JSON backup file"
          />
        </div>

        {/* Install as standalone offline app */}
        {!isInstalled && (isInstallable || isIOS) && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Install as Standalone App
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Launch daymark. directly from your desktop or home screen even without internet.
              </p>
            </div>
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-ring"
              >
                Install App
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide((prev) => !prev)}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-ring"
              >
                How to Install on iOS
              </button>
            )}
          </div>
        )}

        {showIOSGuide && (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            In Safari, tap <strong>Share</strong>, then select <strong>Add to Home Screen</strong> to keep daymark. ready offline.
          </div>
        )}
      </section>

      {/* Quick Offline Usage Guide */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          How It Works Offline
        </h2>
        <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          <li>Create projects under <strong>Projects</strong> and record tasks with status, priority, due date, progress, notes, and performance impact statements.</li>
          <li>Every edit saves immediately inside your browser&rsquo;s local IndexedDB database with an automatic localStorage backup copy.</li>
          <li>On Fridays, open <strong>Friday Report</strong> to generate your email for Ms. Thess or open the <strong>Impact Summary</strong> tab for performance evaluation reviews.</li>
          <li>For long-term safekeeping or moving to another computer, use <strong>Export JSON Backup</strong> or <strong>Export Tasks CSV</strong> (includes task impact statements) above.</li>
        </ol>
        <p className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          daymark. by TekPreneur · Default role: Analyst · Offline-first local workspace
        </p>
      </section>

      {/* Reset / Clear */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Workspace Reset
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Restore the starter sample projects or start from a completely blank workspace. Both actions ask for confirmation first.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRequestResetSample}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Sample Data</span>
          </button>
          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/70 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40 focus-ring"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>
    </div>
  );
}
