import type { AppSettings, ChromeOverlayInsets, PermissionDecision, PermissionKind } from './types';
import { isValidOrigin } from './security';
import { isAllowedWebUrl, isInternalUrl } from './url';

const ALLOWED_PERMISSIONS: ReadonlySet<PermissionKind> = new Set([
  'media',
  'geolocation',
  'notifications',
  'clipboard-read',
  'clipboard-sanitized-write',
]);

export function assertNonEmptyString(value: unknown, maxLength = 4096): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

export function assertString(value: unknown, maxLength = 4096): string | null {
  if (typeof value !== 'string') return null;
  if (value.length > maxLength) return null;
  return value;
}

export function assertBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

export function assertSafeBookmarkUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > 4096) return null;
  if (isAllowedWebUrl(trimmed) || isInternalUrl(trimmed)) return trimmed;
  return null;
}

export function assertOverlayInsets(value: unknown): ChromeOverlayInsets | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const top = raw.top;
  const bottom = raw.bottom;
  const hidden = raw.hidden;
  if (
    typeof top !== 'number' ||
    !Number.isFinite(top) ||
    top < 0 ||
    top > 2000 ||
    typeof bottom !== 'number' ||
    !Number.isFinite(bottom) ||
    bottom < 0 ||
    bottom > 2000 ||
    typeof hidden !== 'boolean'
  ) {
    return null;
  }
  return {
    top: Math.round(top),
    bottom: Math.round(bottom),
    hidden,
  };
}

export function assertPermissionDecision(value: unknown): PermissionDecision | null {
  if (value === 'allow' || value === 'deny') return value;
  return null;
}

export function assertPermissionKind(value: unknown): PermissionKind | null {
  if (typeof value === 'string' && ALLOWED_PERMISSIONS.has(value as PermissionKind)) {
    return value as PermissionKind;
  }
  return null;
}

export function assertOrigin(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return isValidOrigin(trimmed) ? trimmed : null;
}

export function sanitizeSettingsPatch(raw: unknown): Partial<AppSettings> | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const patch: Partial<AppSettings> = {};

  if ('homeUrl' in input && typeof input.homeUrl === 'string' && isAllowedWebUrl(input.homeUrl.trim())) {
    patch.homeUrl = input.homeUrl.trim();
  }
  if ('showBookmarksBar' in input && typeof input.showBookmarksBar === 'boolean') {
    patch.showBookmarksBar = input.showBookmarksBar;
  }
  if ('restoreTabsOnStartup' in input && typeof input.restoreTabsOnStartup === 'boolean') {
    patch.restoreTabsOnStartup = input.restoreTabsOnStartup;
  }
  if ('theme' in input && (input.theme === 'dark' || input.theme === 'light')) {
    patch.theme = input.theme;
  }
  if ('language' in input && (input.language === 'en' || input.language === 'fa')) {
    patch.language = input.language;
  }
  if ('aioNetEnabled' in input && typeof input.aioNetEnabled === 'boolean') {
    patch.aioNetEnabled = input.aioNetEnabled;
  }
  if ('aioCleanEnabled' in input && typeof input.aioCleanEnabled === 'boolean') {
    patch.aioCleanEnabled = input.aioCleanEnabled;
  }

  return patch;
}
