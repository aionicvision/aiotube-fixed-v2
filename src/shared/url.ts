import { HOME_URL, INTERNAL_BASE_URL, INTERNAL_HOST, INTERNAL_SCHEME, type InternalPageRoute } from './types';

const INTERNAL_ROUTES: ReadonlySet<InternalPageRoute> = new Set([
  'bookmarks',
  'history',
  'downloads',
  'settings',
  'passwords',
  'clear-data',
  'licenses',
  'extensions',
]);

const ALLOWED_WEB_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:']);

const BLOCKED_WEB_PROTOCOLS: ReadonlySet<string> = new Set([
  'file:',
  'javascript:',
  'vbscript:',
  'data:',
  'blob:',
  'chrome:',
  'chrome-extension:',
  'devtools:',
  'edge:',
  'view-source:',
  `${INTERNAL_SCHEME}:`,
]);

export function buildInternalUrl(route: InternalPageRoute): string {
  return `${INTERNAL_BASE_URL}/${route}`;
}

export function parseInternalRoute(rawUrl: string): InternalPageRoute | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== `${INTERNAL_SCHEME}:` || parsed.hostname !== INTERNAL_HOST) {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    if (INTERNAL_ROUTES.has(cleanPath as InternalPageRoute)) {
      return cleanPath as InternalPageRoute;
    }
    return null;
  } catch {
    return null;
  }
}

export function isInternalUrl(rawUrl: string): boolean {
  return parseInternalRoute(rawUrl) !== null;
}

export function isAllowedWebUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return ALLOWED_WEB_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function isBlockedWebNavigation(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  try {
    const parsed = new URL(rawUrl);
    if (BLOCKED_WEB_PROTOCOLS.has(parsed.protocol)) return true;
    return false;
  } catch {
    return true;
  }
}

export function isExternalProtocol(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (ALLOWED_WEB_PROTOCOLS.has(parsed.protocol)) return false;
    if (BLOCKED_WEB_PROTOCOLS.has(parsed.protocol)) return false;
    if (parsed.protocol === 'about:' && rawUrl === 'about:blank') return false;
    return /^[a-z][a-z0-9+.-]*:$/i.test(parsed.protocol);
  } catch {
    return false;
  }
}

export function buildGoogleSearchUrl(query: string): string {
  const url = new URL('https://www.google.com/search');
  url.searchParams.set('q', query.trim());
  return url.toString();
}

function looksLikeHostname(input: string): boolean {
  if (input.includes(' ')) return false;
  if (input.startsWith('.') || input.endsWith('.')) return false;
  if (/^localhost(:\d{1,5})?(\/.*)?$/i.test(input)) return true;
  if (/^(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?(\/.*)?$/.test(input)) {
    const hostPart = input.split(/[/:]/)[0];
    return hostPart.split('.').every((octet) => {
      const n = Number(octet);
      return Number.isInteger(n) && n >= 0 && n <= 255;
    });
  }
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d{1,5})?(\/.*)?$/i.test(input);
}

/**
 * Resolves user input from the address bar into a safe navigable URL.
 * Internal `aiotube://` routes, `http://`, and `https://` URLs are allowed;
 * bare domains become `https://` (or `http://` for localhost/IP);
 * blocked schemes fall back safely to Google search.
 */
export function resolveAddressBarInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return HOME_URL;

  const internalRoute = parseInternalRoute(trimmed);
  if (internalRoute) {
    return buildInternalUrl(internalRoute);
  }

  // Handle explicit protocol prefix
  const schemeMatch = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase() + ':';
    if (ALLOWED_WEB_PROTOCOLS.has(scheme)) {
      try {
        return new URL(trimmed).toString();
      } catch {
        return buildGoogleSearchUrl(trimmed);
      }
    }
    // Check host:port like "localhost:3000" or "example.com:8080/path"
    const maybePort = /^[a-z0-9.-]+:\d{1,5}(\/.*)?$/i.test(trimmed);
    if (!maybePort) {
      return buildGoogleSearchUrl(trimmed);
    }
  }

  if (looksLikeHostname(trimmed)) {
    const isLocal =
      /^localhost(:\d{1,5})?(\/.*)?$/i.test(trimmed) ||
      /^(\d{1,3}\.){3}\d{1,3}(:\d{1,5})?(\/.*)?$/.test(trimmed);
    const protocol = isLocal ? 'http://' : 'https://';
    try {
      return new URL(protocol + trimmed).toString();
    } catch {
      return buildGoogleSearchUrl(trimmed);
    }
  }

  return buildGoogleSearchUrl(trimmed);
}

export function getOriginFromUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (!ALLOWED_WEB_PROTOCOLS.has(parsed.protocol)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function formatUrlForDisplay(rawUrl: string): string {
  if (!rawUrl || rawUrl === 'about:blank') return '';
  const route = parseInternalRoute(rawUrl);
  if (route) return buildInternalUrl(route);
  return rawUrl;
}
