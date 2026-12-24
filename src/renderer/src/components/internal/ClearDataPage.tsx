import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { formatMessage } from '@shared/i18n';
import type { ClearDataOptions } from '@shared/vault';
import { useI18n } from '../../i18nContext';

interface ClearDataPageProps {
  savedPasswordCount: number;
  onClearData: (options: ClearDataOptions) => Promise<void>;
}

export function ClearDataPage({ savedPasswordCount, onClearData }: ClearDataPageProps) {
  const { t } = useI18n();
  const [options, setOptions] = useState<ClearDataOptions>({
    history: true,
    cookies: false,
    cache: true,
    passwords: false,
  });
  const [confirmingPasswords, setConfirmingPasswords] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const anySelected =
    options.history || options.cookies || options.cache || options.passwords;

  const toggle = (key: keyof ClearDataOptions) => {
    setResultMessage(null);
    setConfirmingPasswords(false);
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const executeClear = async () => {
    setClearing(true);
    setResultMessage(null);
    try {
      await onClearData(options);
      setConfirmingPasswords(false);
      setResultMessage(t.clearSuccess);
    } finally {
      setClearing(false);
    }
  };

  const handleSubmit = () => {
    if (!anySelected) return;
    if (options.passwords && !confirmingPasswords) {
      setConfirmingPasswords(true);
      return;
    }
    void executeClear();
  };

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="text-2xl font-semibold tracking-tight">{t.clearDataTitle}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.clearDataSubtitle}</p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <label className="flex items-start justify-between gap-4 p-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium">{t.clearHistoryTitle}</div>
              <div className="text-xs text-slate-500">{t.clearHistoryDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={options.history}
              onChange={() => toggle('history')}
              className="mt-1 h-4 w-4 accent-rose-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium">{t.clearCookiesTitle}</div>
              <div className="text-xs text-slate-500">{t.clearCookiesDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={options.cookies}
              onChange={() => toggle('cookies')}
              className="mt-1 h-4 w-4 accent-rose-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium">{t.clearCacheTitle}</div>
              <div className="text-xs text-slate-500">{t.clearCacheDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={options.cache}
              onChange={() => toggle('cache')}
              className="mt-1 h-4 w-4 accent-rose-600"
            />
          </label>

          <label className="flex items-start justify-between gap-4 p-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium">
                {formatMessage(t.clearPasswordsTitle, { count: savedPasswordCount })}
              </div>
              <div className="text-xs text-slate-500">{t.clearPasswordsDesc}</div>
            </div>
            <input
              type="checkbox"
              checked={options.passwords}
              onChange={() => toggle('passwords')}
              className="mt-1 h-4 w-4 accent-rose-600"
            />
          </label>
        </div>

        {confirmingPasswords && (
          <div className="rounded-lg border border-rose-400/60 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-900 dark:text-rose-200">
            {formatMessage(t.clearPasswordsConfirm, { count: savedPasswordCount })}
          </div>
        )}

        {resultMessage && (
          <div className="rounded-lg border border-emerald-400/50 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs text-emerald-900 dark:text-emerald-200">
            {resultMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          {confirmingPasswords && (
            <button
              type="button"
              onClick={() => setConfirmingPasswords(false)}
              className="h-9 rounded-md border border-slate-300 dark:border-slate-700 px-4 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {t.cancel}
            </button>
          )}
          <button
            type="button"
            disabled={!anySelected || clearing}
            onClick={handleSubmit}
            className="flex h-9 items-center gap-2 rounded-md bg-rose-600 px-5 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            {clearing
              ? t.clearing
              : confirmingPasswords
                ? t.confirmClearButton
                : t.clearSelectedButton}
          </button>
        </div>
      </div>
    </div>
  );
}
