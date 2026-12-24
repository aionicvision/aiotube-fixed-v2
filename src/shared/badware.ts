export const BADWARE_LIST_URL =
  'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/badware.txt';
export const BADWARE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface BadwareState {
  ready: boolean;
  ruleCount: number;
  updatedAt: number | null;
  lastError: string | null;
}

interface ParsedRule {
  isException: boolean;
  kind: 'domain' | 'domain-path' | 'prefix';
  value: string;
}

/**
 * Lightweight parser and matcher for standard badware filter list rules
 * (`||domain^`, `||domain/path`, `|https://...`, and `@@` exception rules).
 */
export class BadwareMatcher {
  private readonly blockDomains = new Set<string>();
  private readonly allowDomains = new Set<string>();
  private readonly blockRules: ParsedRule[] = [];
  private readonly allowRules: ParsedRule[] = [];
  private count = 0;

  constructor(rawList: string) {
    this.parse(rawList);
  }

  get ruleCount(): number {
    return this.count;
  }

  private parse(rawList: string): void {
    const lines = rawList.split(/\r?\n/);
    for (const rawLine of lines) {
      let line = rawLine.trim();
      if (!line || line.startsWith('!') || line.startsWith('[')) continue;
      // Skip cosmetic filters
      if (line.includes('##') || line.includes('#@#') || line.includes('#?#')) continue;

      let isException = false;
      if (line.startsWith('@@')) {
        isException = true;
        line = line.slice(2);
      }

      // Separate modifiers after `$`
      const dollarIdx = line.indexOf('$');
      let modifiers = '';
      if (dollarIdx >= 0) {
        modifiers = line.slice(dollarIdx + 1).toLowerCase();
        line = line.slice(0, dollarIdx);
        // Skip third-party-only or non-document resource rules that do not target top-level navigation.
        if (modifiers.includes('third-party') && !modifiers.includes('document')) continue;
        if (
          (modifiers.includes('script') ||
            modifiers.includes('image') ||
            modifiers.includes('xmlhttprequest') ||
            modifiers.includes('subdocument') ||
            modifiers.includes('stylesheet')) &&
          !modifiers.includes('document') &&
          !modifiers.includes('all')
        ) {
          continue;
        }
      }

      if (!line) continue;

      if (line.startsWith('||')) {
        let rest = line.slice(2).toLowerCase();
        const endsWithCaret = rest.endsWith('^');
        if (endsWithCaret) rest = rest.slice(0, -1);
        rest = rest.replace(/\*+$/, '');
        if (!rest) continue;

        if (!rest.includes('/') && !rest.includes('*') && /^[a-z0-9.-]+$/.test(rest)) {
          const clean = rest.replace(/^\.+|\.+$/g, '');
          if (!clean) continue;
          if (isException) this.allowDomains.add(clean);
          else this.blockDomains.add(clean);
          this.count += 1;
        } else if (!rest.includes('*')) {
          const rule: ParsedRule = { isException, kind: 'domain-path', value: rest };
          if (isException) this.allowRules.push(rule);
          else this.blockRules.push(rule);
          this.count += 1;
        }
      } else if (line.startsWith('|http://') || line.startsWith('|https://')) {
        const prefix = line.slice(1).replace(/\^$/, '').toLowerCase();
        if (!prefix || prefix.includes('*')) continue;
        const rule: ParsedRule = { isException, kind: 'prefix', value: prefix };
        if (isException) this.allowRules.push(rule);
        else this.blockRules.push(rule);
        this.count += 1;
      }
    }
  }

  private matchesDomainSet(hostname: string, set: Set<string>): boolean {
    if (set.size === 0) return false;
    let current = hostname;
    while (current) {
      if (set.has(current)) return true;
      const dot = current.indexOf('.');
      if (dot < 0) break;
      current = current.slice(dot + 1);
    }
    return false;
  }

  private matchesRuleList(hostname: string, hostPath: string, fullUrl: string, rules: ParsedRule[]): boolean {
    for (const rule of rules) {
      if (rule.kind === 'prefix') {
        if (fullUrl.startsWith(rule.value)) return true;
      } else if (rule.kind === 'domain-path') {
        if (hostPath.startsWith(rule.value)) return true;
        // Also match subdomain prefixes (e.g. `||example.com/bad` matches `www.example.com/bad`)
        const suffixTarget = `.${rule.value}`;
        const idx = hostPath.indexOf(suffixTarget);
        if (idx > 0 && idx < hostname.length) return true;
      }
    }
    return false;
  }

  isBlocked(rawUrl: string): boolean {
    if (!rawUrl) return false;
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return false;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    const hostPath = `${hostname}${parsed.pathname}${parsed.search}`.toLowerCase();
    const fullUrl = parsed.toString().toLowerCase();

    if (
      this.matchesDomainSet(hostname, this.allowDomains) ||
      this.matchesRuleList(hostname, hostPath, fullUrl, this.allowRules)
    ) {
      return false;
    }

    return (
      this.matchesDomainSet(hostname, this.blockDomains) ||
      this.matchesRuleList(hostname, hostPath, fullUrl, this.blockRules)
    );
  }
}

export function shouldRebuildBadwareCache(updatedAt: number | null, now: number): boolean {
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt <= 0) {
    return true;
  }
  return now - updatedAt >= BADWARE_CACHE_TTL_MS;
}

export function createInitialBadwareState(): BadwareState {
  return {
    ready: false,
    ruleCount: 0,
    updatedAt: null,
    lastError: null,
  };
}
