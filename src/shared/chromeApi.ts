import type {
  AppSettings,
  Bookmark,
  BrowserStateSnapshot,
  ChromeOverlayInsets,
  DefaultBrowserStatus,
  DownloadItemInfo,
  HistoryEntry,
  InternalPageRoute,
  PermissionDecision,
  PermissionKind,
} from './types';
import type {
  ClearDataOptions,
  PasswordPromptAction,
  SavedCredentialSummary,
} from './vault';

export interface ChromeApi {
  getState: () => Promise<BrowserStateSnapshot>;
  onStateChanged: (listener: (state: BrowserStateSnapshot) => void) => () => void;
  onFocusAddressBar: (listener: () => void) => () => void;
  onToggleFind: (listener: () => void) => () => void;

  createTab: (url?: string, options?: { activate?: boolean }) => Promise<string>;
  closeTab: (tabId: string) => Promise<void>;
  selectTab: (tabId: string) => Promise<void>;
  reopenClosedTab: () => Promise<void>;
  duplicateTab: (tabId: string) => Promise<void>;

  navigate: (input: string, tabId?: string) => Promise<void>;
  goBack: () => Promise<void>;
  goForward: () => Promise<void>;
  reload: () => Promise<void>;
  stop: () => Promise<void>;
  goHome: () => Promise<void>;
  openInternal: (route: InternalPageRoute) => Promise<void>;

  zoomIn: () => Promise<void>;
  zoomOut: () => Promise<void>;
  zoomReset: () => Promise<void>;

  findStart: (query: string) => Promise<void>;
  findNext: (forward: boolean) => Promise<void>;
  findStop: () => Promise<void>;

  setViewOverlay: (insets: ChromeOverlayInsets) => void;

  minimizeWindow: () => Promise<void>;
  toggleMaximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  openDevTools: () => Promise<void>;

  listBookmarks: () => Promise<Bookmark[]>;
  addBookmark: (title: string, url: string) => Promise<Bookmark[]>;
  removeBookmark: (id: string) => Promise<Bookmark[]>;
  updateBookmark: (id: string, title: string, url: string) => Promise<Bookmark[]>;

  listHistory: () => Promise<HistoryEntry[]>;
  searchHistory: (query: string) => Promise<HistoryEntry[]>;
  deleteHistoryEntry: (id: string) => Promise<HistoryEntry[]>;
  clearHistory: () => Promise<HistoryEntry[]>;

  listDownloads: () => Promise<DownloadItemInfo[]>;
  cancelDownload: (id: string) => Promise<void>;
  openDownloadFile: (id: string) => Promise<void>;
  showDownloadInFolder: (id: string) => Promise<void>;
  clearCompletedDownloads: () => Promise<DownloadItemInfo[]>;

  respondPermission: (requestId: string, decision: PermissionDecision, remember: boolean) => Promise<void>;
  resetSitePermission: (origin: string, permission?: PermissionKind) => Promise<AppSettings>;

  getSettings: () => Promise<AppSettings>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  pickDownloadDir: () => Promise<AppSettings | null>;
  getDefaultBrowserStatus: () => Promise<DefaultBrowserStatus>;
  setAsDefaultBrowser: () => Promise<DefaultBrowserStatus>;

  setAioNetEnabled: (enabled: boolean) => Promise<void>;
  restartAioNet: () => Promise<void>;
  continueWithoutAioNet: () => Promise<void>;
  refreshAioNetStats: () => Promise<void>;

  setAioCleanEnabled: (enabled: boolean) => Promise<void>;
  addAioCleanException: (site: string) => Promise<string[]>;
  removeAioCleanException: (site: string) => Promise<string[]>;
  rebuildAioCleanCache: () => Promise<void>;

  listVaultEntries: () => Promise<SavedCredentialSummary[]>;
  revealVaultPassword: (id: string) => Promise<string | null>;
  copyVaultPassword: (id: string) => Promise<boolean>;
  updateVaultEntry: (id: string, username: string, newPassword?: string) => Promise<SavedCredentialSummary[]>;
  deleteVaultEntry: (id: string) => Promise<SavedCredentialSummary[]>;
  respondPasswordPrompt: (promptId: string, action: PasswordPromptAction) => Promise<void>;
  removeNeverSaveSite: (origin: string) => Promise<void>;

  clearBrowsingData: (options: ClearDataOptions) => Promise<void>;

  proceedPastBadwareWarning: (tabId: string) => Promise<void>;
  badwareBackToSafety: (tabId: string) => Promise<void>;
  rebuildBadwareList: () => Promise<void>;

  checkForUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
  getLicensesText: () => Promise<string>;

  installExtensionFromInput: (input: string) => Promise<{ ok: boolean; error?: string }>;
  setExtensionEnabled: (id: string, enabled: boolean) => Promise<void>;
  removeExtension: (id: string) => Promise<void>;
  checkExtensionUpdates: () => Promise<void>;
  openExtensionsStore: () => Promise<void>;
}
