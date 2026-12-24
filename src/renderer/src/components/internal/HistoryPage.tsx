import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { HistoryEntry } from '@shared/types';
import { useI18n } from '../../i18nContext';

interface HistoryPageProps {
  onOpen: (url: string) => void;
}

export function HistoryPage({ onOpen }: HistoryPageProps) {
  const { t } = useI18n();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const data = query.trim()
        ? await window.aiotube.searchHistory(query)
        : await window.aiotube.listHistory();
      if (active) setEntries(data);
    };
    void load();
    return () => {
      active = false;
    };
  }, [query]);

  const handleDelete = async (id: string) => {
    const next = await window.aiotube.deleteHistoryEntry(id);
    setEntries(query.trim() ? await window.aiotube.searchHistory(query) : next);
  };

  const handleClear = async () => {
    await window.aiotube.clearHistory();
    setEntries([]);
    setConfirmClear(false);
  };

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t.historyTitle}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {entries.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.historySearchPlaceholder}
              aria-label={t.historySearchPlaceholder}
              className="h-9 w-60 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 text-sm focus:border-rose-600 focus:outline-none"
            />
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClear}
                  className="h-9 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                >
                  {t.confirmClearButton}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-9 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={entries.length === 0}
                onClick={() => setConfirmClear(true)}
                className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                {t.historyClearAll}
              </button>
            )}
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            {t.historyEmpty}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <button
                  type="button"
                  onClick={() => onOpen(entry.url)}
                  className="min-w-0 flex-1 text-start cursor-pointer"
                >
                  <div className="truncate text-sm font-medium hover:text-rose-600 dark:hover:text-rose-400">
                    {entry.title}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="truncate" dir="ltr">{entry.url}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0 tabular-nums" dir="ltr">
                      {new Date(entry.visitedAt).toLocaleString()}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  aria-label={`${t.remove} ${entry.title}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
