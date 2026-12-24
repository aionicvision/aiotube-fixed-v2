import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { app } from 'electron';
import {
  HOME_URL,
  type AppSettings,
  type Bookmark,
  type DownloadItemInfo,
  type HistoryEntry,
  type PermissionDecision,
  type PermissionKind,
  type PersistedState,
  type WindowBounds,
} from '../shared/types';
import { filterHistoryEntries, recordHistoryEntry } from '../shared/storageHelpers';

const STATE_FILE = 'aiotube-state.json';

function defaultWindowBounds(): WindowBounds {
  return {
    width: 1280,
    height: 820,
    isMaximized: false,
  };
}

function defaultSettings(): AppSettings {
  return {
    homeUrl: HOME_URL,
    showBookmarksBar: true,
    restoreTabsOnStartup: false,
    theme: 'dark',
    language: 'en',
    downloadDir: app.getPath('downloads'),
    sitePermissions: {},
    aioNetEnabled: true,
    aioCleanEnabled: true,
    aioCleanExceptions: [],
  };
}

function createInitialState(): PersistedState {
  return {
    settings: defaultSettings(),
    bookmarks: [
      {
        id: 'default-youtube',
        title: 'YouTube',
        url: HOME_URL,
        createdAt: Date.now(),
      },
    ],
    history: [],
    downloads: [],
    windowBounds: defaultWindowBounds(),
    lastSessionUrls: [],
    disabledExtensionIds: [],
  };
}

