import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import type { FindState } from '@shared/types';
import { useI18n } from '../i18nContext';

interface FindBarProps {
  find: FindState;
  onQueryChange: (query: string) => void;
  onNext: (forward: boolean) => void;
  onClose: () => void;
}

export function FindBar({ find, onQueryChange, onNext, onClose }: FindBarProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (find.active) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [find.active]);

  if (!find.active) return null;

  return (
    <div className="flex h-10 items-center justify-end gap-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3">
      <div className="flex items-center gap-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-2.5 h-7">
        <input
          ref={inputRef}
          type="text"
          value={find.query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onNext(!e.shiftKey);
            } else if (e.key === 'Escape') {
              onClose();
            }
          }}
          placeholder={t.findPlaceholder}
          aria-label={t.findPlaceholder}
          className="selectable w-52 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />
        {find.query && (
          <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap" dir="ltr">
            {find.matches > 0 ? `${find.activeMatchOrdinal}/${find.matches}` : t.findNoMatches}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => onNext(false)}
        aria-label={t.findPrev}
        className="flex h-7 w-7 items-center justify-center rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onNext(true)}
        aria-label={t.findNext}
        className="flex h-7 w-7 items-center justify-center rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
      >
        <ChevronDown className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label={t.findClose}
        className="flex h-7 w-7 items-center justify-center rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
