import crypto from 'node:crypto';
import {
  dialog,
  shell,
  type BrowserWindow,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  type Session,
  type WebContents,
} from 'electron';
import {
  type PendingPermissionRequest,
  type PermissionDecision,
  type PermissionKind,
} from '../shared/types';
import { buildInternalCsp, isTrustedChromeSenderUrl, sanitizeUserAgent } from '../shared/security';
import { getOriginFromUrl, isAllowedWebUrl, isBlockedWebNavigation, isExternalProtocol } from '../shared/url';
import type { BrowserStore } from './storage';

const PROMPTABLE_PERMISSIONS: ReadonlySet<string> = new Set<PermissionKind>([
  'media',
  'geolocation',
  'notifications',
  'clipboard-read',
  'clipboard-sanitized-write',
]);

interface QueuedPermission {
  request: PendingPermissionRequest;
  callback: (granted: boolean) => void;
}

export class SecurityManager {
  private readonly store: BrowserStore;
  private readonly getMainWindow: () => BrowserWindow | null;
  private readonly onPermissionStateChanged: () => void;
  private readonly permissionQueue: QueuedPermission[] = [];
  private activePermission: QueuedPermission | null = null;
  private readonly devRendererUrl: string | undefined;

  constructor(
    store: BrowserStore,
    getMainWindow: () => BrowserWindow | null,
    onPermissionStateChanged: () => void,
    devRendererUrl?: string
  ) {
    this.store = store;
    this.getMainWindow = getMainWindow;
    this.onPermissionStateChanged = onPermissionStateChanged;
    this.devRendererUrl = devRendererUrl;
  }

  getPendingPermission(): PendingPermissionRequest | null {
    return this.activePermission?.request ?? null;
  }

  /**
   * Validates that an IPC call originates strictly from the top frame of the
   * trusted bundled browser chrome BrowserWindow.
   */
  isTrustedChromeEvent(event: IpcMainInvokeEvent | IpcMainEvent): boolean {
    const win = this.getMainWindow();
    if (!win || win.isDestroyed()) return false;
    if (event.sender !== win.webContents) return false;
    if (!event.senderFrame || event.senderFrame !== win.webContents.mainFrame) return false;
    return isTrustedChromeSenderUrl(event.senderFrame.url, this.devRendererUrl);
  }

  /**
   * Applies strict Content-Security-Policy headers to the browser chrome session only.
   * Never touches the web session's `webRequest` hooks (reserved for Stage 2 AIO Clean).
   */
  hardenChromeSession(chromeSession: Session, isDev: boolean): void {
    const csp = buildInternalCsp(isDev);
    chromeSession.webRequest.onHeadersReceived((details, callback) => {
      const responseHeaders = { ...(details.responseHeaders ?? {}) };
      responseHeaders['Content-Security-Policy'] = [csp];
      callback({ responseHeaders });
    });

    chromeSession.setPermissionCheckHandler(() => false);
    chromeSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  }

  /**
   * Configures the persistent web session (`persist:aiotube`).
   * Intentionally does NOT register `onBeforeRequest` or `onHeadersReceived`,
   * because Electron allows only one listener per event and Stage 2 AIO Clean owns them.
   */
  configureWebSession(
    webSession: Session,
    getTabIdForWebContents: (wc: WebContents) => string | null
  ): void {
    const sanitizedUa = sanitizeUserAgent(webSession.getUserAgent());
    webSession.setUserAgent(sanitizedUa);

    // Rely strictly on Chromium's default TLS certificate verification.
    // Never ignore certificate errors.

    webSession.setPermissionCheckHandler((wc, permission, requestingOrigin) => {
      if (permission === 'fullscreen') return true;
      if (!PROMPTABLE_PERMISSIONS.has(permission)) return false;
      const origin = getOriginFromUrl(requestingOrigin || wc?.getURL() || '');
      if (!origin) return false;
      return this.store.getSitePermission(origin, permission as PermissionKind) === 'allow';
    });

    webSession.setPermissionRequestHandler((wc, permission, callback, details) => {
      if (permission === 'fullscreen') {
        callback(true);
        return;
      }

      if (!PROMPTABLE_PERMISSIONS.has(permission)) {
        callback(false);
        return;
      }

      const rawOrigin = details.requestingUrl || wc.getURL();
      const origin = getOriginFromUrl(rawOrigin);
      if (!origin) {
        callback(false);
        return;
      }

      const saved = this.store.getSitePermission(origin, permission as PermissionKind);
      if (saved === 'allow') {
        callback(true);
        return;
      }
      if (saved === 'deny') {
        callback(false);
        return;
      }

      const tabId = getTabIdForWebContents(wc) ?? '';
      const request: PendingPermissionRequest = {
        id: crypto.randomUUID(),
        tabId,
        origin,
        permission: permission as PermissionKind,
      };

      this.permissionQueue.push({ request, callback });
      if (!this.activePermission) {
        this.activePermission = this.permissionQueue.shift() ?? null;
      }
      this.onPermissionStateChanged();
    });
  }

