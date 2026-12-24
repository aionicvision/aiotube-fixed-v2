export interface SavedCredentialSummary {
  id: string;
  origin: string;
  username: string;
  updatedAt: number;
}

export interface VaultState {
  encryptionAvailable: boolean;
  count: number;
  neverSites: string[];
}

export interface PendingPasswordPrompt {
  id: string;
  tabId: string;
  origin: string;
  username: string;
  isUpdate: boolean;
}

export type PasswordPromptAction = 'save' | 'dismiss' | 'never';

export interface AutofillCredential {
  username: string;
  password: string;
}

export interface ClearDataOptions {
  history: boolean;
  cookies: boolean;
  cache: boolean;
  passwords: boolean;
}

/**
 * Normalizes a URL to its exact HTTPS origin. Returns null for HTTP or invalid URLs.
 */
export function normalizeVaultOrigin(rawUrl: string): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Autofill is strictly permitted only in the top frame and only over HTTPS.
 */
export function isEligibleForAutofill(rawUrl: string, isTopFrame: boolean): boolean {
  if (!isTopFrame) return false;
  return normalizeVaultOrigin(rawUrl) !== null;
}

/**
 * Ensures the page URL matches the saved credential's exact HTTPS origin.
 */
export function isSameExactOrigin(pageUrl: string, savedOrigin: string): boolean {
  const pageOrigin = normalizeVaultOrigin(pageUrl);
  const targetOrigin = normalizeVaultOrigin(savedOrigin);
  if (!pageOrigin || !targetOrigin) return false;
  return pageOrigin === targetOrigin;
}

export function filterVaultSummaries(
  entries: SavedCredentialSummary[],
  query: string
): SavedCredentialSummary[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter(
    (entry) =>
      entry.origin.toLowerCase().includes(needle) ||
      entry.username.toLowerCase().includes(needle)
  );
}

export function createInitialVaultState(): VaultState {
  return {
    encryptionAvailable: false,
    count: 0,
    neverSites: [],
  };
}
