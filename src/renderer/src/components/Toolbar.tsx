import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Download,
  Home,
  Lock,
  Menu,
  Network,
  RotateCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Square,
  Star,
} from 'lucide-react';
import type { AioCleanState } from '@shared/adblock';
import type { AioNetState } from '@shared/aionet';
import type { Bookmark as BookmarkItem, TabInfo } from '@shared/types';
import { formatUrlForDisplay } from '@shared/url';
import { useI18n } from '../i18nContext';

interface ToolbarProps {
  activeTab: TabInfo | null;
  bookmarks: BookmarkItem[];
  hasActiveDownload: boolean;
  menuOpen: boolean;
  aioNet: AioNetState;
  aioClean: AioCleanState;
  addressInputRef: React.RefObject<HTMLInputElement | null>;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onStop: () => void;
  onHome: () => void;
  onNavigate: (input: string) => void;
  onToggleBookmark: () => void;
  onToggleAioNet: () => void;
  onToggleAioClean: () => void;
  onOpenDownloads: () => void;
  onOpenBookmarks: () => void;
  onToggleMenu: () => void;
}

export function Toolbar({
  activeTab,
  bookmarks,
  hasActiveDownload,
  menuOpen,
  aioNet,
  aioClean,
  addressInputRef,
  onBack,
  onForward,
  onReload,
  onStop,
  onHome,
  onNavigate,
  onToggleBookmark,
  onToggleAioNet,
  onToggleAioClean,
  onOpenDownloads,
  onOpenBookmarks,
  onToggleMenu,
}: ToolbarProps) {
  const { t, dir } = useI18n();
  const [addressValue, setAddressValue] = useState('');
  const isEditingRef = useRef(false);

  useEffect(() => {
    if (!isEditingRef.current) {
      setAddressValue(formatUrlForDisplay(activeTab?.url ?? ''));
    }
  }, [activeTab?.id, activeTab?.url]);

  const isBookmarked = Boolean(
    activeTab && bookmarks.some((b) => b.url === activeTab.url)
  );
  const isHttps = Boolean(activeTab?.url.startsWith('https://'));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = addressValue.trim();
    if (!trimmed) return;
    isEditingRef.current = false;
    addressInputRef.current?.blur();
    onNavigate(trimmed);
  };

  return (
    <div className="flex h-11 items-center gap-1.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-2">
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={onBack}
          disabled={!activeTab?.canGoBack}
          aria-label={t.back}
          title={`${t.back} (Alt+Left)`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
        >
          {dir === 'rtl' ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onForward}
          disabled={!activeTab?.canGoForward}
          aria-label={t.forward}
          title={`${t.forward} (Alt+Right)`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
        >
          {dir === 'rtl' ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={activeTab?.isLoading ? onStop : onReload}
          aria-label={activeTab?.isLoading ? t.stop : t.reload}
          title={activeTab?.isLoading ? t.stop : `${t.reload} (Ctrl+R)`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {activeTab?.isLoading ? (
            <Square className="h-3.5 w-3.5" />
          ) : (
            <RotateCw className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          onClick={onHome}
          aria-label={t.home}
          title={`${t.home} (YouTube)`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center">
        <div className="flex h-8 w-full items-center gap-2 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 px-2.5 focus-within:border-rose-600">
          {isHttps ? (
            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          )}
          <input
            ref={addressInputRef}
            type="text"
            dir="ltr"
            value={addressValue}
            onChange={(e) => setAddressValue(e.target.value)}
            onFocus={(e) => {
              isEditingRef.current = true;
              e.currentTarget.select();
            }}
            onBlur={() => {
              isEditingRef.current = false;
              setAddressValue(formatUrlForDisplay(activeTab?.url ?? ''));
            }}
            placeholder={t.addressPlaceholder}
            aria-label={t.addressLabel}
            className="selectable w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none text-left"
          />
          {activeTab && !activeTab.isInternal && (
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-label={isBookmarked ? t.bookmarkRemove : t.bookmarkAdd}
              title={isBookmarked ? t.bookmarkRemove : t.bookmarkAdd}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer ${
                isBookmarked ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              <Star className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      </form>

      <div className="flex shrink-0 items-center gap-0.5">
        {activeTab && Math.abs(activeTab.zoomFactor - 1) > 0.01 && (
          <span className="px-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {Math.round(activeTab.zoomFactor * 100)}%
          </span>
        )}
        <button
          type="button"
          onClick={onToggleAioNet}
          aria-pressed={aioNet.enabled && aioNet.status !== 'disabled'}
          aria-label={t.aioNetLabel}
          title={
            aioNet.status === 'ready'
              ? `${t.aioNetOn} (127.0.0.1:${aioNet.port})`
              : aioNet.status === 'failed'
                ? `${t.aioNetLabel}: ${t.aioNetFailed}`
                : aioNet.status === 'starting'
                  ? `${t.aioNetLabel}: ${t.aioNetStarting}`
                  : `${t.aioNetLabel}: ${t.aioNetOff}`
          }
          className={`flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            aioNet.status === 'ready'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
              : aioNet.status === 'failed'
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Network className="h-3.5 w-3.5 shrink-0" />
          <span dir="ltr">{t.aioNetLabel}</span>
        </button>
        <button
          type="button"
          onClick={onToggleAioClean}
          aria-pressed={aioClean.enabled}
          aria-label={t.aioCleanLabel}
          title={aioClean.enabled ? t.aioCleanOn : t.aioCleanOff}
          className={`flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            aioClean.enabled
              ? 'text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              : 'text-slate-500 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {aioClean.enabled ? (
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <ShieldOff className="h-3.5 w-3.5 shrink-0" />
          )}
          <span dir="ltr">{t.aioCleanLabel}</span>
        </button>
        <div
          dir="ltr"
          className="flex items-center shrink-0 empty:hidden"
          aria-label={t.extensions}
        >
          <browser-action-list partition="persist:aiotube" />
        </div>
        <button
          type="button"
          onClick={onOpenBookmarks}
          aria-label={t.bookmarks}
          title={t.bookmarks}
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Bookmark className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onOpenDownloads}
          aria-label={t.downloads}
          title={`${t.downloads} (Ctrl+J)`}
          className={`flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
            hasActiveDownload
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        >
          <Download className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleMenu}
          aria-label={t.menu}
          aria-expanded={menuOpen}
          title={t.menu}
          className={`flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
            menuOpen
              ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
