import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import {
  app,
  dialog,
  type BrowserWindow,
  type ContextMenuParams,
  type MenuItem,
  type Session,
  type WebContents,
} from 'electron';
import { ElectronChromeExtensions } from 'electron-chrome-extensions';
import {
  installChromeWebStore,
  installExtension,
  uninstallExtension,
  updateExtensions,
} from 'electron-chrome-web-store';
import {
  CHROME_WEB_STORE_URL,
  buildExtensionInstallMessage,
  createInitialExtensionsState,
  formatPermissionList,
  parseExtensionIdOrUrl,
  type ExtensionsState,
  type InstalledExtensionInfo,
} from '../shared/extensions';
import { sanitizeChromeWebStoreUserAgent } from '../shared/security';
import { isAllowedWebUrl, isInternalUrl } from '../shared/url';
import type { BrowserStore } from './storage';
import type { TabManager } from './tabs';

interface ExtensionManifest {
  name?: string;
  version?: string;
  description?: string;
  permissions?: string[];
  host_permissions?: string[];
}

interface StoredExtensionMeta extends InstalledExtensionInfo {
  dirPath: string;
}

const require = createRequire(import.meta.url);

function resolveModulePath(pkgName: string): string | undefined {
  try {
    const pkgJsonPath = require.resolve(`${pkgName}/package.json`);
    return path.dirname(pkgJsonPath);
  } catch {
    return undefined;
  }
}

