import fs from 'node:fs';
import path from 'node:path';
import {
  app,
  type IpcMainInvokeEvent,
  type OnBeforeRequestListenerDetails,
  type Session,
  type WebContents,
} from 'electron';
import { ElectronBlocker } from '@ghostery/adblocker-electron';
import {
  buildEarlyScriptletWrapper,
  createInitialAioCleanState,
  extractHostnameAndDomain,
  isSiteExcepted,
  isYouTubeUrl,
  normalizeSiteHost,
  shouldRebuildCache,
  type AioCleanPageStats,
  type AioCleanState,
} from '../shared/adblock';

const CACHE_FILE = 'aio-clean-engine.bin';
const META_FILE = 'aio-clean-meta.json';

interface BlockerCacheMeta {
  updatedAt: number;
}

interface CosmeticMessage {
  lifecycle?: string;
  ids?: string[];
  hrefs?: string[];
  classes?: string[];
}

interface BlockerWithHooks {
  onBeforeRequest?: (
    details: OnBeforeRequestListenerDetails,
    callback: (response: Electron.CallbackResponse) => void
  ) => void;
  onInjectCosmeticFilters?: (
    event: IpcMainInvokeEvent,
    url: string,
    msg?: CosmeticMessage
  ) => Promise<void>;
  enableBlockingInSession: (ses: Session) => void;
  disableBlockingInSession: (ses: Session) => void;
  getCosmeticsFilters: (options: {
    url: string;
    hostname: string;
    domain: string;
    getBaseRules?: boolean;
    getInjectionRules?: boolean;
    getExtendedRules?: boolean;
    getRulesFromDOM?: boolean;
    getRulesFromHostname?: boolean;
  }) => {
    styles: string;
    scripts: string[];
  };
  serialize: () => Uint8Array;
}

interface EarlyScriptRecord {
  identifier: string;
  url: string;
  scriptCount: number;
}

export class AioCleanBlocker {
  private readonly webSession: Session;
  private readonly onChanged: () => void;
  private readonly cachePath: string;
  private readonly metaPath: string;

  private blocker: ElectronBlocker | null = null;
  private enabled: boolean;
  private exceptions: string[];
  private cacheUpdatedAt: number | null = null;
  private lastError: string | null = null;
  private isEnabledInSession = false;

  private readonly pageStats = new Map<number, AioCleanPageStats>();
  private readonly earlyScripts = new Map<number, EarlyScriptRecord>();
  private readonly knownWebContents = new Set<WebContents>();
  private lastWebContentsId: number | null = null;

  constructor(
    webSession: Session,
    initialEnabled: boolean,
    initialExceptions: string[],
    onChanged: () => void
  ) {
    this.webSession = webSession;
    this.enabled = initialEnabled;
    this.exceptions = [...initialExceptions];
    this.onChanged = onChanged;
    this.cachePath = path.join(app.getPath('userData'), CACHE_FILE);
    this.metaPath = path.join(app.getPath('userData'), META_FILE);
  }

