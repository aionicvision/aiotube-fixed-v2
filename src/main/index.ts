import path from 'node:path';
import { app, BrowserWindow, session } from 'electron';
import { HOME_URL, type BrowserStateSnapshot } from '../shared/types';
import { createInitialAioCleanState, isYouTubeUrl } from '../shared/adblock';
import { createInitialAioNetState } from '../shared/aionet';
import { createInitialBadwareState } from '../shared/badware';
import { IPC_CHANNELS } from '../shared/ipcChannels';
import { isTrustedChromeSenderUrl } from '../shared/security';
import { isAllowedWebUrl } from '../shared/url';
import { createInitialExtensionsState } from '../shared/extensions';
import { createInitialVaultState } from '../shared/vault';
import { createInitialUpdaterState } from '../shared/updater';
import { BadwareGuard } from './badware';
import { AioCleanBlocker } from './blocker';
import { DownloadManager } from './downloads';
import { AioNetEngine } from './engine';
import { ExtensionHost } from './extensions';
import { registerIpcHandlers } from './ipc';
import { SecurityManager } from './security';
import { BrowserStore } from './storage';
import { TabManager } from './tabs';
import { AppUpdater } from './updater';
import { PasswordVault } from './vault';

const WEB_PARTITION = 'persist:aiotube';

// Disable QUIC before app is ready so traffic flows reliably through AIO Net SOCKS5 proxy.
app.commandLine.appendSwitch('disable-quic');

