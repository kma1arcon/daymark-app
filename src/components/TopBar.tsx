import { Menu, Plus } from 'lucide-react';
import type { NavSection } from '../types';

interface TopBarProps {
  activeNav: NavSection;
  breadcrumbDetail?: string;
  onOpenMobileMenu: () => void;
  onNewTask: () => void;
  onNewProject: () => void;
  hasProjects: boolean;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  projects: 'Projects',
  tasks: 'Tasks',
  report: 'Friday Report',
  settings: 'Settings & Backup',
};

export function TopBar({
  activeNav,
  breadcrumbDetail,
  onOpenMobileMenu,
  onNewTask,
  onNewProject,
  hasProjects,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0F172A]/95">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-md p-2 -ml-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white focus-ring shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0 text-sm">
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Workspace
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">
            /
          </span>
          <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
            {SECTION_TITLES[activeNav]}
          </span>
          {breadcrumbDetail && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600 hidden sm:inline">
                /
              </span>
              <span className="hidden sm:inline text-slate-600 dark:text-slate-300 truncate">
                {breadcrumbDetail}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {activeNav === 'projects' ? (
          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 focus-ring"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={hasProjects ? onNewTask : onNewProject}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 focus-ring"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{hasProjects ? 'New Task' : 'New Project'}</span>
          </button>
        )}
      </div>
    </header>
  );
}
