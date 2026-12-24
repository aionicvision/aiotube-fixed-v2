import fs from 'node:fs';
import path from 'node:path';
import { app, dialog, ipcMain, type BrowserWindow, type Session } from 'electron';
import { IPC_CHANNELS } from '../shared/ipcChannels';
import { isYouTubeUrl, normalizeSiteHost } from '../shared/adblock';
import { isEligibleForAutofill, type PasswordPromptAction } from '../shared/vault';
import {
  assertBoolean,
  assertNonEmptyString,
  assertOrigin,
  assertOverlayInsets,
  assertPermissionDecision,
  assertPermissionKind,
  assertSafeBookmarkUrl,
  assertString,
  sanitizeSettingsPatch,
} from '../shared/validation';
import type { BadwareGuard } from './badware';
import type { AioCleanBlocker } from './blocker';
import { clearBrowsingData } from './clearData';
import type { DownloadManager } from './downloads';
import type { AioNetEngine } from './engine';
import type { ExtensionHost } from './extensions';
import type { SecurityManager } from './security';
import type { BrowserStore } from './storage';
import type { TabManager } from './tabs';
import type { AppUpdater } from './updater';
import type { PasswordVault } from './vault';

const PROMPT_ACTIONS: ReadonlySet<string> = new Set<PasswordPromptAction>(['save', 'dismiss', 'never']);

