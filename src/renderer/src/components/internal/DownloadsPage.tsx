import { FolderOpen, FileDown, X } from 'lucide-react';
import type { DownloadItemInfo } from '@shared/types';
import { formatBytes } from '@shared/storageHelpers';
import { useI18n } from '../../i18nContext';

interface DownloadsPageProps {
  downloads: DownloadItemInfo[];
  onCancel: (id: string) => void;
  onOpenFile: (id: string) => void;
  onShowInFolder: (id: string) => void;
  onClearCompleted: () => void;
}

export function DownloadsPage({
  downloads,
  onCancel,
  onOpenFile,
  onShowInFolder,
  onClearCompleted,
}: DownloadsPageProps) {
  const { t } = useI18n();
  const hasFinished = downloads.some((d) => d.state !== 'progressing');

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
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t.downloadsTitle}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {downloads.length}
            </p>
          </div>
          <button
            type="button"
            disabled={!hasFinished}
            onClick={onClearCompleted}
            className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            {t.downloadsClearCompleted}
          </button>
        </div>

        {downloads.length === 0 ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            {t.downloadsEmpty}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {downloads.map((item) => {
              const pct =
                item.totalBytes > 0
                  ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
                  : 0;
              return (
                <li key={item.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileDown className="h-5 w-5 shrink-0 text-slate-500" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium" dir="ltr">{item.filename}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                          <span>
                            {stateLabel(item.state)} ·{' '}
                            <span dir="ltr">
                              {formatBytes(item.receivedBytes)}
                              {item.state === 'progressing' && item.totalBytes > 0
                                ? ` / ${formatBytes(item.totalBytes)} (${pct}%)`
                                : ''}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.state === 'progressing' && (
                        <button
                          type="button"
                          onClick={() => onCancel(item.id)}
                          aria-label={`${t.cancel} ${item.filename}`}
                          className="flex h-8 items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          {t.cancel}
                        </button>
                      )}
                      {item.state === 'completed' && (
                        <button
                          type="button"
                          onClick={() => onOpenFile(item.id)}
                          className="h-8 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                        >
                          {t.open}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onShowInFolder(item.id)}
                        aria-label={`${t.showInFolder} ${item.filename}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <FolderOpen className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {item.state === 'progressing' && item.totalBytes > 0 && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full bg-rose-600 transition-transform origin-left"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
