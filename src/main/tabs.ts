import crypto from 'node:crypto';
import {
  WebContentsView,
  type BrowserWindow,
  type BrowserWindowConstructorOptions,
  type Session,
  type WebContents,
} from 'electron';
import {
  HOME_URL,
  type ChromeOverlayInsets,
  type FindState,
  type InternalPageRoute,
  type TabInfo,
} from '../shared/types';
import { isChromeWebStoreUrl } from '../shared/extensions';
import { ClosedTabStack } from '../shared/storageHelpers';
import { sanitizeChromeWebStoreUserAgent, sanitizeUserAgent } from '../shared/security';
import {
  buildInternalUrl,
  isAllowedWebUrl,
  isBlockedWebNavigation,
  isExternalProtocol,
  parseInternalRoute,
  resolveAddressBarInput,
} from '../shared/url';
import { attachWebContextMenu } from './contextMenu';
import type { BadwareGuard } from './badware';
import type { SecurityManager } from './security';
import type { BrowserStore } from './storage';

const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];

interface TabRecord {
  id: string;
  view: WebContentsView | null;
  title: string;
  url: string;
  favicon?: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  zoomFactor: number;
  isInternal: boolean;
  internalRoute: InternalPageRoute | null;
  warningUrl: string | null;
  isPopup: boolean;
  isPinned: boolean;
}

/**
 * Hooks for Stage 5 extension host integration (`addTab`, `selectTab`, `removeTab`).
 */
export interface TabLifecycleObserver {
  onTabCreated?: (tabId: string, webContents: WebContents, isPopup: boolean) => void;
  onTabSelected?: (tabId: string, webContents: WebContents | null) => void;
  onTabRemoved?: (tabId: string, webContents: WebContents | null) => void;
}

export class TabManager {
  private readonly getMainWindow: () => BrowserWindow | null;
  private readonly webSession: Session;
  private readonly webPreloadPath: string;
  private readonly store: BrowserStore;
  private readonly security: SecurityManager;
  private readonly badware?: BadwareGuard;
  private readonly getExtensionMenuItems?: (
    wc: WebContents,
    params: Electron.ContextMenuParams
  ) => Electron.MenuItem[];
  private readonly onTabClosed?: (tabId: string) => void;
  private readonly onChanged: () => void;

  private readonly tabs: TabRecord[] = [];
  private readonly closedTabs = new ClosedTabStack();
  private readonly observers = new Set<TabLifecycleObserver>();

  private activeTabId: string | null = null;
  private overlay: ChromeOverlayInsets = { top: 88, bottom: 0, hidden: false };
  private isHtmlFullscreen = false;
  private findState: FindState = {
    active: false,
    query: '',
    activeMatchOrdinal: 0,
    matches: 0,
  };

  constructor(options: {
    getMainWindow: () => BrowserWindow | null;
    webSession: Session;
    webPreloadPath: string;
    store: BrowserStore;
    security: SecurityManager;
    badware?: BadwareGuard;
    getExtensionMenuItems?: (
      wc: WebContents,
      params: Electron.ContextMenuParams
    ) => Electron.MenuItem[];
    onTabClosed?: (tabId: string) => void;
    onChanged: () => void;
  }) {
    this.getMainWindow = options.getMainWindow;
    this.webSession = options.webSession;
    this.webPreloadPath = options.webPreloadPath;
    this.store = options.store;
    this.security = options.security;
    this.badware = options.badware;
    this.getExtensionMenuItems = options.getExtensionMenuItems;
    this.onTabClosed = options.onTabClosed;
    this.onChanged = options.onChanged;
  }

  registerObserver(observer: TabLifecycleObserver): () => void {
    this.observers.add(observer);
    return () => {
      this.observers.delete(observer);
    };
  }

  getActiveTabId(): string | null {
    return this.activeTabId;
  }

  getCanReopenClosedTab(): boolean {
    return this.closedTabs.canReopen;
  }

  getFindState(): FindState {
    return this.findState;
  }