export function registerIpcHandlers(deps: {
  getMainWindow: () => BrowserWindow | null;
  getStateSnapshot: () => unknown;
  webSession: Session;
  store: BrowserStore;
  tabs: TabManager;
  security: SecurityManager;
  downloads: DownloadManager;
  aioNet: AioNetEngine;
  aioClean: AioCleanBlocker;
  vault: PasswordVault;
  badware: BadwareGuard;
  updater: AppUpdater;
  extensionHost: ExtensionHost;
  broadcastYouTubeConfig: () => void;
  ensureInitialTab: () => void;
  emitState: () => void;
}): void {
  const {
    getMainWindow,
    getStateSnapshot,
    webSession,
    store,
    tabs,
    security,
    downloads,
    aioNet,
    aioClean,
    vault,
    badware,
    updater,
    extensionHost,
    broadcastYouTubeConfig,
    ensureInitialTab,
    emitState,
  } = deps;

  function assertTrusted(event: Electron.IpcMainInvokeEvent | Electron.IpcMainEvent): boolean {
    if (!security.isTrustedChromeEvent(event)) {
      return false;
    }
    return true;
  }

  ipcMain.handle(IPC_CHANNELS.STATE_GET, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return getStateSnapshot();
  });

  ipcMain.handle(IPC_CHANNELS.TAB_CREATE, (event, url?: unknown, options?: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeUrl = url === undefined ? undefined : assertString(url, 4096) ?? undefined;
    const activate =
      options && typeof options === 'object' && 'activate' in options
        ? (assertBoolean((options as Record<string, unknown>).activate) ?? true)
        : true;
    return tabs.createTab(safeUrl, { activate });
  });

  ipcMain.handle(IPC_CHANNELS.TAB_CLOSE, (event, tabId: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(tabId, 128);
    if (!safeId) return;
    tabs.closeTab(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.TAB_SELECT, (event, tabId: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(tabId, 128);
    if (!safeId) return;
    tabs.selectTab(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.TAB_REOPEN_CLOSED, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.reopenClosedTab();
  });

  ipcMain.handle(IPC_CHANNELS.TAB_DUPLICATE, (event, tabId: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(tabId, 128);
    if (!safeId) return;
    tabs.duplicateTab(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.NAV_GO, (event, input: unknown, tabId?: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeInput = assertNonEmptyString(input, 4096);
    if (!safeInput) return;
    const safeTabId = tabId === undefined ? undefined : assertNonEmptyString(tabId, 128) ?? undefined;
    tabs.navigate(safeInput, safeTabId);
  });

  ipcMain.handle(IPC_CHANNELS.NAV_BACK, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.goBack();
  });

  ipcMain.handle(IPC_CHANNELS.NAV_FORWARD, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.goForward();
  });

  ipcMain.handle(IPC_CHANNELS.NAV_RELOAD, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.reload();
  });

  ipcMain.handle(IPC_CHANNELS.NAV_STOP, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.stop();
  });

  ipcMain.handle(IPC_CHANNELS.NAV_HOME, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.goHome();
  });

  ipcMain.handle(IPC_CHANNELS.ZOOM_IN, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.zoomIn();
  });

  ipcMain.handle(IPC_CHANNELS.ZOOM_OUT, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.zoomOut();
  });

  ipcMain.handle(IPC_CHANNELS.ZOOM_RESET, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.zoomReset();
  });

  ipcMain.handle(IPC_CHANNELS.FIND_START, (event, query: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeQuery = assertString(query, 512);
    if (safeQuery === null) return;
    tabs.findInPage(safeQuery);
  });

  ipcMain.handle(IPC_CHANNELS.FIND_NEXT, (event, forward: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeForward = assertBoolean(forward);
    if (safeForward === null) return;
    tabs.findNext(safeForward);
  });

  ipcMain.handle(IPC_CHANNELS.FIND_STOP, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    tabs.stopFind();
  });

  ipcMain.on(IPC_CHANNELS.VIEW_SET_OVERLAY, (event, insets: unknown) => {
    if (!assertTrusted(event)) return;
    const safeInsets = assertOverlayInsets(insets);
    if (!safeInsets) return;
    tabs.setOverlayInsets(safeInsets);
  });

  ipcMain.handle(IPC_CHANNELS.WIN_MINIMIZE, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    getMainWindow()?.minimize();
  });

  ipcMain.handle(IPC_CHANNELS.WIN_MAXIMIZE_TOGGLE, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const win = getMainWindow();
    if (!win) return;
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
    emitState();
  });

  ipcMain.handle(IPC_CHANNELS.WIN_CLOSE, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    getMainWindow()?.close();
  });

  ipcMain.handle(IPC_CHANNELS.WIN_FULLSCREEN_TOGGLE, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const win = getMainWindow();
    if (!win) return;
    win.setFullScreen(!win.isFullScreen());
    emitState();
  });

  ipcMain.handle(IPC_CHANNELS.WIN_OPEN_DEVTOOLS, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const wc = tabs.getActiveWebContents();
    if (wc) {
      wc.openDevTools({ mode: 'detach' });
    }
  });

  ipcMain.handle(IPC_CHANNELS.BOOKMARK_LIST, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return store.getBookmarks();
  });

  ipcMain.handle(IPC_CHANNELS.BOOKMARK_ADD, (event, title: unknown, url: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeTitle = assertNonEmptyString(title, 512);
    const safeUrl = assertSafeBookmarkUrl(url);
    if (!safeTitle || !safeUrl) return store.getBookmarks();
    const list = store.addBookmark(safeTitle, safeUrl);
    emitState();
    return list;
  });

  ipcMain.handle(IPC_CHANNELS.BOOKMARK_REMOVE, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return store.getBookmarks();
    const list = store.removeBookmark(safeId);
    emitState();
    return list;
  });

  ipcMain.handle(IPC_CHANNELS.BOOKMARK_UPDATE, (event, id: unknown, title: unknown, url: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    const safeTitle = assertNonEmptyString(title, 512);
    const safeUrl = assertSafeBookmarkUrl(url);
    if (!safeId || !safeTitle || !safeUrl) return store.getBookmarks();
    const list = store.updateBookmark(safeId, safeTitle, safeUrl);
    emitState();
    return list;
  });

  ipcMain.handle(IPC_CHANNELS.HISTORY_LIST, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return store.getHistory();
  });

  ipcMain.handle(IPC_CHANNELS.HISTORY_SEARCH, (event, query: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeQuery = assertString(query, 512);
    if (safeQuery === null) return store.getHistory();
    return store.searchHistory(safeQuery);
  });

  ipcMain.handle(IPC_CHANNELS.HISTORY_DELETE, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return store.getHistory();
    return store.deleteHistoryEntry(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.HISTORY_CLEAR, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return store.clearHistory();
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOAD_LIST, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return store.getDownloads();
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOAD_CANCEL, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return;
    downloads.cancel(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOAD_OPEN_FILE, async (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return;
    await downloads.openFile(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOAD_SHOW_IN_FOLDER, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return;
    downloads.showInFolder(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.DOWNLOAD_CLEAR_COMPLETED, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return downloads.clearCompleted();
  });

  ipcMain.handle(
    IPC_CHANNELS.PERMISSION_RESPOND,
    (event, requestId: unknown, decision: unknown, remember: unknown) => {
      if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
      const safeId = assertNonEmptyString(requestId, 128);
      const safeDecision = assertPermissionDecision(decision);
      const safeRemember = assertBoolean(remember);
      if (!safeId || !safeDecision || safeRemember === null) return;
      security.respondPermission(safeId, safeDecision, safeRemember);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.PERMISSION_RESET_SITE,
    (event, origin: unknown, permission?: unknown) => {
      if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
      const safeOrigin = assertOrigin(origin);
      if (!safeOrigin) return store.getSettings();
      const safePerm =
        permission === undefined ? undefined : assertPermissionKind(permission) ?? undefined;
      const updated = store.resetSitePermission(safeOrigin, safePerm);
      emitState();
      return updated;
    }
  );

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return store.getSettings();
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_UPDATE, (event, rawPatch: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const patch = sanitizeSettingsPatch(rawPatch);
    if (!patch) return store.getSettings();
    const updated = store.updateSettings(patch);
    emitState();
    return updated;
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_PICK_DOWNLOAD_DIR, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const win = getMainWindow();
    const result = win
      ? await dialog.showOpenDialog(win, {
          title: 'Choose download folder',
          properties: ['openDirectory', 'createDirectory'],
          defaultPath: store.getSettings().downloadDir,
        })
      : await dialog.showOpenDialog({
          title: 'Choose download folder',
          properties: ['openDirectory', 'createDirectory'],
          defaultPath: store.getSettings().downloadDir,
        });
    if (result.canceled || result.filePaths.length === 0) return null;
    const updated = store.updateSettings({ downloadDir: result.filePaths[0] });
    emitState();
    return updated;
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_DEFAULT_BROWSER_STATUS, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return {
      http: app.isDefaultProtocolClient('http'),
      https: app.isDefaultProtocolClient('https'),
    };
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_DEFAULT_BROWSER, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    app.setAsDefaultProtocolClient('http');
    app.setAsDefaultProtocolClient('https');
    return {
      http: app.isDefaultProtocolClient('http'),
      https: app.isDefaultProtocolClient('https'),
    };
  });

  // AIO Net handlers
  ipcMain.handle(IPC_CHANNELS.AIO_NET_SET_ENABLED, async (event, enabled: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeEnabled = assertBoolean(enabled);
    if (safeEnabled === null) return;
    store.updateSettings({ aioNetEnabled: safeEnabled });
    if (safeEnabled) {
      await aioNet.start();
    } else {
      await aioNet.disable();
    }
    emitState();
  });

  ipcMain.handle(IPC_CHANNELS.AIO_NET_RESTART, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    store.updateSettings({ aioNetEnabled: true });
    const ok = await aioNet.start();
    if (ok) {
      ensureInitialTab();
    }
    emitState();
  });

  ipcMain.handle(IPC_CHANNELS.AIO_NET_CONTINUE_DIRECT, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    await aioNet.continueWithoutEngine();
    ensureInitialTab();
    emitState();
  });

  ipcMain.handle(IPC_CHANNELS.AIO_NET_REFRESH_STATS, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    aioNet.sendStats();
  });

  // AIO Clean handlers
  ipcMain.handle(IPC_CHANNELS.AIO_CLEAN_SET_ENABLED, (event, enabled: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeEnabled = assertBoolean(enabled);
    if (safeEnabled === null) return;
    store.updateSettings({ aioCleanEnabled: safeEnabled });
    aioClean.setEnabled(safeEnabled);
    broadcastYouTubeConfig();
    emitState();
  });

  ipcMain.handle(IPC_CHANNELS.AIO_CLEAN_ADD_EXCEPTION, (event, site: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeRaw = assertNonEmptyString(site, 512);
    if (!safeRaw) return store.getSettings().aioCleanExceptions;
    const host = normalizeSiteHost(safeRaw);
    if (!host) return store.getSettings().aioCleanExceptions;
    const list = store.addAioCleanException(host);
    aioClean.setExceptions(list);
    broadcastYouTubeConfig();
    emitState();
    return list;
  });

  ipcMain.handle(IPC_CHANNELS.AIO_CLEAN_REMOVE_EXCEPTION, (event, site: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeRaw = assertNonEmptyString(site, 512);
    if (!safeRaw) return store.getSettings().aioCleanExceptions;
    const host = normalizeSiteHost(safeRaw) ?? safeRaw.toLowerCase();
    const list = store.removeAioCleanException(host);
    aioClean.setExceptions(list);
    broadcastYouTubeConfig();
    emitState();
    return list;
  });

  ipcMain.handle(IPC_CHANNELS.AIO_CLEAN_REBUILD_CACHE, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    await aioClean.rebuildCache();
    emitState();
  });

  // Strictly scoped read-only config for YouTube fallback preload on *.youtube.com only.
  ipcMain.handle(IPC_CHANNELS.YT_FALLBACK_GET_CONFIG, (event) => {
    const senderUrl = event.senderFrame?.url || event.sender.getURL();
    const tabId = tabs.getTabIdForWebContents(event.sender);
    if (!tabId || !isYouTubeUrl(senderUrl)) {
      return { enabled: false, exceptions: [] };
    }
    return {
      enabled: aioClean.isEnabled(),
      exceptions: aioClean.getExceptions(),
    };
  });

  // Password vault handlers (trusted chrome UI only)
  ipcMain.handle(IPC_CHANNELS.VAULT_LIST, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    return vault.listSummaries();
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_REVEAL, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return null;
    return vault.revealPassword(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_COPY, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return false;
    return vault.copyPassword(safeId);
  });

  ipcMain.handle(
    IPC_CHANNELS.VAULT_UPDATE,
    (event, id: unknown, username: unknown, newPassword?: unknown) => {
      if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
      const safeId = assertNonEmptyString(id, 128);
      const safeUsername = assertNonEmptyString(username, 256);
      if (!safeId || !safeUsername) return vault.listSummaries();
      let safePassword: string | undefined;
      if (newPassword !== undefined && newPassword !== null) {
        if (typeof newPassword !== 'string' || newPassword.length > 4096) {
          return vault.listSummaries();
        }
        safePassword = newPassword.length > 0 ? newPassword : undefined;
      }
      return vault.updateEntry(safeId, safeUsername, safePassword);
    }
  );

  ipcMain.handle(IPC_CHANNELS.VAULT_DELETE, (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return vault.listSummaries();
    return vault.deleteEntry(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_PROMPT_RESPOND, (event, promptId: unknown, action: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(promptId, 128);
    if (!safeId || typeof action !== 'string' || !PROMPT_ACTIONS.has(action)) return;
    vault.respondPrompt(safeId, action as PasswordPromptAction);
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_REMOVE_NEVER_SITE, (event, origin: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeOrigin = assertNonEmptyString(origin, 512);
    if (!safeOrigin) return;
    vault.removeNeverSite(safeOrigin);
  });

  // Scoped web preload vault handlers (top-frame HTTPS only; origin strictly from senderFrame.url)
  ipcMain.handle(IPC_CHANNELS.VAULT_LOGIN_SUBMITTED, (event, payload: unknown) => {
    const tabId = tabs.getTabIdForWebContents(event.sender);
    if (!tabId) return;
    const isTopFrame = Boolean(event.senderFrame && event.senderFrame === event.sender.mainFrame);
    const frameUrl = event.senderFrame?.url ?? '';
    if (!isEligibleForAutofill(frameUrl, isTopFrame)) return;
    if (!payload || typeof payload !== 'object') return;
    const rec = payload as Record<string, unknown>;
    const username = assertNonEmptyString(rec.username, 256);
    if (!username || typeof rec.password !== 'string' || !rec.password || rec.password.length > 4096) {
      return;
    }
    vault.handleLoginSubmission(tabId, frameUrl, isTopFrame, username, rec.password);
  });

  ipcMain.handle(IPC_CHANNELS.VAULT_GET_AUTOFILL, (event) => {
    const tabId = tabs.getTabIdForWebContents(event.sender);
    if (!tabId) return null;
    const isTopFrame = Boolean(event.senderFrame && event.senderFrame === event.sender.mainFrame);
    const frameUrl = event.senderFrame?.url ?? '';
    if (!isEligibleForAutofill(frameUrl, isTopFrame)) return null;
    return vault.getAutofillCredential(frameUrl, isTopFrame);
  });

  // Clear browsing data (trusted chrome UI only)
  ipcMain.handle(IPC_CHANNELS.DATA_CLEAR, async (event, rawOptions: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    if (!rawOptions || typeof rawOptions !== 'object') return;
    const obj = rawOptions as Record<string, unknown>;
    const history = assertBoolean(obj.history);
    const cookies = assertBoolean(obj.cookies);
    const cache = assertBoolean(obj.cache);
    const passwords = assertBoolean(obj.passwords);
    if (history === null || cookies === null || cache === null || passwords === null) return;
    await clearBrowsingData(
      { history, cookies, cache, passwords },
      { store, webSession, vault }
    );
    emitState();
  });

  // Dangerous site warning handlers (trusted chrome UI only)
  ipcMain.handle(IPC_CHANNELS.BADWARE_PROCEED, (event, tabId: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(tabId, 128);
    if (!safeId) return;
    tabs.proceedPastWarning(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.BADWARE_BACK_TO_SAFETY, (event, tabId: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(tabId, 128);
    if (!safeId) return;
    tabs.badwareBackToSafety(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.BADWARE_REBUILD, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    await badware.rebuildList();
  });

  // Auto-updater handlers (trusted chrome UI only)
  ipcMain.handle(IPC_CHANNELS.UPDATE_CHECK, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    await updater.checkForUpdates();
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_DOWNLOAD, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    await updater.downloadUpdate();
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_INSTALL, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    updater.installUpdate();
  });

  // Bundled THIRD_PARTY_NOTICES.md reader (trusted chrome UI only)
  ipcMain.handle(IPC_CHANNELS.LICENSES_GET_TEXT, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const candidates = [
      path.join(process.resourcesPath, 'THIRD_PARTY_NOTICES.md'),
      path.join(app.getAppPath(), 'THIRD_PARTY_NOTICES.md'),
      path.join(process.cwd(), 'THIRD_PARTY_NOTICES.md'),
    ];
    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          return fs.readFileSync(candidate, 'utf-8');
        }
      } catch {
        // Try next candidate
      }
    }
    return '';
  });

  // Chrome extension management handlers (trusted chrome UI only)
  ipcMain.handle(IPC_CHANNELS.EXT_INSTALL_FROM_INPUT, async (event, rawInput: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeInput = assertNonEmptyString(rawInput, 1024);
    if (!safeInput) {
      return { ok: false, error: 'Invalid Chrome Web Store URL or extension ID.' };
    }
    return extensionHost.installFromInput(safeInput);
  });

  ipcMain.handle(IPC_CHANNELS.EXT_SET_ENABLED, async (event, id: unknown, enabled: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    const safeEnabled = assertBoolean(enabled);
    if (!safeId || safeEnabled === null) return;
    await extensionHost.setExtensionEnabled(safeId, safeEnabled);
  });

  ipcMain.handle(IPC_CHANNELS.EXT_REMOVE, async (event, id: unknown) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    const safeId = assertNonEmptyString(id, 128);
    if (!safeId) return;
    await extensionHost.removeExtension(safeId);
  });

  ipcMain.handle(IPC_CHANNELS.EXT_CHECK_UPDATES, async (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    await extensionHost.checkForUpdates();
  });

  ipcMain.handle(IPC_CHANNELS.EXT_OPEN_STORE, (event) => {
    if (!assertTrusted(event)) throw new Error('Untrusted IPC sender');
    extensionHost.openStore();
  });
}
