export const AIO_CLEAN_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface AioCleanPageStats {
  blockedRequests: number;
  injectedScriptlets: number;
}

export interface AioCleanState {
  enabled: boolean;
  ready: boolean;
  exceptions: string[];
  cacheUpdatedAt: number | null;
  lastError: string | null;
  currentPageStats: AioCleanPageStats;
}

/**
 * Normalizes a user-supplied URL or hostname into a lowercase bare host
 * suitable for the per-site exception list.
 */
export function normalizeSiteHost(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return null;

  let host = trimmed;
  if (trimmed.includes('://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      host = parsed.hostname.toLowerCase();
    } catch {
      return null;
    }
  } else {
    host = host.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  }

  host = host.replace(/^www\./, '').replace(/^\.+|\.+$/g, '');
  if (!host || host.includes(' ') || !/^[a-z0-9.-]+$/.test(host) || !host.includes('.')) {
    return null;
  }
  return host;
}

/**
 * Returns true if the URL's hostname matches any excepted site (exact match or subdomain).
 */
export function isSiteExcepted(rawUrl: string, exceptions: string[]): boolean {
  if (!rawUrl || exceptions.length === 0) return false;
  let hostname = '';
  try {
    hostname = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (!hostname) return false;

  for (const entry of exceptions) {
    const normalized = entry.trim().toLowerCase().replace(/^www\./, '');
    if (!normalized) continue;
    if (hostname === normalized || hostname.endsWith(`.${normalized}`)) {
      return true;
    }
  }
  return false;
}

export function isYouTubeUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === 'youtube.com' || host.endsWith('.youtube.com');
  } catch {
    return false;
  }
}

const MULTI_PART_TLDS = new Set([
  'co.uk',
  'org.uk',
  'gov.uk',
  'ac.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.jp',
  'com.br',
  'co.nz',
  'co.in',
]);

export function extractHostnameAndDomain(
  rawUrl: string
): { hostname: string; domain: string } | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    const parts = hostname.split('.').filter(Boolean);
    if (parts.length <= 2) {
      return { hostname, domain: hostname };
    }
    const lastTwo = parts.slice(-2).join('.');
    if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
      return { hostname, domain: parts.slice(-3).join('.') };
    }
    return { hostname, domain: lastTwo };
  } catch {
    return null;
  }
}

export function shouldRebuildCache(updatedAt: number | null, now: number): boolean {
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt <= 0) {
    return true;
  }
  return now - updatedAt >= AIO_CLEAN_CACHE_TTL_MS;
}

/**
 * Wraps scriptlet snippets so each scriptlet executes at most once per document
 * even if injected early before page scripts.
 */
export function buildEarlyScriptletWrapper(scripts: string[]): string {
  const clean = scripts.filter((s) => typeof s === 'string' && s.trim().length > 0);
  if (clean.length === 0) return '';

  const blocks = clean.map((script, idx) => {
    const key = `s_${idx}_${script.length}`;
    return `if (!set.has(${JSON.stringify(key)})) { set.add(${JSON.stringify(key)}); try { ${script}\n } catch (_) {} }`;
  });

  return `(function () {
  try {
    var root = window;
    var set = root.__aiotubeEarlyScriptlets;
    if (!(set instanceof Set)) {
      set = new Set();
      Object.defineProperty(root, '__aiotubeEarlyScriptlets', {
        value: set,
        configurable: false,
        enumerable: false,
        writable: false
      });
    }
    ${blocks.join('\n    ')}
  } catch (_) {}
})();`;
}

export function createInitialAioCleanState(enabled: boolean, exceptions: string[]): AioCleanState {
  return {
    enabled,
    ready: false,
    exceptions,
    cacheUpdatedAt: null,
    lastError: null,
    currentPageStats: {
      blockedRequests: 0,
      injectedScriptlets: 0,
    },
  };
}
