import { KeyRound } from 'lucide-react';
import type { PasswordPromptAction, PendingPasswordPrompt } from '@shared/vault';
import { useI18n } from '../i18nContext';

interface SavePasswordBarProps {
  prompt: PendingPasswordPrompt | null;
  onRespond: (promptId: string, action: PasswordPromptAction) => void;
}

export function SavePasswordBar({ prompt, onRespond }: SavePasswordBarProps) {
  const { t } = useI18n();
  if (!prompt) return null;

  return (
    <div
      className="flex h-11 items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-300 dark:border-slate-700 px-3 text-xs"
      role="alert"
    >
      <div className="flex min-w-0 items-center gap-2 text-slate-900 dark:text-slate-100">
        <KeyRound className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <span className="truncate">
          {prompt.isUpdate ? t.updatePasswordPrefix : t.savePasswordPrefix}
          <strong className="font-semibold" dir="ltr">{prompt.username}</strong> {t.savePasswordOn}{' '}
          <strong className="font-semibold" dir="ltr">{prompt.origin}</strong>?
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => onRespond(prompt.id, 'never')}
          className="h-7 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          {t.neverForSite}
        </button>
        <button
          type="button"
          onClick={() => onRespond(prompt.id, 'dismiss')}
          className="h-7 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          {t.notNow}
        </button>
        <button
          type="button"
          onClick={() => onRespond(prompt.id, 'save')}
          className="h-7 rounded-md bg-rose-600 px-3 font-medium text-white hover:bg-rose-700 whitespace-nowrap cursor-pointer"
        >
          {prompt.isUpdate ? t.update : t.save}
        </button>
      </div>
    </div>
  );
}