// Enforce single instance before creating any windows.
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  let mainWindow: BrowserWindow | null = null;
  let store: BrowserStore | null = null;
  let tabs: TabManager | null = null;
  let security: SecurityManager | null = null;
  let downloads: DownloadManager | null = null;
  let aioNet: AioNetEngine | null = null;
  let aioClean: AioCleanBlocker | null = null;
  let vault: PasswordVault | null = null;
  let badware: BadwareGuard | null = null;
  let updater: AppUpdater | null = null;
  let extensionHost: ExtensionHost | null = null;

  const devRendererUrl = process.env.ELECTRON_RENDERER_URL;
  const isDev = Boolean(devRendererUrl);

  function extractHttpUrlFromArgs(argv: string[]): string | null {
    for (const arg of argv.slice(1)) {
      if (isAllowedWebUrl(arg)) {
        return arg;
      }
    }
    return null;
  }

  function getStateSnapshot(): BrowserStateSnapshot {
    const settings = store!.getSettings();
    return {
      tabs: tabs?.getTabInfos() ?? [],
      activeTabId: tabs?.getActiveTabId() ?? null,
      canReopenClosedTab: tabs?.getCanReopenClosedTab() ?? false,
      isFullscreen: mainWindow?.isFullScreen() ?? false,
      isMaximized: mainWindow?.isMaximized() ?? false,
      settings,
      bookmarks: store!.getBookmarks(),
      downloads: store!.getDownloads(),
      find: tabs?.getFindState() ?? {
        active: false,
        query: '',
        activeMatchOrdinal: 0,
        matches: 0,
      },
      pendingPermission: security?.getPendingPermission() ?? null,
      pendingPassword: vault?.getPendingPrompt() ?? null,
      aioNet: aioNet?.getState() ?? createInitialAioNetState(settings.aioNetEnabled),
      aioClean:
        aioClean?.getState() ??
        createInitialAioCleanState(settings.aioCleanEnabled, settings.aioCleanExceptions),
      vault: vault?.getState() ?? createInitialVaultState(),
      badware: badware?.getState() ?? createInitialBadwareState(),
      updater: updater?.getState() ?? createInitialUpdaterState(app.getVersion()),
      extensions:
        extensionHost?.getState() ??
        createInitialExtensionsState(store!.getDisabledExtensionIds()),
    };
  }

  function broadcastYouTubeConfig(): void {
    if (!tabs || !aioClean) return;
    const config = {
      enabled: aioClean.isEnabled(),
      exceptions: aioClean.getExceptions(),
    };
    for (const wc of tabs.getAllWebContents()) {
      if (isYouTubeUrl(wc.getURL())) {
        wc.send(IPC_CHANNELS.YT_FALLBACK_CONFIG_CHANGED, config);
      }
    }
  }

  function emitState(): void {
    if (!mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.isDestroyed()) return;
    mainWindow.webContents.send(IPC_CHANNELS.STATE_CHANGED, getStateSnapshot());
  }

  function bindGlobalShortcutsToWindow(win: BrowserWindow): void {
    const attach = (wc: Electron.WebContents) => {
      wc.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown' || !tabs) return;
        const ctrl = input.control || input.meta;
        const key = input.key.toLowerCase();

        if (ctrl && key === 't') {
          event.preventDefault();
          tabs.createTab(HOME_URL, { activate: true });
        } else if (ctrl && input.shift && key === 't') {
          event.preventDefault();
          tabs.reopenClosedTab();
        } else if (ctrl && key === 'w') {
          event.preventDefault();
          const activeId = tabs.getActiveTabId();
          if (activeId) tabs.closeTab(activeId);
        } else if (ctrl && key === 'l') {
          event.preventDefault();
          win.webContents.send(IPC_CHANNELS.UI_FOCUS_ADDRESS_BAR);
        } else if (ctrl && key === 'r') {
          event.preventDefault();
          tabs.reload();
        } else if (key === 'f5') {
          event.preventDefault();
          tabs.reload();
        } else if (input.alt && key === 'arrowleft') {
          event.preventDefault();
          tabs.goBack();
        } else if (input.alt && key === 'arrowright') {
          event.preventDefault();
          tabs.goForward();
        } else if (ctrl && key === 'f') {
          event.preventDefault();
          win.webContents.send(IPC_CHANNELS.UI_TOGGLE_FIND);
        } else if (ctrl && key === 'h') {
          event.preventDefault();
          tabs.createTab('aiotube://app/history', { activate: true });
        } else if (ctrl && key === 'j') {
          event.preventDefault();
          tabs.createTab('aiotube://app/downloads', { activate: true });
        } else if (ctrl && input.shift && key === 'b') {
          event.preventDefault();
          const next = !store!.getSettings().showBookmarksBar;
          store!.updateSettings({ showBookmarksBar: next });
          emitState();
        } else if (ctrl && (key === '=' || key === '+')) {
          event.preventDefault();
          tabs.zoomIn();
        } else if (ctrl && key === '-') {
          event.preventDefault();
          tabs.zoomOut();
        } else if (ctrl && key === '0') {
          event.preventDefault();
          tabs.zoomReset();
        } else if (ctrl && key === 'tab') {
          event.preventDefault();
          tabs.cycleTab(input.shift ? -1 : 1);
        } else if (ctrl && /^[1-9]$/.test(key)) {
          event.preventDefault();
          tabs.selectTabByIndex(Number(key));
        } else if (key === 'f11') {
          event.preventDefault();
          win.setFullScreen(!win.isFullScreen());
          emitState();
        } else if (key === 'f12' || (ctrl && input.shift && key === 'i')) {
          event.preventDefault();
          tabs.getActiveWebContents()?.openDevTools({ mode: 'detach' });
        } else if (key === 'escape') {
          if (tabs.getFindState().active) {
            tabs.stopFind();
          }
        }
      });
    };

    attach(win.webContents);
    tabs?.registerObserver({
      onTabCreated: (_id, wc) => attach(wc),
    });
  }

  function createMainWindow(): BrowserWindow {
    const bounds = store!.getWindowBounds();
    const chromePreloadPath = path.join(__dirname, '../preload/chrome.cjs');

    const win = new BrowserWindow({
      x: bounds.x,
      y: bounds.y,
      width: Math.max(820, bounds.width),
      height: Math.max(560, bounds.height),
      minWidth: 820,
      minHeight: 560,
      frame: false,
      title: 'aiotube',
      backgroundColor: '#0f172a',
      show: false,
      webPreferences: {
        preload: chromePreloadPath,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webSecurity: true,
        allowRunningInsecureContent: false,
      },
    });

    if (bounds.isMaximized) {
      win.maximize();
    }

    // Prevent the chrome window from navigating away from the bundled UI.
    win.webContents.on('will-navigate', (details) => {
      if (!isTrustedChromeSenderUrl(details.url, devRendererUrl)) {
        details.preventDefault();
      }
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

    const persistBounds = () => {
      if (!win || win.isDestroyed() || !store) return;
      const isMaximized = win.isMaximized();
      const b = isMaximized ? win.getNormalBounds() : win.getBounds();
      store.setWindowBounds({
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
        isMaximized,
      });
    };

    win.on('resize', () => {
      tabs?.layoutActiveView();
      persistBounds();
    });
    win.on('move', persistBounds);
    win.on('maximize', () => {
      tabs?.layoutActiveView();
      persistBounds();
      emitState();
    });
    win.on('unmaximize', () => {
      tabs?.layoutActiveView();
      persistBounds();
      emitState();
    });
    win.on('enter-full-screen', () => {
      tabs?.layoutActiveView();
      emitState();
    });
    win.on('leave-full-screen', () => {
      tabs?.layoutActiveView();
      emitState();
    });

    win.once('ready-to-show', () => {
      win.show();
    });

    if (devRendererUrl) {
      void win.loadURL(devRendererUrl);
    } else {
      void win.loadFile(path.join(__dirname, '../renderer/index.html'));
    }

    return win;
  }

  app.on('second-instance', (_event, argv) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    const url = extractHttpUrlFromArgs(argv);
    if (url && tabs) {
      tabs.createTab(url, { activate: true });
    }
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId('org.aiotube.browser');

    store = new BrowserStore();
    const settings = store.getSettings();
    const webSession = session.fromPartition(WEB_PARTITION, { cache: true });
    const webPreloadPath = path.join(__dirname, '../preload/web.cjs');

    security = new SecurityManager(
      store,
      () => mainWindow,
      () => emitState(),
      devRendererUrl
    );
    security.hardenChromeSession(session.defaultSession, isDev);
    security.configureWebSession(webSession, (wc) => tabs?.getTabIdForWebContents(wc) ?? null);

    downloads = new DownloadManager(store, () => emitState());
    downloads.attachToSession(webSession);

    aioNet = new AioNetEngine(webSession, settings.aioNetEnabled, () => emitState());
    aioClean = new AioCleanBlocker(
      webSession,
      settings.aioCleanEnabled,
      settings.aioCleanExceptions,
      () => emitState()
    );
    vault = new PasswordVault(() => emitState());
    badware = new BadwareGuard(webSession, () => emitState());
    updater = new AppUpdater(() => emitState());
    extensionHost = new ExtensionHost({
      webSession,
      chromeSession: session.defaultSession,
      store,
      getMainWindow: () => mainWindow,
      getTabs: () => tabs,
      onChanged: () => emitState(),
    });

    tabs = new TabManager({
      getMainWindow: () => mainWindow,
      webSession,
      webPreloadPath,
      store,
      security,
      badware,
      getExtensionMenuItems: (wc, params) => extensionHost?.getContextMenuItems(wc, params) ?? [],
      onTabClosed: (tabId) => vault?.denyPromptsForTab(tabId),
      onChanged: () => emitState(),
    });

    tabs.registerObserver({
      onTabCreated: (_id, wc) => {
        aioClean?.registerWebContents(wc);
        extensionHost?.addTab(wc);
      },
      onTabSelected: (_id, wc) => {
        if (wc) {
          aioClean?.setLastActiveWebContents(wc);
          extensionHost?.selectTab(wc);
        }
      },
      onTabRemoved: (_id, wc) => {
        if (wc) {
          extensionHost?.removeTab(wc);
        }
      },
    });

    const ensureInitialTab = () => {
      if (!tabs || !store || tabs.getTabInfos().length > 0) return;
      const startupUrl = extractHttpUrlFromArgs(process.argv);
      const currentSettings = store.getSettings();
      if (currentSettings.restoreTabsOnStartup && store.getLastSessionUrls().length > 0) {
        for (const url of store.getLastSessionUrls()) {
          tabs.createTab(url, { activate: true });
        }
        if (startupUrl) {
          tabs.createTab(startupUrl, { activate: true });
        }
      } else {
        tabs.createTab(startupUrl ?? HOME_URL, { activate: true });
      }
    };

    registerIpcHandlers({
      getMainWindow: () => mainWindow,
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
    });

    mainWindow = createMainWindow();
    bindGlobalShortcutsToWindow(mainWindow);

    // Wait for AIO Net proxy to be ready (or fail explicitly) BEFORE loading the first page.
    let netReady = true;
    if (settings.aioNetEnabled) {
      netReady = await aioNet.start();
    } else {
      await webSession.setProxy({ mode: 'direct' });
    }

    // Initialize extension host, AIO Clean, and badware guard using persist:aiotube session.
    await extensionHost.init();
    void aioClean.init();
    void badware.init();

    // Only load the first page after AIO Net is ready or explicitly disabled.
    if (netReady) {
      ensureInitialTab();
    }
  });

  app.on('before-quit', () => {
    vault?.dispose();
    tabs?.destroyAll();
    void aioNet?.shutdown();
    store?.flushSync();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