export class BrowserStore {
  private readonly filePath: string;
  private state: PersistedState;
  private saveTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.filePath = path.join(app.getPath('userData'), STATE_FILE);
    this.state = this.load();
  }

  private load(): PersistedState {
    try {
      if (!fs.existsSync(this.filePath)) {
        return createInitialState();
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const base = createInitialState();

      return {
        settings: {
          ...base.settings,
          ...(parsed.settings ?? {}),
          homeUrl: HOME_URL,
          language: parsed.settings?.language === 'fa' ? 'fa' : 'en',
          sitePermissions:
            parsed.settings?.sitePermissions && typeof parsed.settings.sitePermissions === 'object'
              ? parsed.settings.sitePermissions
              : {},
          downloadDir:
            typeof parsed.settings?.downloadDir === 'string' && parsed.settings.downloadDir.trim()
              ? parsed.settings.downloadDir
              : base.settings.downloadDir,
          aioNetEnabled:
            typeof parsed.settings?.aioNetEnabled === 'boolean'
              ? parsed.settings.aioNetEnabled
              : true,
          aioCleanEnabled:
            typeof parsed.settings?.aioCleanEnabled === 'boolean'
              ? parsed.settings.aioCleanEnabled
              : true,
          aioCleanExceptions: Array.isArray(parsed.settings?.aioCleanExceptions)
            ? parsed.settings.aioCleanExceptions.filter((item): item is string => typeof item === 'string')
            : [],
        },
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : base.bookmarks,
        history: Array.isArray(parsed.history) ? parsed.history : [],
        downloads: Array.isArray(parsed.downloads)
          ? parsed.downloads.map((d) =>
              d.state === 'progressing' ? { ...d, state: 'interrupted' as const } : d
            )
          : [],
        windowBounds: {
          ...base.windowBounds,
          ...(parsed.windowBounds ?? {}),
        },
        lastSessionUrls: Array.isArray(parsed.lastSessionUrls)
          ? parsed.lastSessionUrls.filter((u): u is string => typeof u === 'string')
          : [],
        disabledExtensionIds: Array.isArray(parsed.disabledExtensionIds)
          ? parsed.disabledExtensionIds.filter((id): id is string => typeof id === 'string')
          : [],
      };
    } catch {
      return createInitialState();
    }
  }

  private scheduleSave(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }
    this.saveTimer = setTimeout(() => {
      this.flushSync();
    }, 250);
  }

  flushSync(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const tempPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf-8');
      fs.renameSync(tempPath, this.filePath);
    } catch (error) {
      console.error('Failed to persist browser state:', error);
    }
  }

  getSettings(): AppSettings {
    return this.state.settings;
  }

  updateSettings(patch: Partial<AppSettings>): AppSettings {
    this.state.settings = {
      ...this.state.settings,
      ...patch,
      sitePermissions: patch.sitePermissions ?? this.state.settings.sitePermissions,
      aioCleanExceptions: patch.aioCleanExceptions ?? this.state.settings.aioCleanExceptions,
    };
    this.scheduleSave();
    return this.state.settings;
  }

  addAioCleanException(host: string): string[] {
    if (!this.state.settings.aioCleanExceptions.includes(host)) {
      this.state.settings = {
        ...this.state.settings,
        aioCleanExceptions: [...this.state.settings.aioCleanExceptions, host],
      };
      this.scheduleSave();
    }
    return this.state.settings.aioCleanExceptions;
  }

  removeAioCleanException(host: string): string[] {
    this.state.settings = {
      ...this.state.settings,
      aioCleanExceptions: this.state.settings.aioCleanExceptions.filter((item) => item !== host),
    };
    this.scheduleSave();
    return this.state.settings.aioCleanExceptions;
  }

  getSitePermission(origin: string, permission: PermissionKind): PermissionDecision | undefined {
    return this.state.settings.sitePermissions[origin]?.[permission];
  }

  setSitePermission(origin: string, permission: PermissionKind, decision: PermissionDecision): AppSettings {
    const existing = this.state.settings.sitePermissions[origin] ?? {};
    this.state.settings = {
      ...this.state.settings,
      sitePermissions: {
        ...this.state.settings.sitePermissions,
        [origin]: {
          ...existing,
          [permission]: decision,
        },
      },
    };
    this.scheduleSave();
    return this.state.settings;
  }

  resetSitePermission(origin: string, permission?: PermissionKind): AppSettings {
    const next = { ...this.state.settings.sitePermissions };
    if (!permission) {
      delete next[origin];
    } else if (next[origin]) {
      const updated = { ...next[origin] };
      delete updated[permission];
      if (Object.keys(updated).length === 0) {
        delete next[origin];
      } else {
        next[origin] = updated;
      }
    }
    this.state.settings = {
      ...this.state.settings,
      sitePermissions: next,
    };
    this.scheduleSave();
    return this.state.settings;
  }

  getBookmarks(): Bookmark[] {
    return this.state.bookmarks;
  }

  addBookmark(title: string, url: string): Bookmark[] {
    if (this.state.bookmarks.some((item) => item.url === url)) {
      return this.state.bookmarks;
    }
    const created: Bookmark = {
      id: crypto.randomUUID(),
      title: title || url,
      url,
      createdAt: Date.now(),
    };
    this.state.bookmarks = [...this.state.bookmarks, created];
    this.scheduleSave();
    return this.state.bookmarks;
  }

  updateBookmark(id: string, title: string, url: string): Bookmark[] {
    this.state.bookmarks = this.state.bookmarks.map((item) =>
      item.id === id ? { ...item, title: title || url, url } : item
    );
    this.scheduleSave();
    return this.state.bookmarks;
  }

  removeBookmark(id: string): Bookmark[] {
    this.state.bookmarks = this.state.bookmarks.filter((item) => item.id !== id);
    this.scheduleSave();
    return this.state.bookmarks;
  }

  getHistory(): HistoryEntry[] {
    return this.state.history;
  }

  searchHistory(query: string): HistoryEntry[] {
    return filterHistoryEntries(this.state.history, query);
  }

  recordHistory(url: string, title: string): void {
    this.state.history = recordHistoryEntry(
      this.state.history,
      url,
      title,
      Date.now(),
      crypto.randomUUID()
    );
    this.scheduleSave();
  }

  deleteHistoryEntry(id: string): HistoryEntry[] {
    this.state.history = this.state.history.filter((item) => item.id !== id);
    this.scheduleSave();
    return this.state.history;
  }

  clearHistory(): HistoryEntry[] {
    this.state.history = [];
    this.scheduleSave();
    return this.state.history;
  }

  getDownloads(): DownloadItemInfo[] {
    return this.state.downloads;
  }

  upsertDownload(item: DownloadItemInfo): DownloadItemInfo[] {
    const idx = this.state.downloads.findIndex((existing) => existing.id === item.id);
    if (idx >= 0) {
      const next = this.state.downloads.slice();
      next[idx] = item;
      this.state.downloads = next;
    } else {
      this.state.downloads = [item, ...this.state.downloads].slice(0, 200);
    }
    this.scheduleSave();
    return this.state.downloads;
  }

  clearCompletedDownloads(): DownloadItemInfo[] {
    this.state.downloads = this.state.downloads.filter((item) => item.state === 'progressing');
    this.scheduleSave();
    return this.state.downloads;
  }

  getWindowBounds(): WindowBounds {
    return this.state.windowBounds;
  }

  setWindowBounds(bounds: WindowBounds): void {
    this.state.windowBounds = bounds;
    this.scheduleSave();
  }

  getLastSessionUrls(): string[] {
    return this.state.lastSessionUrls;
  }

  setLastSessionUrls(urls: string[]): void {
    this.state.lastSessionUrls = urls.slice(0, 50);
    this.scheduleSave();
  }

  getDisabledExtensionIds(): string[] {
    return this.state.disabledExtensionIds;
  }

  setExtensionDisabled(id: string, disabled: boolean): string[] {
    const clean = id.toLowerCase();
    const set = new Set(this.state.disabledExtensionIds);
    if (disabled) {
      set.add(clean);
    } else {
      set.delete(clean);
    }
    this.state.disabledExtensionIds = Array.from(set);
    this.scheduleSave();
    return this.state.disabledExtensionIds;
  }

  removeDisabledExtensionId(id: string): string[] {
    return this.setExtensionDisabled(id, false);
  }
}
