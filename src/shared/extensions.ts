export const CHROME_WEB_STORE_HOST = 'chromewebstore.google.com';
export const CHROME_WEB_STORE_URL = `https://${CHROME_WEB_STORE_HOST}`;

const EXTENSION_ID_PATTERN = /^[a-p]{32}$/i;

export interface InstalledExtensionInfo {
  id: string;
  name: string;
  version: string;
  description: string;
  enabled: boolean;
  permissions: string[];
  hostPermissions: string[];
}

export interface ExtensionsState {
  available: boolean;
  updating: boolean;
  lastError: string | null;
  extensions: InstalledExtensionInfo[];
  disabledIds: string[];
}

export function createInitialExtensionsState(disabledIds: string[] = []): ExtensionsState {
  return {
    available: false,
    updating: false,
    lastError: null,
    extensions: [],
    disabledIds: [...disabledIds],
  };
}

/**
 * Returns true strictly for HTTPS URLs on chromewebstore.google.com.
 */
export function isChromeWebStoreUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === CHROME_WEB_STORE_HOST;
  } catch {
    return false;
  }
}

/**
 * Parses either a bare 32-character Chrome extension ID or a Chrome Web Store detail URL.
 */
export function parseExtensionIdOrUrl(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (EXTENSION_ID_PATTERN.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isStoreHost =
      host === CHROME_WEB_STORE_HOST ||
      (host === 'chrome.google.com' && parsed.pathname.startsWith('/webstore/'));
    if (parsed.protocol !== 'https:' || !isStoreHost) {
      return null;
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      if (EXTENSION_ID_PATTERN.test(segments[i])) {
        return segments[i].toLowerCase();
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Deduplicates and cleans permission strings for display in install confirmation dialogs.
 */
export function formatPermissionList(
  permissions?: ReadonlyArray<string>,
  hostPermissions?: ReadonlyArray<string>
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...(permissions ?? []), ...(hostPermissions ?? [])]) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

/**
 * Formats the native confirmation body warning before installing any extension.
 */
export function buildExtensionInstallMessage(
  name: string,
  version: string | undefined,
  permissions: string[]
): { message: string; detail: string } {
  const title = version ? `${name} (${version})` : name;
  const permissionLines =
    permissions.length > 0
      ? permissions.map((p) => `• ${p}`).join('\n')
      : '• (No special permissions declared in manifest)';
  return {
    message: `Install extension "${title}"?`,
    detail: [
      'Warning: Browser extensions may read and modify content on websites you visit, including passwords and form inputs.',
      '',
      'Requested permissions:',
      permissionLines,
    ].join('\n'),
  };
}