  getTabInfos(): TabInfo[] {
    return this.tabs.map((t) => ({
      id: t.id,
      title: t.title,
      url: t.url,
      favicon: t.favicon,
      isLoading: t.isLoading,
      canGoBack: t.canGoBack,
      canGoForward: t.canGoForward,
      zoomFactor: t.zoomFactor,
      isInternal: t.isInternal,
      internalRoute: t.internalRoute,
      warningUrl: t.warningUrl,
      isPopup: t.isPopup,
      isPinned: t.isPinned,
    }));
  }

  getOpenWebUrls(): string[] {
    return this.tabs.filter((t) => !t.isInternal && isAllowedWebUrl(t.url)).map((t) => t.url);
  }

  getTabIdForWebContents(wc: WebContents): string | null {
    const match = this.tabs.find((t) => t.view?.webContents === wc);
    return match?.id ?? null;
  }

  getWebContentsById(tabId: string): WebContents | null {
    const tab = this.tabs.find((t) => t.id === tabId);
    if (!tab?.view || tab.view.webContents.isDestroyed()) return null;
    return tab.view.webContents;
  }

  getActiveWebContents(): WebContents | null {
    const active = this.getActiveTab();
    if (!active || !active.view || active.view.webContents.isDestroyed()) return null;
    return active.view.webContents;
  }

  getAllWebContents(): WebContents[] {
    const list: WebContents[] = [];
    for (const tab of this.tabs) {
      if (tab.view && !tab.view.webContents.isDestroyed()) {
        list.push(tab.view.webContents);
      }
    }
    return list;
  }

  setOverlayInsets(insets: ChromeOverlayInsets): void {
    this.overlay = insets;
    this.layoutActiveView();
  }

  private getActiveTab(): TabRecord | null {
    if (!this.activeTabId) return null;
    return this.tabs.find((t) => t.id === this.activeTabId) ?? null;
  }

  private getInternalTitle(route: InternalPageRoute): string {
    switch (route) {
      case 'bookmarks':
        return 'Bookmarks';
      case 'history':
        return 'History';
      case 'downloads':
        return 'Downloads';
      case 'settings':
        return 'Settings';
      case 'passwords':
        return 'Passwords';
      case 'clear-data':
        return 'Clear browsing data';
      case 'licenses':
        return 'Licenses';
      case 'extensions':
        return 'Extensions';
    }
  }

  private showWarning(record: TabRecord, blockedUrl: string): void {
    record.warningUrl = blockedUrl;
    record.url = blockedUrl;
    record.title = 'Dangerous site warning';
    record.isLoading = false;
    this.layoutActiveView();
    this.onChanged();
  }

  proceedPastWarning(tabId: string): void {
    const tab = this.tabs.find((t) => t.id === tabId);
    if (!tab || !tab.warningUrl) return;
    const targetUrl = tab.warningUrl;
    this.badware?.allowOnce(tab.id, targetUrl);
    tab.warningUrl = null;
    this.navigate(targetUrl, tab.id);
  }

  badwareBackToSafety(tabId: string): void {
    const tab = this.tabs.find((t) => t.id === tabId);
    if (!tab) return;
    const blockedUrl = tab.warningUrl;
    tab.warningUrl = null;

    const wc = tab.view?.webContents;
    if (wc && !wc.isDestroyed()) {
      const currentUrl = wc.getURL();
      if (currentUrl && currentUrl !== 'about:blank' && currentUrl !== blockedUrl && !this.badware?.isBlocked(tab.id, currentUrl)) {
        tab.url = currentUrl;
        tab.title = wc.getTitle() || currentUrl;
        this.layoutActiveView();
        this.onChanged();
        return;
      }
      if (wc.navigationHistory.canGoBack()) {
        wc.navigationHistory.goBack();
        this.layoutActiveView();
        this.onChanged();
        return;
      }
    }

    this.navigate(HOME_URL, tab.id);
  }

  private buildHardenedWebPreferences(
    inherited?: Electron.WebPreferences
  ): Electron.WebPreferences {
    return {
      ...(inherited ?? {}),
      preload: this.webPreloadPath,
      session: this.webSession,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      spellcheck: true,
    };
  }

