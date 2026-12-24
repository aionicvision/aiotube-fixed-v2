import { ShieldAlert } from 'lucide-react';
import { useI18n } from '../../i18nContext';

interface BadwareWarningPageProps {
  blockedUrl: string;
  onBackToSafety: () => void;
  onProceed: () => void;
}

export function BadwareWarningPage({
  blockedUrl,
  onBackToSafety,
  onProceed,
}: BadwareWarningPageProps) {
  const { t } = useI18n();
  return (
    <div className="selectable flex flex-1 items-center justify-center bg-rose-950/95 px-6 py-10 text-slate-100">
      <div className="w-full max-w-xl rounded-xl border border-rose-500/40 bg-slate-950 p-8 shadow-2xl space-y-6">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-rose-600/20 text-rose-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {t.badwareTitle}
            </h1>
            <p className="text-sm text-slate-300">{t.badwareBody}</p>
          </div>
        </div>

        <div
          dir="ltr"
          className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-xs font-mono text-rose-300 break-all text-left"
        >
          {blockedUrl}
        </div>

        <p className="text-xs text-slate-400">{t.dangerousSiteDisclaimer}</p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onProceed}
            className="h-9 rounded-md border border-slate-700 px-4 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            {t.badwareProceed}
          </button>
          <button
            type="button"
            onClick={onBackToSafety}
            className="h-9 rounded-md bg-rose-600 px-5 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
          >
            {t.badwareBackToSafety}
          </button>
        </div>
      </div>
    </div>
  );
}
