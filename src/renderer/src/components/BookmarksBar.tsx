import type { Bookmark } from '@shared/types';

interface BookmarksBarProps {
  bookmarks: Bookmark[];
  onOpen: (url: string) => void;
}

export function BookmarksBar({ bookmarks, onOpen }: BookmarksBarProps) {
  if (bookmarks.length === 0) return null;
  return (
    <div
      className="flex h-8 items-center gap-1 overflow-x-auto bg-slate-50 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-2"
      aria-label="Bookmarks bar"
    >
      {bookmarks.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onOpen(item.url)}
          title={item.url}
          className="flex h-6 max-w-[180px] shrink-0 items-center rounded px-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <span className="truncate">{item.title}</span>
        </button>
      ))}
    </div>
  );
}
