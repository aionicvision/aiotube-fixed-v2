import { FolderOpen, X } from 'lucide-react';
import type { DownloadItemInfo } from '@shared/types';
import { formatBytes } from '@shared/storageHelpers';
import { useI18n } from '../i18nContext';

interface DownloadsBarProps {
  downloads: DownloadItemInfo[];
  visible: boolean;
  onOpenFile: (id: string) => void;
  onShowInFolder: (id: string) => void;
  onCancel: (id: string) => void;
  onOpenAll: () => void;
  onDismiss: () => void;
}

export function DownloadsBar({
  downloads,
  visible,
  onOpenFile,
  onShowInFolder,
  onCancel,
  onOpenAll,
  onDismiss,
}: DownloadsBarProps) {
  const { t } = useI18n();
  if (!visible || downloads.length === 0) return null;
  const recent = downloads.slice(0, 3);

  const stateLabel = (state: DownloadItemInfo['state']): string => {
    switch (state) {
      case 'progressing':
        return t.downloadStateProgressing;
      case 'completed':
        return t.downloadStateCompleted;
      case 'cancelled':
        return t.downloadStateCancelled;
      case 'interrupted':
        return t.downloadStateInterrupted;
    }
  };

  return (
    <div className="flex h-12 items-center justify-between gap-3 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3">
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
        {recent.map((item) => {
          const pct =
            item.totalBytes > 0
              ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
              : 0;
          return (
            <div
              key={item.id}
              className="flex h-8 min-w-[200px] max-w-[260px] shrink-0 items-center gap-2 rounded-md bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2.5 text-xs"
            >
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => (item.state === 'completed' ? onOpenFile(item.id) : undefined)}
                  className="block w-full truncate text-start font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                  title={item.filename}
                >
                  {item.filename}
                </button>
                <div className="text-[11px] text-slate-500 tabular-nums truncate" dir="ltr">
                  {item.state === 'progressing'
                    ? `${formatBytes(item.receivedBytes)}${item.totalBytes > 0 ? ` / ${formatBytes(item.totalBytes)} (${pct}%)` : ''}`
                    : stateLabel(item.state)}
                </div>
              </div>
              {item.state === 'progressing' ? (
                <button
                  type="button"
                  onClick={() => onCancel(item.id)}
                  aria-label={`${t.cancel} ${item.filename}`}
                  className="text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onShowInFolder(item.id)}
                  aria-label={`${t.showInFolder} ${item.filename}`}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenAll}
          className="h-7 rounded-md px-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          {t.viewAllDownloads}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.dismiss}
          className="flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
