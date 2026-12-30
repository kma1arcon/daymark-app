import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Mail,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  Project,
  ReportOptions,
  ReportTone,
  SavedReport,
  Task,
  WorkspaceSettings,
} from '../types';
import {
  formatDateTimeReadable,
  getWorkweekBounds,
  shiftWorkweek,
} from '../utils/dates';
import {
  buildEmlFileContent,
  buildMailtoHref,
  compileWeeklyReport,
  describeReportFriday,
} from '../utils/report';
import { buildPerformanceEvalSummary } from '../utils/impact';

interface ReportViewProps {
  projects: Project[];
  tasks: Task[];
  reports: SavedReport[];
  settings: WorkspaceSettings;
  todayStr: string;
  onSaveSnapshot: (snapshot: Omit<SavedReport, 'id' | 'createdAt'>) => void;
  onDeleteSnapshot: (id: string) => void;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
}

function triggerTextDownload(filename: string, content: string, mimeType: string) {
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

export function ReportView({
  projects,
  tasks,
  reports,
  settings,
  todayStr,
  onSaveSnapshot,
  onDeleteSnapshot,
  onUpdateSettings,
}: ReportViewProps) {
  const initialBounds = getWorkweekBounds(todayStr);
  const activeProjects = useMemo(() => projects.filter((p) => !p.archived), [projects]);

  const [options, setOptions] = useState<ReportOptions>({
    weekStart: initialBounds.weekStart,
    weekEnd: initialBounds.weekEnd,
    upcomingEnd: initialBounds.upcomingEnd,
    projectIds: [],
    includeCompleted: true,
    includeInProgress: true,
    includeBlocked: true,
    includeUpcoming: true,
    includeNotes: true,
    includeImpact: true,
    includeProgress: true,
    includeDueDates: true,
    includePriority: true,
    groupByProject: true,
    tone: settings.defaultTone,
    recipientName: settings.recipientName || 'Ms. Thess',
    recipientEmail: settings.recipientEmail || '',
    senderName: settings.senderName || 'Team Member',
    senderRole: settings.senderRole || '',
    introNote: '',
    closingNote: '',
  });

  // Sync recipient/sender defaults if user updated them in Settings
  useEffect(() => {
    setOptions((prev) => ({
      ...prev,
      recipientName: settings.recipientName || prev.recipientName,
      recipientEmail: settings.recipientEmail,
      senderName: settings.senderName || prev.senderName,
      senderRole: settings.senderRole,
    }));
  }, [settings.recipientName, settings.recipientEmail, settings.senderName, settings.senderRole]);

  const [previewTab, setPreviewTab] = useState<'formatted' | 'editable' | 'impact'>('formatted');
  const [customSubject, setCustomSubject] = useState<string | null>(null);
  const [customBody, setCustomBody] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const compiled = useMemo(
    () => compileWeeklyReport(projects, tasks, options),
    [projects, tasks, options]
  );

  const evalSummary = useMemo(
    () =>
      buildPerformanceEvalSummary(projects, tasks, {
        senderName: options.senderName,
        senderRole: options.senderRole,
        periodLabel: compiled.periodLabel,
        includeActiveProjectsOnly: true,
      }),
    [projects, tasks, options.senderName, options.senderRole, compiled.periodLabel]
  );

  const effectiveSubject = customSubject ?? compiled.subject;
  const effectiveBody = customBody ?? compiled.plainText;
  const hasManualEdits = customSubject !== null || customBody !== null;

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  const copyPlainText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      markCopied(key);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      markCopied(key);
    }
  };

  const copyRichHtml = async () => {
    if (hasManualEdits) {
      await copyPlainText('html', effectiveBody);
      return;
    }
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          'text/html': new Blob([compiled.html], { type: 'text/html' }),
          'text/plain': new Blob([compiled.plainText], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
        markCopied('html');
        return;
      }
    } catch {
      // Fallback to plain text
    }
    await copyPlainText('html', compiled.plainText);
  };

  const handleShiftWeek = (deltaWeeks: number) => {
    const shifted = shiftWorkweek(options.weekStart, deltaWeeks);
    setOptions((prev) => ({
      ...prev,
      weekStart: shifted.weekStart,
      weekEnd: shifted.weekEnd,
      upcomingEnd: shifted.upcomingEnd,
    }));
    setCustomSubject(null);
    setCustomBody(null);
  };

  const handleToggleProject = (projectId: string) => {
    setOptions((prev) => {
      const current = prev.projectIds;
      const exists = current.includes(projectId);
      const next = exists ? current.filter((id) => id !== projectId) : [...current, projectId];
      return { ...prev, projectIds: next };
    });
    setCustomSubject(null);
    setCustomBody(null);
  };

  const handleSaveDraft = () => {
    onSaveSnapshot({
      weekStart: options.weekStart,
      weekEnd: options.weekEnd,
      subject: effectiveSubject,
      recipientName: options.recipientName.trim() || 'Ms. Thess',
      recipientEmail: options.recipientEmail.trim(),
      bodyText: effectiveBody,
      counts: compiled.counts,
    });
    // Persist latest recipient/sender info for convenience
    onUpdateSettings({
      recipientName: options.recipientName.trim() || 'Ms. Thess',
      recipientEmail: options.recipientEmail.trim(),
      senderName: options.senderName.trim() || 'Team Member',
      senderRole: options.senderRole.trim(),
      defaultTone: options.tone,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleLoadSnapshot = (snapshot: SavedReport) => {
    setCustomSubject(snapshot.subject);
    setCustomBody(snapshot.bodyText);
    setPreviewTab('editable');
  };

  const mailtoHref = buildMailtoHref(
    options.recipientEmail,
    effectiveSubject,
    effectiveBody
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Target send date: {describeReportFriday(options.weekEnd)}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Friday Weekly Report
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Automatically compiles completed, in-progress, blocked, and upcoming tasks addressed to{' '}
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {options.recipientName.trim() || 'Ms. Thess'}
            </span>
            .
          </p>
        </div>

        {/* Period stepper */}
        <div className="inline-flex items-center rounded-md border border-slate-300 bg-white dark:border-slate-700 dark:bg-[#111827] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleShiftWeek(-1)}
            aria-label="Previous workweek"
            className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 rounded-l-md focus-ring"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-3 font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {compiled.periodLabel}
          </span>
          <button
            type="button"
            onClick={() => handleShiftWeek(1)}
            aria-label="Next workweek"
            className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 rounded-r-md focus-ring"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main 2-column workspace: Configuration | Live Email Preview & Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Configuration Controls */}
        <div className="xl:col-span-4 space-y-5 rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recipient &amp; Sender
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
              <div>
                <label
                  htmlFor="rpt-recipient-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Boss / Recipient Name
                </label>
                <input
                  id="rpt-recipient-name"
                  type="text"
                  value={options.recipientName}
                  onChange={(e) => {
                    setOptions((prev) => ({ ...prev, recipientName: e.target.value }));
                    setCustomBody(null);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="rpt-recipient-email"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Recipient Email (optional)
                </label>
                <input
                  id="rpt-recipient-email"
                  type="email"
                  value={options.recipientEmail}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, recipientEmail: e.target.value }))
                  }
                  placeholder="ms.thess@company.com"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
              <div>
                <label
                  htmlFor="rpt-sender-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Your Name
                </label>
                <input
                  id="rpt-sender-name"
                  type="text"
                  value={options.senderName}
                  onChange={(e) => {
                    setOptions((prev) => ({ ...prev, senderName: e.target.value }));
                    setCustomBody(null);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="rpt-sender-role"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Your Role (optional)
                </label>
                <input
                  id="rpt-sender-role"
                  type="text"
                  value={options.senderRole}
                  onChange={(e) => {
                    setOptions((prev) => ({ ...prev, senderRole: e.target.value }));
                    setCustomBody(null);
                  }}
                  placeholder="Analyst"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Tone &amp; Date Window
            </h2>
            <div className="inline-flex w-full items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
              {(['warm', 'formal', 'concise'] as ReportTone[]).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => {
                    setOptions((prev) => ({ ...prev, tone }));
                    setCustomBody(null);
                  }}
                  className={`flex-1 rounded px-2 py-1.5 text-xs font-medium capitalize transition-colors focus-ring ${
                    options.tone === tone
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="rpt-start"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Week Start
                </label>
                <input
                  id="rpt-start"
                  type="date"
                  value={options.weekStart}
                  onChange={(e) => {
                    setOptions((prev) => ({ ...prev, weekStart: e.target.value }));
                    setCustomSubject(null);
                    setCustomBody(null);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="rpt-end"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Report Friday
                </label>
                <input
                  id="rpt-end"
                  type="date"
                  value={options.weekEnd}
                  onChange={(e) => {
                    setOptions((prev) => ({ ...prev, weekEnd: e.target.value }));
                    setCustomSubject(null);
                    setCustomBody(null);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="rpt-upcoming-end"
                className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Include Upcoming Tasks Through
              </label>
              <input
                id="rpt-upcoming-end"
                type="date"
                value={options.upcomingEnd}
                onChange={(e) => {
                  setOptions((prev) => ({ ...prev, upcomingEnd: e.target.value }));
                  setCustomBody(null);
                }}
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Project scope */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Projects Included
              </h2>
              {options.projectIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setOptions((prev) => ({ ...prev, projectIds: [] }));
                    setCustomSubject(null);
                    setCustomBody(null);
                  }}
                  className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400 focus-ring rounded"
                >
                  Select all
                </button>
              )}
            </div>
            {activeProjects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No active projects.</p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {activeProjects.map((proj) => {
                  const checked =
                    options.projectIds.length === 0 || options.projectIds.includes(proj.id);
                  return (
                    <label
                      key={proj.id}
                      className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          if (options.projectIds.length === 0) {
                            // Unchecking one from "all" selects the rest
                            setOptions((prev) => ({
                              ...prev,
                              projectIds: activeProjects
                                .filter((p) => p.id !== proj.id)
                                .map((p) => p.id),
                            }));
                            setCustomSubject(null);
                            setCustomBody(null);
                          } else {
                            handleToggleProject(proj.id);
                          }
                        }}
                        className="rounded border-slate-300 accent-blue-600 dark:border-slate-600"
                      />
                      <span className="truncate">{proj.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section & detail toggles */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Include in Email
            </h2>
            <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs text-slate-700 dark:text-slate-300">
              {[
                { key: 'includeCompleted', label: `Completed (${compiled.counts.completed})` },
                { key: 'includeInProgress', label: `In Progress (${compiled.counts.inProgress})` },
                { key: 'includeBlocked', label: `Blocked (${compiled.counts.blocked})` },
                { key: 'includeUpcoming', label: `Upcoming (${compiled.counts.upcoming})` },
                { key: 'groupByProject', label: 'Group by project' },
                { key: 'includeNotes', label: 'Task notes' },
                { key: 'includeImpact', label: 'Impact statements' },
                { key: 'includeProgress', label: 'Progress %' },
                { key: 'includeDueDates', label: 'Schedule dates' },
                { key: 'includePriority', label: 'Priority' },
              ].map((item) => (
                <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(options[item.key as keyof ReportOptions])}
                    onChange={(e) => {
                      setOptions((prev) => ({ ...prev, [item.key]: e.target.checked }));
                      setCustomBody(null);
                    }}
                    className="rounded border-slate-300 accent-blue-600 dark:border-slate-600"
                  />
                  <span className="tabular-nums">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Email preview / editor + export actions */}
        <div className="xl:col-span-8 space-y-5">
          <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827] overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewTab('formatted')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors focus-ring whitespace-nowrap ${
                    previewTab === 'formatted'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Formatted Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('editable')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors focus-ring whitespace-nowrap ${
                    previewTab === 'editable'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Edit Draft
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('impact')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors focus-ring whitespace-nowrap ${
                    previewTab === 'impact'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Impact Summary
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {previewTab !== 'impact' && hasManualEdits && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomSubject(null);
                      setCustomBody(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Regenerate</span>
                  </button>
                )}

                {previewTab === 'impact' ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        triggerTextDownload(
                          `impact-summary-${options.weekEnd}.txt`,
                          evalSummary,
                          'text/plain;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download .txt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyPlainText('impact', evalSummary)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors focus-ring whitespace-nowrap"
                    >
                      {copiedKey === 'impact' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === 'impact' ? 'Copied Summary' : 'Copy Impact Summary'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring whitespace-nowrap"
                    >
                      {savedNotice ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      )}
                      <span>{savedNotice ? 'Saved to History' : 'Save Draft'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyPlainText('body', effectiveBody)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors focus-ring whitespace-nowrap"
                    >
                      {copiedKey === 'body' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === 'body' ? 'Copied Text' : 'Copy Email'}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Email metadata header */}
            {previewTab !== 'impact' && (
              <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-900/40 text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-16 text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                    To
                  </span>
                  <span className="px-1.5 text-slate-900 dark:text-slate-100 font-medium truncate">
                    {compiled.recipientLine}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="rpt-subject"
                    className="w-16 text-slate-500 dark:text-slate-400 shrink-0 font-medium"
                  >
                    Subject
                  </label>
                  <input
                    id="rpt-subject"
                    type="text"
                    value={effectiveSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    className="flex-1 min-w-0 rounded border border-transparent bg-transparent px-1.5 py-0.5 text-xs font-medium text-slate-900 hover:border-slate-300 focus:border-blue-600 focus:bg-white focus:outline-none dark:text-slate-100 dark:hover:border-slate-700 dark:focus:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => copyPlainText('subject', effectiveSubject)}
                    className="shrink-0 text-[11px] font-medium text-blue-700 hover:underline dark:text-blue-400 focus-ring rounded whitespace-nowrap"
                  >
                    {copiedKey === 'subject' ? 'Copied' : 'Copy subject'}
                  </button>
                </div>
              </div>
            )}

            {/* Email Body: Formatted Preview, Editable Plain-Text, or Performance Impact Summary */}
            <div className="p-6">
              {previewTab === 'formatted' ? (
                hasManualEdits ? (
                  <div className="space-y-3">
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Showing your custom edited draft. Click Regenerate to rebuild from live tasks.
                    </p>
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200 max-w-2xl">
                      {effectiveBody}
                    </pre>
                  </div>
                ) : (
                  <div
                    className="max-w-2xl text-sm leading-relaxed text-slate-900 dark:text-slate-100 space-y-4"
                    dangerouslySetInnerHTML={{
                      __html: compiled.html
                        .replace(/color:#0F172A/g, 'color:inherit')
                        .replace(/color:#334155/g, 'color:inherit')
                        .replace(/color:#475569/g, 'opacity:0.78')
                        .replace(/color:#64748B/g, 'opacity:0.68')
                        .replace(/border-top:1px solid #E2E8F0/g, 'border-top:1px solid rgba(148,163,184,0.3)'),
                    }}
                  />
                )
              ) : previewTab === 'editable' ? (
                <div>
                  <label htmlFor="rpt-body-editor" className="sr-only">
                    Editable email draft
                  </label>
                  <textarea
                    id="rpt-body-editor"
                    rows={18}
                    value={effectiveBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-4 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Compiled from every active task&rsquo;s impact statement for performance evaluation reviews.
                  </p>
                  <pre className="whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50/70 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
                    {evalSummary}
                  </pre>
                </div>
              )}
            </div>

            {/* Secondary Export Actions Footer (email tabs only) */}
            {previewTab !== 'impact' && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/40">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={copyRichHtml}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring whitespace-nowrap"
                  >
                    {copiedKey === 'html' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'html' ? 'Copied Formatted' : 'Copy Rich HTML'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerTextDownload(
                        `weekly-report-${options.weekEnd}.txt`,
                        `Subject: ${effectiveSubject}\n\n${effectiveBody}`,
                        'text/plain;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download .txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerTextDownload(
                        `weekly-report-${options.weekEnd}.eml`,
                        buildEmlFileContent(options.recipientEmail, effectiveSubject, effectiveBody),
                        'message/rfc822;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download .eml</span>
                  </button>
                </div>

                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-950 focus-ring whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Open in Mail App</span>
                </a>
              </div>
            )}
          </div>

          {/* Saved Report History */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Saved Report History
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {reports.length} saved
              </span>
            </div>

            {reports.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click &ldquo;Save Draft&rdquo; above to keep a local archive of each Friday&rsquo;s sent email.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {reports.map((rpt) => (
                  <div
                    key={rpt.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => handleLoadSnapshot(rpt)}
                        className="text-left text-sm font-medium text-slate-900 hover:text-blue-700 dark:text-slate-100 dark:hover:text-blue-400 truncate block focus-ring rounded"
                      >
                        {rpt.subject}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>To {rpt.recipientName}</span>
                        <span aria-hidden="true">·</span>
                        <span>Saved {formatDateTimeReadable(rpt.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {rpt.counts.completed} done, {rpt.counts.inProgress} active, {rpt.counts.blocked} blocked
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadSnapshot(rpt)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => copyPlainText(`hist-${rpt.id}`, rpt.bodyText)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 focus-ring"
                      >
                        {copiedKey === `hist-${rpt.id}` ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(rpt.id)}
                        aria-label={`Delete saved report ${rpt.subject}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-400 focus-ring"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
