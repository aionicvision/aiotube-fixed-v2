import fs from 'node:fs';
import path from 'node:path';
import { app, type Session } from 'electron';
import {
  BADWARE_LIST_URL,
  BadwareMatcher,
  createInitialBadwareState,
  shouldRebuildBadwareCache,
  type BadwareState,
} from '../shared/badware';

const LIST_FILE = 'aio-badware.txt';
const META_FILE = 'aio-badware-meta.json';

interface BadwareCacheMeta {
  updatedAt: number;
}

function normalizeExactUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Basic dangerous-site protection backed by a cached badware filter list
 * downloaded via `webSession.fetch` so requests respect AIO Net proxy settings.
 */
export class BadwareGuard {
  private readonly webSession: Session;
  private readonly listPath: string;
  private readonly metaPath: string;
  private readonly onChanged: () => void;

  private matcher: BadwareMatcher | null = null;
  private state: BadwareState = createInitialBadwareState();
  private readonly allowOnceByTab = new Map<string, Set<string>>();
  private updating = false;

  constructor(webSession: Session, onChanged: () => void) {
    this.webSession = webSession;
    const userData = app.getPath('userData');
    this.listPath = path.join(userData, LIST_FILE);
    this.metaPath = path.join(userData, META_FILE);
    this.onChanged = onChanged;
  }

  getState(): BadwareState {
    return { ...this.state };
  }

  private readCache(): { raw: string; updatedAt: number | null } | null {
    try {
      if (!fs.existsSync(this.listPath)) return null;
      const raw = fs.readFileSync(this.listPath, 'utf-8');
      if (!raw.trim()) return null;

      let updatedAt: number | null = null;
      if (fs.existsSync(this.metaPath)) {
        const metaRaw = fs.readFileSync(this.metaPath, 'utf-8');
        const meta = JSON.parse(metaRaw) as Partial<BadwareCacheMeta>;
        if (typeof meta.updatedAt === 'number' && Number.isFinite(meta.updatedAt)) {
          updatedAt = meta.updatedAt;
        }
      }
      return { raw, updatedAt };
    } catch {
      return null;
    }
  }

  private writeCache(raw: string, updatedAt: number): void {
    const dir = path.dirname(this.listPath);
    fs.mkdirSync(dir, { recursive: true });

    const listTmp = `${this.listPath}.tmp`;
    fs.writeFileSync(listTmp, raw, 'utf-8');
    fs.renameSync(listTmp, this.listPath);

    const metaTmp = `${this.metaPath}.tmp`;
    fs.writeFileSync(metaTmp, JSON.stringify({ updatedAt }), 'utf-8');
    fs.renameSync(metaTmp, this.metaPath);
  }

  async init(): Promise<void> {
    const cached = this.readCache();
    if (cached) {
      this.matcher = new BadwareMatcher(cached.raw);
      this.state = {
        ready: true,
        ruleCount: this.matcher.ruleCount,
        updatedAt: cached.updatedAt,
        lastError: null,
      };
      this.onChanged();
    }

    if (shouldRebuildBadwareCache(cached?.updatedAt ?? null, Date.now())) {
      await this.rebuildList();
    }
  }

  async rebuildList(): Promise<void> {
    if (this.updating) return;
    this.updating = true;
    try {
      const response = await this.webSession.fetch(BADWARE_LIST_URL, {
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const raw = await response.text();
      if (!raw.trim()) {
        throw new Error('Empty list response');
      }

      const nextMatcher = new BadwareMatcher(raw);
      if (nextMatcher.ruleCount === 0) {
        throw new Error('No valid rules found');
      }

      const now = Date.now();
      this.writeCache(raw, now);
      this.matcher = nextMatcher;
      this.state = {
        ready: true,
        ruleCount: nextMatcher.ruleCount,
        updatedAt: now,
        lastError: null,
      };
      this.onChanged();
    } catch {
      // Preserve previously cached matcher if update fails.
      this.state = {
        ...this.state,
        lastError: 'Could not update dangerous site list. Keeping previous cache.',
      };
      this.onChanged();
    } finally {
      this.updating = false;
    }
  }

  isBlocked(tabId: string, rawUrl: string): boolean {
    if (!this.matcher) return false;
    const normalized = normalizeExactUrl(rawUrl);
    if (!normalized) return false;

    const allowed = this.allowOnceByTab.get(tabId);
    if (allowed?.has(normalized)) {
      return false;
    }
    return this.matcher.isBlocked(normalized);
  }

  allowOnce(tabId: string, rawUrl: string): void {
    const normalized = normalizeExactUrl(rawUrl);
    if (!normalized) return;
    let set = this.allowOnceByTab.get(tabId);
    if (!set) {
      set = new Set<string>();
      this.allowOnceByTab.set(tabId, set);
    }
    set.add(normalized);
  }

  clearTab(tabId: string): void {
    this.allowOnceByTab.delete(tabId);
  }
}