  private applyUserAgentForUrl(wc: WebContents, url: string): void {
    if (wc.isDestroyed()) return;
    const baseUa = this.webSession.getUserAgent();
    const targetUa = isChromeWebStoreUrl(url)
      ? sanitizeChromeWebStoreUserAgent(baseUa)
      : sanitizeUserAgent(baseUa);
    if (wc.getUserAgent() !== targetUa) {
      wc.setUserAgent(targetUa);
    }
  }

  private createWebView(inheritedWebPreferences?: Electron.WebPreferences): WebContentsView {
    const view = new WebContentsView({
      webPreferences: this.buildHardenedWebPreferences(inheritedWebPreferences),
    });
    const wc = view.webContents;
    wc.setUserAgent(sanitizeUserAgent(wc.getUserAgent()));
    wc.setWebRTCIPHandlingPolicy('default_public_interface_only');
    wc.setBackgroundThrottling(true);
    return view;
  }

  private bindWebViewEvents(record: TabRecord, view: WebContentsView): void {
    const wc = view.webContents;

    this.security.guardWebContentsNavigation(wc, (targetUrl) => {
      if (this.badware?.isBlocked(record.id, targetUrl)) {
        this.showWarning(record, targetUrl);
        return true;
      }
      return false;
    });

    attachWebContextMenu(wc, this.getMainWindow, {
      openInNewTab: (url) => this.createTab(url, { activate: true }),
      goBack: () => this.goBack(),
      goForward: () => this.goForward(),
      reload: () => this.reload(),
      openDevTools: (target) => target.openDevTools({ mode: 'detach' }),
      getExtensionMenuItems: this.getExtensionMenuItems,
    });

    // Preserve window.opener for sign-in popups by using setWindowOpenHandler's createWindow.
    wc.setWindowOpenHandler(({ url }) => {
      if (isAllowedWebUrl(url) || url === 'about:blank') {
        return {
          action: 'allow',
          createWindow: (options: BrowserWindowConstructorOptions) => {
            return this.createPopupTab(url, options);
          },
        };
      }

      if (!isBlockedWebNavigation(url) && isExternalProtocol(url)) {
        void this.security.confirmExternalOpen(url);
      }

      return { action: 'deny' };
    });

    const syncNavigationMeta = () => {
      if (wc.isDestroyed()) return;
      const currentUrl = wc.getURL();
      if (currentUrl && currentUrl !== 'about:blank') {
        record.url = currentUrl;
      }
      record.canGoBack = wc.navigationHistory.canGoBack();
      record.canGoForward = wc.navigationHistory.canGoForward();
      record.zoomFactor = wc.getZoomFactor();
      this.onChanged();
    };

    wc.on('did-start-loading', () => {
      record.isLoading = true;
      this.onChanged();
    });

    wc.on('did-stop-loading', () => {
      record.isLoading = false;
      syncNavigationMeta();
    });

    wc.on('did-start-navigation', (details) => {
      if (details.isMainFrame) {
        this.applyUserAgentForUrl(wc, details.url);
      }
    });

    wc.on('did-navigate', (_e, url) => {
      record.warningUrl = null;
      record.url = url;
      this.applyUserAgentForUrl(wc, url);
      syncNavigationMeta();
    });

    wc.on('did-navigate-in-page', (_e, url) => {
      record.url = url;
      syncNavigationMeta();
    });

    wc.on('page-title-updated', (_e, title) => {
      record.title = title || record.url;
      if (isAllowedWebUrl(record.url)) {
        this.store.recordHistory(record.url, record.title);
      }
      this.onChanged();
    });

    wc.on('did-finish-load', () => {
      const url = wc.getURL();
      if (isAllowedWebUrl(url)) {
        record.url = url;
        this.store.recordHistory(url, wc.getTitle() || url);
      }
      syncNavigationMeta();
    });

    wc.on('page-favicon-updated', (_e, favicons) => {
      if (favicons.length > 0 && isAllowedWebUrl(favicons[0])) {
        record.favicon = favicons[0];
        this.onChanged();
      }
    });

    wc.on('found-in-page', (_e, result) => {
      if (this.activeTabId === record.id) {
        this.findState = {
          ...this.findState,
          activeMatchOrdinal: result.activeMatchOrdinal,
          matches: result.matches,
        };
        this.onChanged();
      }
    });

    wc.on('enter-html-full-screen', () => {
      const win = this.getMainWindow();
      this.isHtmlFullscreen = true;
      if (win && !win.isDestroyed()) {
        win.setFullScreen(true);
      }
      this.layoutActiveView();
      this.onChanged();
    });

    wc.on('leave-html-full-screen', () => {
      const win = this.getMainWindow();
      this.isHtmlFullscreen = false;
      if (win && !win.isDestroyed() && win.isFullScreen()) {
        win.setFullScreen(false);
      }
      this.layoutActiveView();
      this.onChanged();
    });

    wc.on('destroyed', () => {
      if (this.tabs.some((t) => t.id === record.id)) {
        this.closeTab(record.id);
      }
    });
  }