  getState(): AioCleanState {
    const stats =
      this.lastWebContentsId !== null
        ? this.pageStats.get(this.lastWebContentsId) ?? {
            blockedRequests: 0,
            injectedScriptlets: 0,
          }
        : { blockedRequests: 0, injectedScriptlets: 0 };

    return {
      enabled: this.enabled,
      ready: this.blocker !== null,
      exceptions: [...this.exceptions],
      cacheUpdatedAt: this.cacheUpdatedAt,
      lastError: this.lastError,
      currentPageStats: { ...stats },
    };
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getExceptions(): string[] {
    return [...this.exceptions];
  }

  setLastActiveWebContents(wc: WebContents | null): void {
    if (wc && !wc.isDestroyed()) {
      this.lastWebContentsId = wc.id;
      this.onChanged();
    }
  }

  private getOrCreateStats(wcId: number): AioCleanPageStats {
    let entry = this.pageStats.get(wcId);
    if (!entry) {
      entry = { blockedRequests: 0, injectedScriptlets: 0 };
      this.pageStats.set(wcId, entry);
    }
    return entry;
  }

  resetStatsForNavigation(wc: WebContents, url: string): void {
    if (wc.isDestroyed()) return;
    const early = this.earlyScripts.get(wc.id);
    this.pageStats.set(wc.id, {
      blockedRequests: 0,
      injectedScriptlets:
        early && isYouTubeUrl(url) ? early.scriptCount : 0,
    });
    if (this.lastWebContentsId === wc.id) {
      this.onChanged();
    }
  }

  private loadMeta(): BlockerCacheMeta | null {
    try {
      if (!fs.existsSync(this.metaPath)) return null;
      const raw = JSON.parse(fs.readFileSync(this.metaPath, 'utf-8')) as Partial<BlockerCacheMeta>;
      if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)) {
        return { updatedAt: raw.updatedAt };
      }
      return null;
    } catch {
      return null;
    }
  }

  private saveCache(blocker: ElectronBlocker): void {
    const dir = path.dirname(this.cachePath);
    fs.mkdirSync(dir, { recursive: true });
    const bytes = blocker.serialize();
    const tmpBin = `${this.cachePath}.tmp`;
    fs.writeFileSync(tmpBin, bytes);
    fs.renameSync(tmpBin, this.cachePath);

    const updatedAt = Date.now();
    const tmpMeta = `${this.metaPath}.tmp`;
    fs.writeFileSync(tmpMeta, JSON.stringify({ updatedAt }, null, 2), 'utf-8');
    fs.renameSync(tmpMeta, this.metaPath);
    this.cacheUpdatedAt = updatedAt;
  }

  /**
   * Loads the cached engine immediately if available, and rebuilds weekly
   * via `webSession.fetch` (routing downloads through AIO Net).
   * Keeps the old cache intact if a refresh download fails.
   */
  async init(): Promise<void> {
    const meta = this.loadMeta();
    this.cacheUpdatedAt = meta?.updatedAt ?? null;

    // 1. Try loading existing disk cache immediately.
    if (fs.existsSync(this.cachePath)) {
      try {
        const buffer = fs.readFileSync(this.cachePath);
        const cached = ElectronBlocker.deserialize(new Uint8Array(buffer));
        this.attachBlocker(cached);
        this.onChanged();
      } catch (error) {
        this.lastError =
          error instanceof Error ? `Cache load failed: ${error.message}` : 'Cache load failed.';
      }
    }

    // 2. Build/refresh if cache is missing or older than 7 days.
    if (!this.blocker || shouldRebuildCache(this.cacheUpdatedAt, Date.now())) {
      await this.rebuildCache();
    }
  }

  async rebuildCache(): Promise<void> {
    try {
      const fetchThroughSession = (url: string) => this.webSession.fetch(url);
      const fresh = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetchThroughSession);
      this.saveCache(fresh);
      this.lastError = null;
      this.attachBlocker(fresh);
      this.refreshAllYouTubeEarlyScripts();
      this.onChanged();
    } catch (error) {
      // Keep the existing cache on download failure.
      this.lastError =
        error instanceof Error
          ? `Filter list update failed (keeping cached lists): ${error.message}`
          : 'Filter list update failed (keeping cached lists).';
      this.onChanged();
    }
  }

  private wrapInstanceHooks(blocker: ElectronBlocker): void {
    const target = blocker as unknown as BlockerWithHooks;

    const originalOnBeforeRequest =
      typeof target.onBeforeRequest === 'function'
        ? target.onBeforeRequest.bind(blocker)
        : null;

    if (originalOnBeforeRequest) {
      target.onBeforeRequest = (details, callback) => {
        const topUrl = this.getTopLevelUrl(details);
        if (!this.enabled || isSiteExcepted(topUrl, this.exceptions)) {
          callback({});
          return;
        }

        originalOnBeforeRequest(details, (response) => {
          if (response && (response.cancel || response.redirectURL)) {
            const wcId = details.webContentsId ?? details.webContents?.id;
            if (typeof wcId === 'number') {
              const stats = this.getOrCreateStats(wcId);
              stats.blockedRequests += 1;
              if (this.lastWebContentsId === wcId) {
                this.onChanged();
              }
            }
          }
          callback(response);
        });
      };
    }

    const originalOnInjectCosmeticFilters =
      typeof target.onInjectCosmeticFilters === 'function'
        ? target.onInjectCosmeticFilters.bind(blocker)
        : null;

    if (originalOnInjectCosmeticFilters) {
      target.onInjectCosmeticFilters = async (event, url, msg) => {
        const wc = event.sender;
        const topUrl = wc && !wc.isDestroyed() ? wc.getURL() || url : url;
        if (!this.enabled || isSiteExcepted(topUrl, this.exceptions)) {
          return;
        }

        // On YouTube, scriptlets are injected early via CDP before any page script.
        // Apply only cosmetic styles here so scriptlets are never executed twice.
        if (wc && !wc.isDestroyed() && isYouTubeUrl(topUrl) && this.earlyScripts.has(wc.id)) {
          const parsed = extractHostnameAndDomain(url);
          if (parsed) {
            try {
              const result = target.getCosmeticsFilters({
                url,
                hostname: parsed.hostname,
                domain: parsed.domain,
                getBaseRules: true,
                getInjectionRules: false,
                getExtendedRules: true,
                getRulesFromDOM: false,
                getRulesFromHostname: true,
              });
              if (result.styles) {
                await wc.insertCSS(result.styles).catch(() => {});
              }
            } catch {
              // Ignore cosmetic errors on closing frames.
            }
          }
          return;
        }

        await originalOnInjectCosmeticFilters(event, url, msg);

        if (wc && !wc.isDestroyed() && (!msg?.lifecycle || msg.lifecycle === 'start')) {
          const parsed = extractHostnameAndDomain(url);
          if (parsed) {
            try {
              const result = target.getCosmeticsFilters({
                url,
                hostname: parsed.hostname,
                domain: parsed.domain,
                getBaseRules: false,
                getInjectionRules: true,
                getExtendedRules: false,
                getRulesFromDOM: false,
                getRulesFromHostname: true,
              });
              if (result.scripts.length > 0) {
                const stats = this.getOrCreateStats(wc.id);
                stats.injectedScriptlets += result.scripts.length;
                if (this.lastWebContentsId === wc.id) {
                  this.onChanged();
                }
              }
            } catch {
              // Ignore stats calculation errors.
            }
          }
        }
      };
    }
  }

  private getTopLevelUrl(details: OnBeforeRequestListenerDetails): string {
    try {
      const wcUrl = details.webContents?.getURL();
      if (wcUrl && wcUrl.startsWith('http')) return wcUrl;
    } catch {
      // Ignore destroyed webContents lookup.
    }
    if (details.referrer && details.referrer.startsWith('http')) return details.referrer;
    return details.url;
  }

  private attachBlocker(nextBlocker: ElectronBlocker): void {
    // Cleanly detach previous instance from the session so handlers never double-register.
    if (this.blocker && this.isEnabledInSession) {
      try {
        this.blocker.disableBlockingInSession(this.webSession);
      } catch {
        // Ignore if already disabled.
      }
      this.isEnabledInSession = false;
    }

    // Wrap hooks BEFORE calling enableBlockingInSession.
    this.wrapInstanceHooks(nextBlocker);
    this.blocker = nextBlocker;

    try {
      this.blocker.enableBlockingInSession(this.webSession);
      this.isEnabledInSession = true;
    } catch (error) {
      this.lastError =
        error instanceof Error
          ? `Failed to attach blocker: ${error.message}`
          : 'Failed to attach blocker.';
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.refreshAllYouTubeEarlyScripts();
    this.onChanged();
  }

  setExceptions(exceptions: string[]): void {
    const clean: string[] = [];
    for (const item of exceptions) {
      const host = normalizeSiteHost(item);
      if (host && !clean.includes(host)) clean.push(host);
    }
    this.exceptions = clean;
    this.refreshAllYouTubeEarlyScripts();
    this.onChanged();
  }

  /**
   * Registers a WebContents so YouTube scriptlets run before any page script
   * via `webContents.debugger` and `Page.addScriptToEvaluateOnNewDocument`.
   */
  registerWebContents(wc: WebContents): void {
    if (wc.isDestroyed() || this.knownWebContents.has(wc)) return;
    this.knownWebContents.add(wc);

    wc.on('will-navigate', (_e, url) => {
      void this.syncEarlyScriptForUrl(wc, url);
    });

    wc.on('did-start-navigation', (_e, url, _isInPlace, isMainFrame) => {
      if (isMainFrame) {
        this.resetStatsForNavigation(wc, url);
        void this.syncEarlyScriptForUrl(wc, url);
      }
    });

    wc.once('destroyed', () => {
      this.knownWebContents.delete(wc);
      this.pageStats.delete(wc.id);
      this.earlyScripts.delete(wc.id);
      if (this.lastWebContentsId === wc.id) {
        this.lastWebContentsId = null;
      }
    });
  }

  private refreshAllYouTubeEarlyScripts(): void {
    for (const wc of this.knownWebContents) {
      if (wc.isDestroyed()) continue;
      void this.syncEarlyScriptForUrl(wc, wc.getURL());
    }
  }

  private async syncEarlyScriptForUrl(wc: WebContents, url: string): Promise<void> {
    if (wc.isDestroyed()) return;

    const shouldInject =
      this.enabled &&
      this.blocker !== null &&
      isYouTubeUrl(url) &&
      !isSiteExcepted(url, this.exceptions);

    const existing = this.earlyScripts.get(wc.id);

    if (!shouldInject) {
      if (existing) {
        await this.removeEarlyScript(wc, existing.identifier);
        this.earlyScripts.delete(wc.id);
      }
      return;
    }

    if (existing && existing.url === url) {
      return;
    }

    const parsed = extractHostnameAndDomain(url);
    if (!parsed || !this.blocker) return;

    let scripts: string[] = [];
    try {
      const target = this.blocker as unknown as BlockerWithHooks;
      const result = target.getCosmeticsFilters({
        url,
        hostname: parsed.hostname,
        domain: parsed.domain,
        getBaseRules: false,
        getInjectionRules: true,
        getExtendedRules: false,
        getRulesFromDOM: false,
        getRulesFromHostname: true,
      });
      scripts = result.scripts ?? [];
    } catch {
      return;
    }

    const source = buildEarlyScriptletWrapper(scripts);
    if (!source) return;

    try {
      if (!wc.debugger.isAttached()) {
        wc.debugger.attach('1.3');
        await wc.debugger.sendCommand('Page.enable');
      }
      if (existing) {
        await wc.debugger
          .sendCommand('Page.removeScriptToEvaluateOnNewDocument', {
            identifier: existing.identifier,
          })
          .catch(() => {});
      }
      const res = (await wc.debugger.sendCommand('Page.addScriptToEvaluateOnNewDocument', {
        source,
      })) as { identifier: string };

      this.earlyScripts.set(wc.id, {
        identifier: res.identifier,
        url,
        scriptCount: scripts.length,
      });

      const stats = this.getOrCreateStats(wc.id);
      stats.injectedScriptlets = scripts.length;
      if (this.lastWebContentsId === wc.id) {
        this.onChanged();
      }
    } catch {
      // If debugger fails to attach (e.g. DevTools already attached), fall back cleanly.
      this.earlyScripts.delete(wc.id);
    }
  }

  private async removeEarlyScript(wc: WebContents, identifier: string): Promise<void> {
    if (wc.isDestroyed() || !wc.debugger.isAttached()) return;
    try {
      await wc.debugger.sendCommand('Page.removeScriptToEvaluateOnNewDocument', {
        identifier,
      });
    } catch {
      // Ignore cleanup errors.
    }
  }
}

export { createInitialAioCleanState };