  respondPermission(requestId: string, decision: PermissionDecision, remember: boolean): void {
    if (!this.activePermission || this.activePermission.request.id !== requestId) {
      return;
    }

    const current = this.activePermission;
    if (remember) {
      this.store.setSitePermission(
        current.request.origin,
        current.request.permission,
        decision
      );
    }

    current.callback(decision === 'allow');
    this.activePermission = this.permissionQueue.shift() ?? null;
    this.onPermissionStateChanged();
  }

  denyPermissionsForTab(tabId: string): void {
    if (this.activePermission?.request.tabId === tabId) {
      this.activePermission.callback(false);
      this.activePermission = null;
    }
    const remaining: QueuedPermission[] = [];
    for (const item of this.permissionQueue) {
      if (item.request.tabId === tabId) {
        item.callback(false);
      } else {
        remaining.push(item);
      }
    }
    this.permissionQueue.length = 0;
    this.permissionQueue.push(...remaining);
    if (!this.activePermission && this.permissionQueue.length > 0) {
      this.activePermission = this.permissionQueue.shift() ?? null;
    }
    this.onPermissionStateChanged();
  }

  /**
   * Attaches navigation guards to an untrusted web tab WebContents.
   * Blocks file:, javascript:, data:, aiotube:, and custom schemes;
   * prompts the user with a native dialog before launching external apps.
   */
  guardWebContentsNavigation(
    wc: WebContents,
    onCheckBadware?: (url: string) => boolean
  ): void {
    const handleNavigation = (event: Electron.Event, url: string, isMainFrame = true) => {
      if (isAllowedWebUrl(url)) {
        if (isMainFrame && onCheckBadware?.(url)) {
          event.preventDefault();
        }
        return;
      }

      if (url === 'about:blank') {
        return;
      }

      event.preventDefault();

      if (isBlockedWebNavigation(url)) {
        return;
      }

      if (isExternalProtocol(url)) {
        void this.confirmExternalOpen(url);
      }
    };

    wc.on('will-navigate', (details) => handleNavigation(details, details.url, details.isMainFrame));
    wc.on('will-redirect', (details) => handleNavigation(details, details.url, details.isMainFrame));

    wc.on('will-attach-webview', (event) => {
      event.preventDefault();
    });
  }

  async confirmExternalOpen(rawUrl: string): Promise<void> {
    if (!isExternalProtocol(rawUrl)) return;
    let scheme = '';
    try {
      scheme = new URL(rawUrl).protocol;
    } catch {
      return;
    }

    const win = this.getMainWindow();
    const options: Electron.MessageBoxOptions = {
      type: 'question',
      buttons: ['Cancel', 'Open external app'],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
      title: 'Open external application?',
      message: `A website wants to open an external application for "${scheme}".`,
      detail: rawUrl,
    };

    const result = win
      ? await dialog.showMessageBox(win, options)
      : await dialog.showMessageBox(options);

    if (result.response === 1) {
      await shell.openExternal(rawUrl).catch(() => {});
    }
  }
}
