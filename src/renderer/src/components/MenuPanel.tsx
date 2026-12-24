import {
  Bookmark,
  Download,
  ExternalLink,
  FileText,
  History,
  KeyRound,
  Maximize2,
  Plus,
  Puzzle,
  RotateCcw,
  Settings,
  Terminal,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { InternalPageRoute } from '@shared/types';
import { useI18n } from '../i18nContext';

interface MenuPanelProps {
  canReopenClosedTab: boolean;
  zoomFactor: number;
  showBookmarksBar: boolean;
  onNewTab: () => void;
  onReopenClosedTab: () => void;
  onOpenInternal: (route: InternalPageRoute) => void;
  onOpenExtensionsStore: () => void;
  onToggleBookmarksBar: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onToggleFullscreen: () => void;
  onOpenDevTools: () => void;
  onClose: () => void;
}

export function MenuPanel({
  canReopenClosedTab,
  zoomFactor,
  showBookmarksBar,
  onNewTab,
  onReopenClosedTab,
  onOpenInternal,
  onOpenExtensionsStore,
  onToggleBookmarksBar,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onToggleFullscreen,
  onOpenDevTools,
  onClose,
}: MenuPanelProps) {
  const { t } = useI18n();
  const run = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div
      className="flex flex-1 items-start justify-end bg-slate-100/95 dark:bg-slate-950/95 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2 text-sm text-slate-900 dark:text-slate-100"
        role="menu"
        aria-label={t.menu}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => run(onNewTab)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Plus className="h-4 w-4 text-slate-500" />
            {t.newTab}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">Ctrl+T</span>
        </button>

        <button
          type="button"
          role="menuitem"
          disabled={!canReopenClosedTab}
          onClick={() => run(onReopenClosedTab)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <RotateCcw className="h-4 w-4 text-slate-500" />
            {t.reopenClosedTab}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">Ctrl+Shift+T</span>
        </button>

        <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" />

        <div className="flex items-center justify-between px-3 py-1.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{t.zoom}</span>
          <div className="flex items-center gap-1" dir="ltr">
            <button
              type="button"
              onClick={onZoomOut}
              aria-label={t.zoomOut}
              className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomReset}
              aria-label={t.zoomReset}
              className="min-w-[46px] h-7 rounded-md px-1.5 text-xs font-medium tabular-nums hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {Math.round(zoomFactor * 100)}%
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              aria-label={t.zoomIn}
              className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(onToggleFullscreen)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Maximize2 className="h-4 w-4 text-slate-500" />
            {t.fullscreen}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">F11</span>
        </button>

        <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" />

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('bookmarks'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Bookmark className="h-4 w-4 text-slate-500" />
            {t.bookmarks}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(onToggleBookmarksBar)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="ps-6 text-xs text-slate-600 dark:text-slate-400">
            {showBookmarksBar ? t.hideBookmarksBar : t.showBookmarksBar}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">Ctrl+Shift+B</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('history'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <History className="h-4 w-4 text-slate-500" />
            {t.history}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">Ctrl+H</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('downloads'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Download className="h-4 w-4 text-slate-500" />
            {t.downloads}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">Ctrl+J</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('passwords'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-slate-500" />
            {t.passwords}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('clear-data'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Trash2 className="h-4 w-4 text-slate-500" />
            {t.clearBrowsingData}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('extensions'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Puzzle className="h-4 w-4 text-slate-500" />
            {t.extensions}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(onOpenExtensionsStore)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <ExternalLink className="h-4 w-4 text-slate-500" />
            {t.getExtensions}
          </span>
        </button>

        <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" />

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('settings'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Settings className="h-4 w-4 text-slate-500" />
            {t.settings}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(() => onOpenInternal('licenses'))}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-slate-500" />
            {t.licenses}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => run(onOpenDevTools)}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Terminal className="h-4 w-4 text-slate-500" />
            {t.devTools}
          </span>
          <span className="text-xs text-slate-500" dir="ltr">F12</span>
        </button>
      </div>
    </div>
  );
}
