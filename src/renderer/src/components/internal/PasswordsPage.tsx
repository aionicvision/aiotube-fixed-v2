import { useEffect, useState, type FormEvent } from 'react';
import { Copy, Eye, EyeOff, KeyRound, Pencil, Search, ShieldOff, Trash2 } from 'lucide-react';
import { formatMessage } from '@shared/i18n';
import { filterVaultSummaries, type SavedCredentialSummary, type VaultState } from '@shared/vault';
import { useI18n } from '../../i18nContext';

interface PasswordsPageProps {
  vault: VaultState;
  onRemoveNeverSite: (origin: string) => Promise<void>;
}

export function PasswordsPage({ vault, onRemoveNeverSite }: PasswordsPageProps) {
  const { t } = useI18n();
  const [entries, setEntries] = useState<SavedCredentialSummary[]>([]);
  const [query, setQuery] = useState('');
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    void window.aiotube.listVaultEntries().then(setEntries);
  }, [vault.count]);

  const filtered = filterVaultSummaries(entries, query);

  const handleToggleReveal = async (id: string) => {
    if (revealed[id] !== undefined) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    const secret = await window.aiotube.revealVaultPassword(id);
    if (secret === null) {
      setStatusMessage(t.passwordDecryptFailed);
      return;
    }
    setRevealed((prev) => ({ ...prev, [id]: secret }));
  };

  const handleCopy = async (id: string) => {
    const ok = await window.aiotube.copyVaultPassword(id);
    if (ok) {
      setCopiedId(id);
      setStatusMessage(t.passwordCopiedNotice);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 3000);
    } else {
      setStatusMessage(t.passwordDecryptFailed);
    }
  };

  const startEdit = (entry: SavedCredentialSummary) => {
    setEditingId(entry.id);
    setEditUsername(entry.username);
    setEditPassword('');
  };

  const handleSaveEdit = async (event: FormEvent, id: string) => {
    event.preventDefault();
    if (!editUsername.trim()) return;
    const updated = await window.aiotube.updateVaultEntry(
      id,
      editUsername.trim(),
      editPassword.length > 0 ? editPassword : undefined
    );
    setEntries(updated);
    setRevealed((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setEditingId(null);
    setEditPassword('');
    setStatusMessage(t.passwordUpdatedNotice);
  };

  const handleDelete = async (id: string) => {
    const updated = await window.aiotube.deleteVaultEntry(id);
    setEntries(updated);
    setRevealed((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="text-2xl font-semibold tracking-tight">{t.passwordsTitle}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.passwordsSubtitle}</p>
        </div>

        {!vault.encryptionAvailable && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
            <ShieldOff className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <div className="font-semibold">{t.encryptionUnavailableTitle}</div>
              <p className="text-xs opacity-90">{t.encryptionUnavailableBody}</p>
            </div>
          </div>
        )}

        {statusMessage && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">
            {statusMessage}
          </div>
        )}

        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.passwordsSearchPlaceholder}
            aria-label={t.passwordsSearchPlaceholder}
            className="h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 ps-9 pe-3 text-sm focus:border-rose-600 focus:outline-none"
          />
        </div>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">
            {formatMessage(t.savedLoginsHeading, { count: filtered.length })}
          </h2>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
              <KeyRound className="h-6 w-6 text-slate-400" />
              <span>{query ? t.noMatchingPasswords : t.noSavedPasswords}</span>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {filtered.map((entry) => {
                const isEditing = editingId === entry.id;
                const isRevealed = revealed[entry.id] !== undefined;
                return (
                  <li key={entry.id} className="p-4 space-y-3">
                    {isEditing ? (
                      <form onSubmit={(e) => void handleSaveEdit(e, entry.id)} className="space-y-3">
                        <div className="text-xs font-medium text-slate-500" dir="ltr">
                          {entry.origin}
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            dir="ltr"
                            value={editUsername}
                            onChange={(e) => setEditUsername(e.target.value)}
                            placeholder="Username"
                            className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm focus:border-rose-600 focus:outline-none"
                          />
                          <input
                            type="password"
                            dir="ltr"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder={t.newPasswordPlaceholder}
                            className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-sm focus:border-rose-600 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditPassword('');
                            }}
                            className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="submit"
                            className="h-8 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                          >
                            {t.saveChanges}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0 space-y-0.5">
                          <div className="truncate text-sm font-medium" dir="ltr">
                            {entry.origin}
                          </div>
                          <div className="truncate text-xs text-slate-500" dir="ltr">
                            {entry.username}
                          </div>
                          <div
                            dir="ltr"
                            className="font-mono text-xs text-slate-700 dark:text-slate-300"
                          >
                            {isRevealed ? revealed[entry.id] : '••••••••••••'}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleToggleReveal(entry.id)}
                            aria-label={isRevealed ? 'Hide password' : 'Show password'}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isRevealed ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopy(entry.id)}
                            aria-label={t.copy}
                            className="flex h-8 items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {copiedId === entry.id ? t.copied : t.copy}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(entry)}
                            aria-label={t.update}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(entry.id)}
                            aria-label={t.delete}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">{t.neverSaveHeading}</h2>
          {vault.neverSites.length === 0 ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-500">
              {t.neverSaveEmpty}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {vault.neverSites.map((origin) => (
                <li key={origin} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="truncate" dir="ltr">
                    {origin}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onRemoveNeverSite(origin)}
                    className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                  >
                    {t.remove}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
