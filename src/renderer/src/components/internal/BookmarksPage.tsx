import { useState, type FormEvent } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Bookmark } from '@shared/types';
import { resolveAddressBarInput } from '@shared/url';
import { useI18n } from '../../i18nContext';

interface BookmarksPageProps {
  bookmarks: Bookmark[];
  onOpen: (url: string) => void;
  onAdd: (title: string, url: string) => Promise<void>;
  onUpdate: (id: string, title: string, url: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function BookmarksPage({
  bookmarks,
  onOpen,
  onAdd,
  onUpdate,
  onRemove,
}: BookmarksPageProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');

  const filtered = bookmarks.filter((item) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return item.title.toLowerCase().includes(needle) || item.url.toLowerCase().includes(needle);
  });

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;
    const resolved = resolveAddressBarInput(trimmedUrl);
    await onAdd(title.trim() || resolved, resolved);
    setTitle('');
    setUrl('');
  };

  const handleSaveEdit = async (event: FormEvent, id: string) => {
    event.preventDefault();
    if (!editUrl.trim()) return;
    const resolved = resolveAddressBarInput(editUrl.trim());
    await onUpdate(id, editTitle.trim() || resolved, resolved);
    setEditingId(null);
  };

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t.bookmarksTitle}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {bookmarks.length}
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
            className="h-9 w-64 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 text-sm focus:border-rose-600 focus:outline-none"
          />
        </div>

        <form
          onSubmit={handleAdd}
          className="flex flex-wrap items-center gap-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.bookmarkTitlePlaceholder}
            aria-label={t.bookmarkTitlePlaceholder}
            className="h-9 min-w-[160px] flex-1 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 text-sm focus:border-rose-600 focus:outline-none"
          />
          <input
            type="text"
            dir="ltr"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t.bookmarkUrlPlaceholder}
            aria-label={t.bookmarkUrlPlaceholder}
            required
            className="h-9 min-w-[220px] flex-[2] rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 text-sm text-left focus:border-rose-600 focus:outline-none"
          />
          <button
            type="submit"
            className="flex h-9 items-center gap-1.5 rounded-md bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {t.add}
          </button>
        </form>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            {t.bookmarksEmpty}
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {filtered.map((item) => (
              <li key={item.id} className="p-3">
                {editingId === item.id ? (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, item.id)}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      aria-label="Edit bookmark title"
                      className="h-8 flex-1 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2.5 text-sm"
                    />
                    <input
                      type="text"
                      value={editUrl}
                      onChange={(e) => setEditUrl(e.target.value)}
                      aria-label="Edit bookmark URL"
                      className="h-8 flex-[2] rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="h-8 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                    >
                      {t.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onOpen(item.url)}
                      className="min-w-0 flex-1 text-start cursor-pointer"
                    >
                      <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-rose-600 dark:hover:text-rose-400">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-slate-500" dir="ltr">{item.url}</div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpen(item.url)}
                        aria-label={`Open ${item.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditTitle(item.title);
                          setEditUrl(item.url);
                        }}
                        aria-label={`Edit ${item.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