  private createPopupTab(url: string, options: BrowserWindowConstructorOptions): WebContents {
    const id = crypto.randomUUID();
    const view = this.createWebView(options.webPreferences);

    const record: TabRecord = {
      id,
      view,
      title: 'Loading...',
      url: url || 'about:blank',
      isLoading: true,
      canGoBack: false,
      canGoForward: false,
      zoomFactor: 1,
      isInternal: false,
      internalRoute: null,
      warningUrl: null,
      isPopup: true,
      isPinned: false,
    };

    this.tabs.push(record);
    this.bindWebViewEvents(record, view);

    for (const observer of this.observers) {
      observer.onTabCreated?.(id, view.webContents, true);
    }

    this.selectTab(id);
    return view.webContents;
  }

  createTab(rawUrl?: string, options?: { activate?: boolean }): string {
    const targetUrl = rawUrl ? resolveAddressBarInput(rawUrl) : HOME_URL;
    const internalRoute = parseInternalRoute(targetUrl);

    if (internalRoute) {
      const existing = this.tabs.find((t) => t.isInternal && t.internalRoute === internalRoute);
      if (existing) {
        this.selectTab(existing.id);
        return existing.id;
      }
    }

    const id = crypto.randomUUID();
    let view: WebContentsView | null = null;
    if (!internalRoute) {
      view = this.createWebView();
    }

    const record: TabRecord = {
      id,
      view,
      title: internalRoute ? this.getInternalTitle(internalRoute) : 'New Tab',
      url: internalRoute ? buildInternalUrl(internalRoute) : targetUrl,
      isLoading: !internalRoute,
      canGoBack: false,
      canGoForward: false,
      zoomFactor: 1,
      isInternal: internalRoute !== null,
      internalRoute,
      warningUrl: null,
      isPopup: false,
      isPinned: false,
    };

    this.tabs.push(record);

    if (view) {
      this.bindWebViewEvents(record, view);
      for (const observer of this.observers) {
        observer.onTabCreated?.(id, view.webContents, false);
      }
      if (this.badware?.isBlocked(record.id, targetUrl)) {
        this.showWarning(record, targetUrl);
      } else {
        this.applyUserAgentForUrl(view.webContents, targetUrl);
        void view.webContents.loadURL(targetUrl).catch(() => {
          record.isLoading = false;
          this.onChanged();
        });
      }
    }

    if (options?.activate !== false || !this.activeTabId) {
      this.selectTab(id);
    } else {
      this.onChanged();
    }

    return id;
  }

  selectTab(tabId: string): void {
    const target = this.tabs.find((t) => t.id === tabId);
    if (!target) return;

    this.stopFind();
    this.activeTabId = tabId;

    const win = this.getMainWindow();
    if (win && !win.isDestroyed()) {
      for (const tab of this.tabs) {
        if (!tab.view) continue;
        if (tab.id === tabId) {
          if (!win.contentView.children.includes(tab.view)) {
            win.contentView.addChildView(tab.view);
          }
        } else {
          if (win.contentView.children.includes(tab.view)) {
            win.contentView.removeChildView(tab.view);
          }
        }
      }
    }

    this.layoutActiveView();

    for (const observer of this.observers) {
      observer.onTabSelected?.(tabId, target.view?.webContents ?? null);
    }

    this.onChanged();
  }

