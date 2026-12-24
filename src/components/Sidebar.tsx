import {
  CheckSquare,
  Download,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import type { NavSection, Project } from '../types';
import { PROJECT_COLOR_STYLES } from '../types';
import type { ThemeMode } from '../hooks/useTheme';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  projects: Project[];
  taskCountsByProject: Record<string, number>;
  selectedProjectId: string;
  onOpenProject: (projectId: string) => void;
  onNewProject: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isOnline: boolean;
  isInstallable: boolean;
  onInstallPWA: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  blockedCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'report', label: 'Friday Report', icon: FileText },
  { id: 'settings', label: 'Settings & Backup', icon: Settings },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  projects,
  taskCountsByProject,
  selectedProjectId,
  onOpenProject,
  onNewProject,
  theme,
  onToggleTheme,
  isOnline,
  isInstallable,
  onInstallPWA,
  mobileOpen,
  onCloseMobile,
  blockedCount,
}: SidebarProps) {
  const activeProjects = projects.filter((p) => !p.archived);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 dark:bg-[#111827] dark:border-slate-800">
      {/* Wordmark */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onSelectNav('overview');
            onCloseMobile();
          }}
          aria-label="daymark. by TekPreneur"
          className="flex items-center gap-2.5 text-left focus-ring rounded-md"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-900 dark:bg-blue-600"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <rect x="4" y="6" width="16" height="2.4" rx="1.2" fill="#FFFFFF" />
              <rect x="4" y="10.8" width="11" height="2.4" rx="1.2" fill="#93C5FD" />
              <rect x="4" y="15.6" width="7" height="2.4" rx="1.2" fill="#CBD5E1" />
              <path
                d="M14.5 16.5L16.3 18.3L19.8 14.2"
                stroke="#34D399"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap leading-tight">
              daymark.
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap leading-tight">
              by TekPreneur
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 focus-ring"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-ring ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'tasks' && blockedCount > 0 && (
                  <span
                    className="font-mono text-xs tabular-nums text-red-700 dark:text-red-400"
                    title={`${blockedCount} blocked`}
                  >
                    {blockedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Projects quick jump */}
        <div className="mt-7 pt-5 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Active Projects
            </span>
            <button
              type="button"
              onClick={() => {
                onNewProject();
                onCloseMobile();
              }}
              aria-label="Create new project"
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 focus-ring"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeProjects.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
              No active projects yet.
            </p>
          ) : (
            <div className="space-y-0.5">
              {activeProjects.map((project) => {
                const count = taskCountsByProject[project.id] ?? 0;
                const isSelected = activeNav === 'tasks' && selectedProjectId === project.id;
                const style = PROJECT_COLOR_STYLES[project.color];
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      onOpenProject(project.id);
                      onCloseMobile();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-1.5 text-left text-sm transition-colors focus-ring ${
                      isSelected
                        ? 'bg-slate-100 text-slate-900 font-medium dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-sm ${style.dot}`}
                      />
                      <span className="truncate">{project.name}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Footer utility controls */}
      <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
        {!isOnline && (
          <div className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Working offline — saved locally</span>
          </div>
        )}

        {isInstallable && (
          <button
            type="button"
            onClick={onInstallPWA}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors focus-ring"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install Desktop App</span>
          </button>
        )}

        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Local storage active
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors focus-ring"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[268px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
