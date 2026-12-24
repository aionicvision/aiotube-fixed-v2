import { useState, type FormEvent } from 'react';
import { ExternalLink, Puzzle, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import type { ExtensionsState } from '@shared/extensions';
import { parseExtensionIdOrUrl } from '@shared/extensions';
import { formatMessage } from '@shared/i18n';
import { useI18n } from '../../i18nContext';

interface ExtensionsPageProps {
  extensions: ExtensionsState;
  onOpenStore: () => Promise<void>;
  onCheckUpdates: () => Promise<void>;
  onInstallFromInput: (input: string) => Promise<{ ok: boolean; error?: string }>;
  onSetEnabled: (id: string, enabled: boolean) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function ExtensionsPage({
  extensions,
  onOpenStore,
  onCheckUpdates,
  onInstallFromInput,
  onSetEnabled,
  onRemove,
}: ExtensionsPageProps) {
  const { t } = useI18n();
  const [installInput, setInstallInput] = useState('');
  const [installing, setInstalling] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const handleInstall = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = installInput.trim();
    if (!parseExtensionIdOrUrl(trimmed)) {
      setFeedback({ kind: 'error', text: t.extensionsInstallInvalid });
      return;
    }
    setInstalling(true);
    setFeedback(null);
    try {
      const result = await onInstallFromInput(trimmed);
      if (result.ok) {
        setInstallInput('');
        setFeedback({ kind: 'success', text: t.extensionsInstallSuccess });
      } else if (result.error) {
        setFeedback({ kind: 'error', text: result.error });
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t.extensionsTitle}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.extensionsSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!extensions.available || extensions.updating}
              onClick={() => void onCheckUpdates()}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${extensions.updating ? 'animate-spin' : ''}`} />
              {extensions.updating ? t.extensionsUpdating : t.extensionsCheckUpdates}
            </button>
            <button
              type="button"
              onClick={() => void onOpenStore()}
              className="flex items-center gap-1.5 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.extensionsOpenStore}
            </button>
          </div>
        </div>

        {!extensions.available && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            {t.extensionsUnavailable}
            {extensions.lastError && (
              <div dir="ltr" className="mt-1 font-mono text-xs opacity-90 text-left">
                {extensions.lastError}
              </div>
            )}
          </div>
        )}

        {extensions.available && extensions.lastError && (
          <div
            dir="ltr"
            className="rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 font-mono text-xs text-rose-700 dark:text-rose-200 text-left"
          >
            {extensions.lastError}
          </div>
        )}

        {/* Fallback install by store link or ID */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold">{t.extensionsInstallTitle}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t.extensionsInstallDesc}</p>
          </div>
          <form onSubmit={handleInstall} className="flex flex-wrap gap-2">
            <input
              type="text"
              dir="ltr"
              value={installInput}
              onChange={(e) => setInstallInput(e.target.value)}
              placeholder={t.extensionsInstallPlaceholder}
              disabled={!extensions.available || installing}
              className="min-w-0 flex-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm text-left focus:border-rose-600 focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!extensions.available || installing || !installInput.trim()}
              className="rounded-md bg-slate-900 dark:bg-slate-100 px-4 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {installing ? t.extensionsInstalling : t.extensionsInstallButton}
            </button>
          </form>
          {feedback && (
            <p
              className={`text-xs ${
                feedback.kind === 'success'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </section>

        {/* Installed extensions */}
        <section className="space-y-3">
          <h2 className="text-base font-semibold">
            {formatMessage(t.extensionsInstalledHeading, { count: extensions.extensions.length })}
          </h2>

          {extensions.extensions.length === 0 ? (
            <div className="flex items-center gap-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-800 px-5 py-8 text-sm text-slate-500">
              <Puzzle className="h-5 w-5 shrink-0" />
              <span>{t.extensionsEmpty}</span>
            </div>
          ) : (
            <ul className="space-y-3">
              {extensions.extensions.map((ext) => {
                const allPerms = [...ext.permissions, ...ext.hostPermissions];
                return (
                  <li
                    key={ext.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{ext.name}</span>
                          <span dir="ltr" className="font-mono text-xs text-slate-500">
                            v{ext.version}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              ext.enabled
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {ext.enabled ? t.extensionsEnabled : t.extensionsDisabled}
                          </span>
                        </div>
                        {ext.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {ext.description}
                          </p>
                        )}
                        <div dir="ltr" className="font-mono text-[11px] text-slate-500 text-left">
                          {ext.id}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void onSetEnabled(ext.id, !ext.enabled)}
                          className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                            ext.enabled
                              ? 'border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {ext.enabled ? t.extensionsDisabled : t.extensionsEnabled}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onRemove(ext.id)}
                          aria-label={t.remove}
                          title={t.remove}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 pt-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-medium">{t.extensionsPermissionsLabel} </span>
                      {allPerms.length > 0 ? (
                        <span dir="ltr" className="font-mono">
                          {allPerms.join(', ')}
                        </span>
                      ) : (
                        <span>{t.extensionsNoPermissions}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Security boundaries & unsupported APIs */}
        <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
            <h2>{t.extensionsLimitsTitle}</h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">{t.extensionsLimitsBody}</p>
          <ul className="list-disc ps-5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
            <li>{t.extensionsLimitsWebRequest}</li>
            <li>{t.extensionsLimitsProxy}</li>
            <li>{t.extensionsLimitsInternal}</li>
            <li>{t.extensionsLimitsVault}</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