  closeTab(tabId: string): void {
    const index = this.tabs.findIndex((t) => t.id === tabId);
    if (index === -1) return;

    const [removed] = this.tabs.splice(index, 1);
    this.closedTabs.push(removed.url);
    this.security.denyPermissionsForTab(tabId);
    this.badware?.clearTab(tabId);
    this.onTabClosed?.(tabId);

    const win = this.getMainWindow();
    const wc = removed.view?.webContents ?? null;

    for (const observer of this.observers) {
      observer.onTabRemoved?.(tabId, wc && !wc.isDestroyed() ? wc : null);
    }

    if (removed.view && win && !win.isDestroyed()) {
      if (win.contentView.children.includes(removed.view)) {
        win.contentView.removeChildView(removed.view);
      }
    }
    if (wc && !wc.isDestroyed()) {
      wc.close();
    }

    if (this.tabs.length === 0) {
      this.activeTabId = null;
      this.createTab(HOME_URL, { activate: true });
      return;
    }

    if (this.activeTabId === tabId) {
      const nextIndex = Math.min(index, this.tabs.length - 1);
      this.selectTab(this.tabs[nextIndex].id);
    } else {
      this.onChanged();
    }
  }

  reopenClosedTab(): void {
    const url = this.closedTabs.pop();
    if (!url) return;
    this.createTab(url, { activate: true });
  }

  duplicateTab(tabId: string): void {
    const tab = this.tabs.find((t) => t.id === tabId);
    if (!tab) return;
    this.createTab(tab.url, { activate: true });
  }

  navigate(rawInput: string, tabId?: string): void {
    const targetUrl = resolveAddressBarInput(rawInput);
    const route = parseInternalRoute(targetUrl);
    const targetTab = tabId
      ? this.tabs.find((t) => t.id === tabId)
      : this.getActiveTab();

    if (!targetTab) {
      this.createTab(targetUrl, { activate: true });
      return;
    }

    if (route) {
      this.createTab(buildInternalUrl(route), { activate: true });
      return;
    }

    const win = this.getMainWindow();
    if (targetTab.isInternal || !targetTab.view) {
      const view = this.createWebView();
      targetTab.view = view;
      targetTab.isInternal = false;
      targetTab.internalRoute = null;
      targetTab.title = 'Loading...';
      targetTab.favicon = undefined;
      this.bindWebViewEvents(targetTab, view);
      if (win && !win.isDestroyed() && this.activeTabId === targetTab.id) {
        win.contentView.addChildView(view);
      }
      for (const observer of this.observers) {
        observer.onTabCreated?.(targetTab.id, view.webContents, false);
      }
      this.layoutActiveView();
    }

    if (this.badware?.isBlocked(targetTab.id, targetUrl)) {
      this.showWarning(targetTab, targetUrl);
      return;
    }

    targetTab.warningUrl = null;
    targetTab.url = targetUrl;
    targetTab.isLoading = true;
    this.applyUserAgentForUrl(targetTab.view.webContents, targetUrl);
    void targetTab.view.webContents.loadURL(targetUrl).catch(() => {
      targetTab.isLoading = false;
      this.onChanged();
    });
    this.onChanged();
  }

  goBack(): void {
    const wc = this.getActiveWebContents();
    if (wc && wc.navigationHistory.canGoBack()) {
      wc.navigationHistory.goBack();
    }
  }

  goForward(): void {
    const wc = this.getActiveWebContents();
    if (wc && wc.navigationHistory.canGoForward()) {
      wc.navigationHistory.goForward();
    }
  }

  reload(): void {
    const wc = this.getActiveWebContents();
    if (wc) wc.reload();
  }

  stop(): void {
    const wc = this.getActiveWebContents();
    if (wc) wc.stop();
  }

  goHome(): void {
    this.navigate(HOME_URL);
  }

