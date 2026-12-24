import { contextBridge, ipcRenderer } from 'electron';
import { injectBrowserAction } from 'electron-chrome-extensions/dist/browser-action';
import type { ChromeApi } from '../shared/chromeApi';
import { IPC_CHANNELS } from '../shared/ipcChannels';
import type { BrowserStateSnapshot } from '../shared/types';

try {
  injectBrowserAction();
} catch {
  // Gracefully skip if browser action bridge is unavailable in current environment.
}

export type { ChromeApi };

const chromeApi: ChromeApi = {
  getState: () => ipcRenderer.invoke(IPC_CHANNELS.STATE_GET),
  onStateChanged: (listener) => {
    const handler = (_event: Electron.IpcRendererEvent, state: BrowserStateSnapshot) => {
      listener(state);
    };
    ipcRenderer.on(IPC_CHANNELS.STATE_CHANGED, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.STATE_CHANGED, handler);
    };
  },
  onFocusAddressBar: (listener) => {
    const handler = () => listener();
    ipcRenderer.on(IPC_CHANNELS.UI_FOCUS_ADDRESS_BAR, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.UI_FOCUS_ADDRESS_BAR, handler);
    };
  },
  onToggleFind: (listener) => {
    const handler = () => listener();
    ipcRenderer.on(IPC_CHANNELS.UI_TOGGLE_FIND, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.UI_TOGGLE_FIND, handler);
    };
  },

  createTab: (url, options) => ipcRenderer.invoke(IPC_CHANNELS.TAB_CREATE, url, options),
  closeTab: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TAB_CLOSE, tabId),
  selectTab: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TAB_SELECT, tabId),
  reopenClosedTab: () => ipcRenderer.invoke(IPC_CHANNELS.TAB_REOPEN_CLOSED),
  duplicateTab: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.TAB_DUPLICATE, tabId),

  navigate: (input, tabId) => ipcRenderer.invoke(IPC_CHANNELS.NAV_GO, input, tabId),
  goBack: () => ipcRenderer.invoke(IPC_CHANNELS.NAV_BACK),
  goForward: () => ipcRenderer.invoke(IPC_CHANNELS.NAV_FORWARD),
  reload: () => ipcRenderer.invoke(IPC_CHANNELS.NAV_RELOAD),
  stop: () => ipcRenderer.invoke(IPC_CHANNELS.NAV_STOP),
  goHome: () => ipcRenderer.invoke(IPC_CHANNELS.NAV_HOME),
  openInternal: (route) => ipcRenderer.invoke(IPC_CHANNELS.NAV_GO, `aiotube://app/${route}`),

  zoomIn: () => ipcRenderer.invoke(IPC_CHANNELS.ZOOM_IN),
  zoomOut: () => ipcRenderer.invoke(IPC_CHANNELS.ZOOM_OUT),
  zoomReset: () => ipcRenderer.invoke(IPC_CHANNELS.ZOOM_RESET),

  findStart: (query) => ipcRenderer.invoke(IPC_CHANNELS.FIND_START, query),
  findNext: (forward) => ipcRenderer.invoke(IPC_CHANNELS.FIND_NEXT, forward),
  findStop: () => ipcRenderer.invoke(IPC_CHANNELS.FIND_STOP),

  setViewOverlay: (insets) => {
    ipcRenderer.send(IPC_CHANNELS.VIEW_SET_OVERLAY, insets);
  },

  minimizeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WIN_MINIMIZE),
  toggleMaximizeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WIN_MAXIMIZE_TOGGLE),
  closeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WIN_CLOSE),
  toggleFullscreen: () => ipcRenderer.invoke(IPC_CHANNELS.WIN_FULLSCREEN_TOGGLE),
  openDevTools: () => ipcRenderer.invoke(IPC_CHANNELS.WIN_OPEN_DEVTOOLS),

  listBookmarks: () => ipcRenderer.invoke(IPC_CHANNELS.BOOKMARK_LIST),
  addBookmark: (title, url) => ipcRenderer.invoke(IPC_CHANNELS.BOOKMARK_ADD, title, url),
  removeBookmark: (id) => ipcRenderer.invoke(IPC_CHANNELS.BOOKMARK_REMOVE, id),
  updateBookmark: (id, title, url) => ipcRenderer.invoke(IPC_CHANNELS.BOOKMARK_UPDATE, id, title, url),

  listHistory: () => ipcRenderer.invoke(IPC_CHANNELS.HISTORY_LIST),
  searchHistory: (query) => ipcRenderer.invoke(IPC_CHANNELS.HISTORY_SEARCH, query),
  deleteHistoryEntry: (id) => ipcRenderer.invoke(IPC_CHANNELS.HISTORY_DELETE, id),
  clearHistory: () => ipcRenderer.invoke(IPC_CHANNELS.HISTORY_CLEAR),

  listDownloads: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOAD_LIST),
  cancelDownload: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOAD_CANCEL, id),
  openDownloadFile: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOAD_OPEN_FILE, id),
  showDownloadInFolder: (id) => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOAD_SHOW_IN_FOLDER, id),
  clearCompletedDownloads: () => ipcRenderer.invoke(IPC_CHANNELS.DOWNLOAD_CLEAR_COMPLETED),

  respondPermission: (requestId, decision, remember) =>
    ipcRenderer.invoke(IPC_CHANNELS.PERMISSION_RESPOND, requestId, decision, remember),
  resetSitePermission: (origin, permission) =>
    ipcRenderer.invoke(IPC_CHANNELS.PERMISSION_RESET_SITE, origin, permission),

  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
  updateSettings: (patch) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE, patch),
  pickDownloadDir: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_PICK_DOWNLOAD_DIR),
  getDefaultBrowserStatus: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_DEFAULT_BROWSER_STATUS),
  setAsDefaultBrowser: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_DEFAULT_BROWSER),

  setAioNetEnabled: (enabled) => ipcRenderer.invoke(IPC_CHANNELS.AIO_NET_SET_ENABLED, enabled),
  restartAioNet: () => ipcRenderer.invoke(IPC_CHANNELS.AIO_NET_RESTART),
  continueWithoutAioNet: () => ipcRenderer.invoke(IPC_CHANNELS.AIO_NET_CONTINUE_DIRECT),
  refreshAioNetStats: () => ipcRenderer.invoke(IPC_CHANNELS.AIO_NET_REFRESH_STATS),

  setAioCleanEnabled: (enabled) => ipcRenderer.invoke(IPC_CHANNELS.AIO_CLEAN_SET_ENABLED, enabled),
  addAioCleanException: (site) => ipcRenderer.invoke(IPC_CHANNELS.AIO_CLEAN_ADD_EXCEPTION, site),
  removeAioCleanException: (site) => ipcRenderer.invoke(IPC_CHANNELS.AIO_CLEAN_REMOVE_EXCEPTION, site),
  rebuildAioCleanCache: () => ipcRenderer.invoke(IPC_CHANNELS.AIO_CLEAN_REBUILD_CACHE),

  listVaultEntries: () => ipcRenderer.invoke(IPC_CHANNELS.VAULT_LIST),
  revealVaultPassword: (id) => ipcRenderer.invoke(IPC_CHANNELS.VAULT_REVEAL, id),
  copyVaultPassword: (id) => ipcRenderer.invoke(IPC_CHANNELS.VAULT_COPY, id),
  updateVaultEntry: (id, username, newPassword) =>
    ipcRenderer.invoke(IPC_CHANNELS.VAULT_UPDATE, id, username, newPassword),
  deleteVaultEntry: (id) => ipcRenderer.invoke(IPC_CHANNELS.VAULT_DELETE, id),
  respondPasswordPrompt: (promptId, action) =>
    ipcRenderer.invoke(IPC_CHANNELS.VAULT_PROMPT_RESPOND, promptId, action),
  removeNeverSaveSite: (origin) => ipcRenderer.invoke(IPC_CHANNELS.VAULT_REMOVE_NEVER_SITE, origin),

  clearBrowsingData: (options) => ipcRenderer.invoke(IPC_CHANNELS.DATA_CLEAR, options),

  proceedPastBadwareWarning: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.BADWARE_PROCEED, tabId),
  badwareBackToSafety: (tabId) => ipcRenderer.invoke(IPC_CHANNELS.BADWARE_BACK_TO_SAFETY, tabId),
  rebuildBadwareList: () => ipcRenderer.invoke(IPC_CHANNELS.BADWARE_REBUILD),

  checkForUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_CHECK),
  downloadUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_DOWNLOAD),
  installUpdate: () => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_INSTALL),
  getLicensesText: () => ipcRenderer.invoke(IPC_CHANNELS.LICENSES_GET_TEXT),

  installExtensionFromInput: (input) =>
    ipcRenderer.invoke(IPC_CHANNELS.EXT_INSTALL_FROM_INPUT, input),
  setExtensionEnabled: (id, enabled) =>
    ipcRenderer.invoke(IPC_CHANNELS.EXT_SET_ENABLED, id, enabled),
  removeExtension: (id) => ipcRenderer.invoke(IPC_CHANNELS.EXT_REMOVE, id),
  checkExtensionUpdates: () => ipcRenderer.invoke(IPC_CHANNELS.EXT_CHECK_UPDATES),
  openExtensionsStore: () => ipcRenderer.invoke(IPC_CHANNELS.EXT_OPEN_STORE),
};

contextBridge.exposeInMainWorld('aiotube', chromeApi);
