import type { Bookmark, HistoryEntry } from './types';

export const MAX_CLOSED_TABS = 25;
export const MAX_HISTORY_ENTRIES = 2000;

export class ClosedTabStack {
  private readonly items: string[] = [];

  push(url: string): void {
    if (!url || url === 'about:blank') return;
    this.items.push(url);
    if (this.items.length > MAX_CLOSED_TABS) {
      this.items.shift();
    }
  }

  pop(): string | null {
    return this.items.pop() ?? null;
  }

  get canReopen(): boolean {
    return this.items.length > 0;
  }

  get size(): number {
    return this.items.length;
  }
}

export function recordHistoryEntry(
  entries: HistoryEntry[],
  url: string,
  title: string,
  now: number,
  id: string
): HistoryEntry[] {
  const existingIndex = entries.findIndex((item) => item.url === url);
  if (existingIndex >= 0) {
    const existing = entries[existingIndex];
    const updated: HistoryEntry = {
      ...existing,
      title: title || existing.title || url,
      visitedAt: now,
      visitCount: existing.visitCount + 1,
    };
    const next = entries.slice();
    next.splice(existingIndex, 1);
    next.unshift(updated);
    return next.slice(0, MAX_HISTORY_ENTRIES);
  }
  const created: HistoryEntry = {
    id,
    url,
    title: title || url,
    visitedAt: now,
    visitCount: 1,
  };
  return [created, ...entries].slice(0, MAX_HISTORY_ENTRIES);
}

export function filterHistoryEntries(entries: HistoryEntry[], query: string): HistoryEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter(
    (item) => item.title.toLowerCase().includes(needle) || item.url.toLowerCase().includes(needle)
  );
}

export function isUrlBookmarked(bookmarks: Bookmark[], url: string): boolean {
  return bookmarks.some((item) => item.url === url);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exp = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, exp);
  return `${exp === 0 ? Math.round(value) : value.toFixed(1)} ${units[exp]}`;
}