  zoomIn(): void {
    const wc = this.getActiveWebContents();
    if (!wc) return;
    const current = wc.getZoomFactor();
    const next = ZOOM_STEPS.find((step) => step > current + 0.01) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
    wc.setZoomFactor(next);
    const active = this.getActiveTab();
    if (active) active.zoomFactor = next;
    this.onChanged();
  }

  zoomOut(): void {
    const wc = this.getActiveWebContents();
    if (!wc) return;
    const current = wc.getZoomFactor();
    const reversed = ZOOM_STEPS.slice().reverse();
    const next = reversed.find((step) => step < current - 0.01) ?? ZOOM_STEPS[0];
    wc.setZoomFactor(next);
    const active = this.getActiveTab();
    if (active) active.zoomFactor = next;
    this.onChanged();
  }

  zoomReset(): void {
    const wc = this.getActiveWebContents();
    if (!wc) return;
    wc.setZoomFactor(1);
    const active = this.getActiveTab();
    if (active) active.zoomFactor = 1;
    this.onChanged();
  }

  findInPage(query: string): void {
    const wc = this.getActiveWebContents();
    if (!wc) return;
    if (!query) {
      this.stopFind();
      return;
    }
    this.findState = { ...this.findState, active: true, query };
    wc.findInPage(query, { findNext: false });
    this.onChanged();
  }

  findNext(forward: boolean): void {
    const wc = this.getActiveWebContents();
    if (!wc || !this.findState.query) return;
    wc.findInPage(this.findState.query, { forward, findNext: true });
  }

  stopFind(): void {
    const wc = this.getActiveWebContents();
    if (wc) {
      wc.stopFindInPage('clearSelection');
    }
    this.findState = {
      active: false,
      query: '',
      activeMatchOrdinal: 0,
      matches: 0,
    };
    this.onChanged();
  }

  cycleTab(direction: 1 | -1): void {
    if (this.tabs.length <= 1 || !this.activeTabId) return;
    const current = this.tabs.findIndex((t) => t.id === this.activeTabId);
    const next = (current + direction + this.tabs.length) % this.tabs.length;
    this.selectTab(this.tabs[next].id);
  }

  selectTabByIndex(oneBased: number): void {
    if (this.tabs.length === 0) return;
    if (oneBased === 9) {
      this.selectTab(this.tabs[this.tabs.length - 1].id);
      return;
    }
    const idx = oneBased - 1;
    if (idx >= 0 && idx < this.tabs.length) {
      this.selectTab(this.tabs[idx].id);
    }
  }

  layoutActiveView(): void {
    const win = this.getMainWindow();
    const active = this.getActiveTab();
    if (!win || win.isDestroyed()) return;

    const [contentWidth, contentHeight] = win.getContentSize();
    const shouldHide =
      !active ||
      !active.view ||
      active.isInternal ||
      Boolean(active.warningUrl) ||
      (this.overlay.hidden && !this.isHtmlFullscreen);

    for (const tab of this.tabs) {
      if (!tab.view) continue;
      if (tab.id !== active?.id || shouldHide) {
        tab.view.setVisible(false);
        continue;
      }

      tab.view.setVisible(true);
      if (this.isHtmlFullscreen) {
        tab.view.setBounds({ x: 0, y: 0, width: contentWidth, height: contentHeight });
      } else {
        const top = Math.min(contentHeight, Math.max(0, this.overlay.top));
        const bottom = Math.min(contentHeight - top, Math.max(0, this.overlay.bottom));
        tab.view.setBounds({
          x: 0,
          y: top,
          width: Math.max(0, contentWidth),
          height: Math.max(0, contentHeight - top - bottom),
        });
      }
    }
  }

  destroyAll(): void {
    this.store.setLastSessionUrls(this.getOpenWebUrls());
    const win = this.getMainWindow();
    for (const tab of this.tabs) {
      if (tab.view) {
        if (win && !win.isDestroyed() && win.contentView.children.includes(tab.view)) {
          win.contentView.removeChildView(tab.view);
        }
        if (!tab.view.webContents.isDestroyed()) {
          tab.view.webContents.close();
        }
      }
    }
    this.tabs.length = 0;
  }
}
