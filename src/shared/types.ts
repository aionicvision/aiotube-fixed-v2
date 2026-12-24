import type { AioCleanState } from './adblock';
import type { AioNetState } from './aionet';
import type { BadwareState } from './badware';
import type { ExtensionsState } from './extensions';
import type { AppLanguage } from './i18n';
import type { UpdaterState } from './updater';
import type { PendingPasswordPrompt, VaultState } from './vault';

export const HOME_URL = 'https://www.youtube.com';
export const INTERNAL_SCHEME = 'aiotube';
export const INTERNAL_HOST = 'app';
export const INTERNAL_BASE_URL = `${INTERNAL_SCHEME}://${INTERNAL_HOST}`;

export type InternalPageRoute =
  | 'bookmarks'
  | 'history'
  | 'downloads'
  | 'settings'
  | 'passwords'
  | 'clear-data'
  | 'licenses'
  | 'extensions';

export type PermissionKind =
  | 'media'
  | 'geolocation'
  | 'notifications'
  | 'clipboard-read'
  | 'clipboard-sanitized-write';

export type PermissionDecision = 'allow' | 'deny';

export type SitePermissions = Record<string, Partial<Record<PermissionKind, PermissionDecision>>>;

export type ThemeMode = 'dark' | 'light';

export interface AppSettings {
  homeUrl: string;
  showBookmarksBar: boolean;
  restoreTabsOnStartup: boolean;
  theme: ThemeMode;
  language: AppLanguage;
  downloadDir: string;
  sitePermissions: SitePermissions;
  aioNetEnabled: boolean;
  aioCleanEnabled: boolean;
  aioCleanExceptions: string[];
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
  visitCount: number;
}

export type DownloadState = 'progressing' | 'completed' | 'cancelled' | 'interrupted';

export interface DownloadItemInfo {
  id: string;
  filename: string;
  url: string;
  savePath: string;
  receivedBytes: number;
  totalBytes: number;
  state: DownloadState;
  startedAt: number;
  finishedAt?: number;
}

export interface TabInfo {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  zoomFactor: number;
  isInternal: boolean;
  internalRoute: InternalPageRoute | null;
  isPopup: boolean;
  isPinned: boolean;
  warningUrl: string | null;
}

export interface FindState {
  active: boolean;
  query: string;
  activeMatchOrdinal: number;
  matches: number;
}

export interface PendingPermissionRequest {
  id: string;
  tabId: string;
  origin: string;
  permission: PermissionKind;
  details?: string;
}

export interface BrowserStateSnapshot {
  tabs: TabInfo[];
  activeTabId: string | null;
  canReopenClosedTab: boolean;
  isFullscreen: boolean;
  isMaximized: boolean;
  settings: AppSettings;
  bookmarks: Bookmark[];
  downloads: DownloadItemInfo[];
  find: FindState;
  pendingPermission: PendingPermissionRequest | null;
  pendingPassword: PendingPasswordPrompt | null;
  aioNet: AioNetState;
  aioClean: AioCleanState;
  vault: VaultState;
  badware: BadwareState;
  updater: UpdaterState;
  extensions: ExtensionsState;
}

export interface WindowBounds {
  x?: number;
  y?: number;
  width: number;
  height: number;
  isMaximized: boolean;
}

export interface PersistedState {
  settings: AppSettings;
  bookmarks: Bookmark[];
  history: HistoryEntry[];
  downloads: DownloadItemInfo[];
  windowBounds: WindowBounds;
  lastSessionUrls: string[];
  disabledExtensionIds: string[];
}

export interface ChromeOverlayInsets {
  top: number;
  bottom: number;
  hidden: boolean;
}

export interface DefaultBrowserStatus {
  http: boolean;
  https: boolean;
}
