import { Minus, Plus, RotateCcw, Square, Copy, X } from 'lucide-react';
import type { TabInfo } from '@shared/types';
import { useI18n } from '../i18nContext';

interface TabBarProps {
  tabs: TabInfo[];
  activeTabId: string | null;
  canReopenClosedTab: boolean;
  isMaximized: boolean;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onReopenClosedTab: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onCloseWindow: () => void;
}

export function TabBar({
  tabs,
  activeTabId,
  canReopenClosedTab,
  isMaximized,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onReopenClosedTab,
  onMinimize,
  onToggleMaximize,
  onCloseWindow,
}: TabBarProps) {
  const { t } = useI18n();
  return (
    <div className="drag-region flex h-10 items-center justify-between bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80 ps-2">
      <div className="no-drag flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pe-2">
        <span className="shrink-0 px-2 text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          aiotube
        </span>

        <div className="flex min-w-0 flex-1 items-center gap-1" role="tablist" aria-label="Browser tabs">
          {tabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                role="tab"
                aria-selected={active}
                className={`group flex h-8 max-w-[220px] min-w-[110px] flex-1 items-center gap-1.5 rounded-t-md px-2.5 text-xs transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-b-0 border-slate-200 dark:border-slate-800'
                    : 'bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left whitespace-nowrap cursor-pointer"
                  title={tab.title || tab.url}
                >
                  {tab.isLoading ? (
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600 border-t-rose-600 animate-spin"
                      aria-hidden="true"
                    />
                  ) : tab.favicon ? (
                    <img
                      src={tab.favicon}
                      alt=""
                      className="h-3.5 w-3.5 shrink-0 rounded-sm object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm bg-rose-600/80"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate font-medium">
                    {tab.title || t.newTab}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  aria-label={`${t.closeTab} ${tab.title || t.newTab}`}
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNewTab}
          aria-label={t.newTab}
          title={`${t.newTab} (Ctrl+T)`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>

        {canReopenClosedTab && (
          <button
            type="button"
            onClick={onReopenClosedTab}
            aria-label={t.reopenClosedTab}
            title={`${t.reopenClosedTab} (Ctrl+Shift+T)`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="no-drag flex h-full shrink-0 items-center">
        <button
          type="button"
          onClick={onMinimize}
          aria-label={t.minimize}
          className="flex h-full w-11 items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleMaximize}
          aria-label={isMaximized ? t.restore : t.maximize}
          className="flex h-full w-11 items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
        >
          {isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
        </button>
        <button
          type="button"
          onClick={onCloseWindow}
          aria-label={t.closeWindow}
          className="flex h-full w-11 items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-rose-600 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