function readManifestFromDir(dirPath: string): ExtensionManifest | null {
  try {
    const manifestPath = path.join(dirPath, 'manifest.json');
    if (!fs.existsSync(manifestPath)) return null;
    const raw = fs.readFileSync(manifestPath, 'utf-8');
    const parsed = JSON.parse(raw) as ExtensionManifest;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function findExtensionDir(extensionsPath: string, extensionId: string): string | null {
  const baseDir = path.join(extensionsPath, extensionId);
  if (!fs.existsSync(baseDir)) return null;
  if (fs.existsSync(path.join(baseDir, 'manifest.json'))) {
    return baseDir;
  }
  try {
    const entries = fs.readdirSync(baseDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(baseDir, entry.name);
      if (fs.existsSync(path.join(candidate, 'manifest.json'))) {
        return candidate;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function getLoadedExtensionsCompat(ses: Session): Electron.Extension[] {
  if (ses.extensions && typeof ses.extensions.getAllExtensions === 'function') {
    return ses.extensions.getAllExtensions();
  }
  const legacy = ses as unknown as { getAllExtensions?: () => Electron.Extension[] };
  return typeof legacy.getAllExtensions === 'function' ? legacy.getAllExtensions() : [];
}

async function loadExtensionCompat(ses: Session, dirPath: string): Promise<Electron.Extension | null> {
  if (ses.extensions && typeof ses.extensions.loadExtension === 'function') {
    return ses.extensions.loadExtension(dirPath, { allowFileAccess: false });
  }
  const legacy = ses as unknown as {
    loadExtension?: (p: string, opts?: { allowFileAccess?: boolean }) => Promise<Electron.Extension>;
  };
  return typeof legacy.loadExtension === 'function'
    ? legacy.loadExtension(dirPath, { allowFileAccess: false })
    : null;
}

function removeExtensionCompat(ses: Session, id: string): void {
  if (ses.extensions && typeof ses.extensions.removeExtension === 'function') {
    ses.extensions.removeExtension(id);
    return;
  }
  const legacy = ses as unknown as { removeExtension?: (extId: string) => void };
  if (typeof legacy.removeExtension === 'function') {
    legacy.removeExtension(id);
  }
}

export class ExtensionHost {
  private readonly webSession: Session;
  private readonly chromeSession: Session;
  private readonly store: BrowserStore;
  private readonly getMainWindow: () => BrowserWindow | null;
  private readonly getTabs: () => TabManager | null;
  private readonly onChanged: () => void;
  private readonly extensionsPath: string;

  private chromeExtensions: ElectronChromeExtensions | null = null;
  private available = false;
  private updating = false;
  private lastError: string | null = null;
  private readonly knownExtensions = new Map<string, StoredExtensionMeta>();

  constructor(options: {
    webSession: Session;
    chromeSession: Session;
    store: BrowserStore;
    getMainWindow: () => BrowserWindow | null;
    getTabs: () => TabManager | null;
    onChanged: () => void;
  }) {
    this.webSession = options.webSession;
    this.chromeSession = options.chromeSession;
    this.store = options.store;
    this.getMainWindow = options.getMainWindow;
    this.getTabs = options.getTabs;
    this.onChanged = options.onChanged;
    this.extensionsPath = path.join(app.getPath('userData'), 'Extensions');
  }

  getState(): ExtensionsState {
    const disabledIds = this.store.getDisabledExtensionIds();
    const list = Array.from(this.knownExtensions.values())
      .map((item) => ({
        id: item.id,
        name: item.name,
        version: item.version,
        description: item.description,
        enabled: !disabledIds.includes(item.id),
        permissions: [...item.permissions],
        hostPermissions: [...item.hostPermissions],
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      available: this.available,
      updating: this.updating,
      lastError: this.lastError,
      extensions: list,
      disabledIds: [...disabledIds],
    };
  }

  /**
   * Registers the one allowed User-Agent exception strictly for `chromewebstore.google.com`
   * request headers so the Chrome Web Store enables its install button.
   * Does NOT register `onBeforeRequest` or `onHeadersReceived` (owned by AIO Clean).
   */
  private installChromeWebStoreHeaderRule(): void {
    this.webSession.webRequest.onBeforeSendHeaders(
      { urls: ['https://chromewebstore.google.com/*'] },
      (details, callback) => {
        const requestHeaders = { ...details.requestHeaders };
        const uaKey = Object.keys(requestHeaders).find((k) => k.toLowerCase() === 'user-agent');
        const currentUa = uaKey ? requestHeaders[uaKey] : this.webSession.getUserAgent();
        const nextUa = sanitizeChromeWebStoreUserAgent(currentUa || '');
        if (uaKey) {
          requestHeaders[uaKey] = nextUa;
        } else {
          requestHeaders['User-Agent'] = nextUa;
        }
        callback({ requestHeaders });
      }
    );
  }

  private async confirmInstall(details: {
    id: string;
    name?: string;
    version?: string;
    permissions?: string[];
    hostPermissions?: string[];
  }): Promise<boolean> {
    const displayName = details.name?.trim() || details.id;
    const perms = formatPermissionList(details.permissions, details.hostPermissions);
    const copy = buildExtensionInstallMessage(displayName, details.version, perms);
    const win = this.getMainWindow();
    const options: Electron.MessageBoxOptions = {
      type: 'warning',
      buttons: ['Cancel', 'Install'],
      defaultId: 0,
      cancelId: 0,
      noLink: true,
      title: 'Install extension?',
      message: copy.message,
      detail: copy.detail,
    };

    const result = win
      ? await dialog.showMessageBox(win, options)
      : await dialog.showMessageBox(options);

    return result.response === 1;
  }

  async init(): Promise<void> {
    this.installChromeWebStoreHeaderRule();

    try {
      fs.mkdirSync(this.extensionsPath, { recursive: true });
      ElectronChromeExtensions.handleCRXProtocol(this.chromeSession);
      ElectronChromeExtensions.handleCRXProtocol(this.webSession);

      const modulePath = resolveModulePath('electron-chrome-extensions');

      this.chromeExtensions = new ElectronChromeExtensions({
        // Spread keeps `license` at runtime even though the typings do not declare it.
        ...({ license: 'GPL-3.0' } as object),
        session: this.webSession,
        ...(modulePath ? { modulePath } : {}),
        createTab: async (details) => {
          const tabs = this.getTabs();
          const win = this.getMainWindow();
          if (!tabs || !win || win.isDestroyed()) {
            throw new Error('Browser window is unavailable');
          }
          const rawUrl = details.url || 'about:blank';
          if (isInternalUrl(rawUrl) || (!isAllowedWebUrl(rawUrl) && rawUrl !== 'about:blank')) {
            throw new Error('Extensions cannot open internal or restricted URLs');
          }
          const tabId = tabs.createTab(rawUrl === 'about:blank' ? undefined : rawUrl, {
            activate: details.active !== false,
          });
          const wc = tabs.getWebContentsById(tabId);
          if (!wc) {
            throw new Error('Created tab has no webContents');
          }
          return [wc, win];
        },
        selectTab: (webContents) => {
          const tabs = this.getTabs();
          if (!tabs) return;
          const tabId = tabs.getTabIdForWebContents(webContents);
          if (tabId) tabs.selectTab(tabId);
        },
        removeTab: (webContents) => {
          const tabs = this.getTabs();
          if (!tabs) return;
          const tabId = tabs.getTabIdForWebContents(webContents);
          if (tabId) tabs.closeTab(tabId);
        },
        createWindow: async (details) => {
          const tabs = this.getTabs();
          const win = this.getMainWindow();
          if (!win || win.isDestroyed()) {
            throw new Error('Browser window is unavailable');
          }
          const urls = Array.isArray(details.url)
            ? details.url
            : details.url
              ? [details.url]
              : [];
          for (const url of urls) {
            if (isAllowedWebUrl(url) && !isInternalUrl(url)) {
              tabs?.createTab(url, { activate: true });
            }
          }
          win.focus();
          return win;
        },
        requestPermissions: async (extension, permissions) => {
          const names = formatPermissionList(
            permissions?.permissions,
            permissions?.origins
          );
          return this.confirmInstall({
            id: extension.id,
            name: extension.name,
            version: extension.version,
            permissions: names,
          });
        },
      });

      await installChromeWebStore({
        session: this.webSession,
        extensionsPath: this.extensionsPath,
        autoUpdate: false,
        loadExtensions: true,
        beforeInstall: async (details) => {
          const manifest = (details as { manifest?: ExtensionManifest }).manifest;
          const name =
            (details as { localizedName?: string; name?: string }).localizedName ||
            (details as { name?: string }).name ||
            manifest?.name ||
            details.id;
          const allowed = await this.confirmInstall({
            id: details.id,
            name,
            version: manifest?.version,
            permissions: manifest?.permissions,
            hostPermissions: manifest?.host_permissions,
          });
          return allowed ? { action: 'allow' } : { action: 'deny' };
        },
      });

      // Respect persisted disabled state across restarts.
      this.syncKnownExtensionsAndApplyDisabled();
      this.available = true;
      this.lastError = null;
    } catch (error) {
      this.available = false;
      this.lastError =
        error instanceof Error ? error.message : 'Failed to initialize extension support.';
    }

    this.onChanged();
  }

  private syncKnownExtensionsAndApplyDisabled(): void {
    const disabledIds = new Set(this.store.getDisabledExtensionIds());
    this.knownExtensions.clear();

    // 1. Collect loaded extensions from the session.
    for (const ext of getLoadedExtensionsCompat(this.webSession)) {
      const manifest = (ext.manifest ?? {}) as ExtensionManifest;
      const dirPath = ext.path || findExtensionDir(this.extensionsPath, ext.id) || '';
      const entry: StoredExtensionMeta = {
        id: ext.id,
        name: ext.name || manifest.name || ext.id,
        version: ext.version || manifest.version || '0.0.0',
        description: manifest.description || '',
        enabled: !disabledIds.has(ext.id),
        permissions: formatPermissionList(manifest.permissions),
        hostPermissions: formatPermissionList(manifest.host_permissions),
        dirPath,
      };
      this.knownExtensions.set(ext.id, entry);

      if (disabledIds.has(ext.id)) {
        removeExtensionCompat(this.webSession, ext.id);
      }
    }

    // 2. Also discover disabled extensions still stored on disk.
    try {
      if (fs.existsSync(this.extensionsPath)) {
        const entries = fs.readdirSync(this.extensionsPath, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const id = entry.name.toLowerCase();
          if (this.knownExtensions.has(id)) continue;
          const dirPath = findExtensionDir(this.extensionsPath, id);
          if (!dirPath) continue;
          const manifest = readManifestFromDir(dirPath);
          if (!manifest) continue;
          this.knownExtensions.set(id, {
            id,
            name: manifest.name || id,
            version: manifest.version || '0.0.0',
            description: manifest.description || '',
            enabled: !disabledIds.has(id),
            permissions: formatPermissionList(manifest.permissions),
            hostPermissions: formatPermissionList(manifest.host_permissions),
            dirPath,
          });
        }
      }
    } catch {
      // Ignore directory scan errors.
    }
  }

  addTab(wc: WebContents): void {
    const win = this.getMainWindow();
    if (!this.chromeExtensions || !win || win.isDestroyed() || wc.isDestroyed()) return;
    try {
      this.chromeExtensions.addTab(wc, win);
    } catch {
      // Ignore if already registered or shutting down.
    }
  }

  selectTab(wc: WebContents): void {
    if (!this.chromeExtensions || wc.isDestroyed()) return;
    try {
      this.chromeExtensions.selectTab(wc);
    } catch {
      // Ignore selection sync errors.
    }
  }

  removeTab(wc: WebContents): void {
    if (!this.chromeExtensions || wc.isDestroyed()) return;
    try {
      this.chromeExtensions.removeTab(wc);
    } catch {
      // Ignore cleanup errors.
    }
  }

  getContextMenuItems(wc: WebContents, params: ContextMenuParams): MenuItem[] {
    if (!this.chromeExtensions || wc.isDestroyed()) return [];
    try {
      return this.chromeExtensions.getContextMenuItems(wc, params) ?? [];
    } catch {
      return [];
    }
  }

  openStore(): void {
    const tabs = this.getTabs();
    tabs?.createTab(CHROME_WEB_STORE_URL, { activate: true });
  }

  async installFromInput(rawInput: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.available) {
      return { ok: false, error: 'Extension support is unavailable.' };
    }
    const id = parseExtensionIdOrUrl(rawInput);
    if (!id) {
      return { ok: false, error: 'Invalid Chrome Web Store URL or extension ID.' };
    }

    const approved = await this.confirmInstall({
      id,
      name: `Extension (${id})`,
      permissions: ['Permissions will be read from the package manifest after download.'],
    });
    if (!approved) {
      return { ok: false, error: 'Installation cancelled.' };
    }

    try {
      await installExtension(id, {
        session: this.webSession,
        extensionsPath: this.extensionsPath,
        loadExtensionOptions: { allowFileAccess: false },
      });
      this.store.removeDisabledExtensionId(id);
      this.lastError = null;
      this.syncKnownExtensionsAndApplyDisabled();
      this.onChanged();
      return { ok: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Extension installation failed.';
      this.lastError = msg;
      this.onChanged();
      return { ok: false, error: msg };
    }
  }

  async setExtensionEnabled(id: string, enabled: boolean): Promise<void> {
    if (!this.available) return;
    const meta = this.knownExtensions.get(id);
    if (!meta) return;

    this.store.setExtensionDisabled(id, !enabled);
    if (enabled) {
      const dirPath = meta.dirPath || findExtensionDir(this.extensionsPath, id);
      if (dirPath) {
        await loadExtensionCompat(this.webSession, dirPath).catch((err) => {
          this.lastError = err instanceof Error ? err.message : 'Failed to enable extension.';
        });
      }
    } else {
      removeExtensionCompat(this.webSession, id);
    }

    this.syncKnownExtensionsAndApplyDisabled();
    this.onChanged();
  }

  async removeExtension(id: string): Promise<void> {
    if (!this.available) return;
    try {
      await uninstallExtension(id, {
        session: this.webSession,
        extensionsPath: this.extensionsPath,
      });
    } catch {
      removeExtensionCompat(this.webSession, id);
    }
    this.store.removeDisabledExtensionId(id);
    this.knownExtensions.delete(id);
    this.syncKnownExtensionsAndApplyDisabled();
    this.onChanged();
  }

  async checkForUpdates(): Promise<void> {
    if (!this.available || this.updating) return;
    this.updating = true;
    this.lastError = null;
    this.onChanged();
    try {
      await updateExtensions(this.webSession);
      this.syncKnownExtensionsAndApplyDisabled();
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Extension update check failed.';
    } finally {
      this.updating = false;
      this.onChanged();
    }
  }
}

export { createInitialExtensionsState };
