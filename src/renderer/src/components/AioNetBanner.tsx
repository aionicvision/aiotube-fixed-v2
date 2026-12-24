import { AlertTriangle } from 'lucide-react';
import type { AioNetState } from '@shared/aionet';
import { useI18n } from '../i18nContext';

interface AioNetBannerProps {
  aioNet: AioNetState;
  onRestart: () => void;
  onContinueDirect: () => void;
}

export function AioNetBanner({
  aioNet,
  onRestart,
  onContinueDirect,
}: AioNetBannerProps) {
  const { t } = useI18n();
  if (aioNet.status !== 'failed') return null;

  return (
    <div
      className="flex min-h-11 flex-wrap items-center justify-between gap-3 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-900 px-3 py-1.5 text-xs"
      role="alert"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 text-rose-900 dark:text-rose-100">
        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <span className="truncate font-medium">
          {t.aioNetFailedBanner}
          {aioNet.error ? ` (${aioNet.error})` : ''}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onRestart}
          className="h-7 rounded-md bg-rose-600 px-3 font-medium text-white hover:bg-rose-700 whitespace-nowrap cursor-pointer"
        >
          {t.restart}
        </button>
        <button
          type="button"
          onClick={onContinueDirect}
          className="h-7 rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 px-3 font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          {t.continueWithoutAioNet}
        </button>
      </div>
    </div>
  );
}
