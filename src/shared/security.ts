import { INTERNAL_SCHEME } from './types';

/**
 * Keeps Electron's own User-Agent verbatim and removes only the `aiotube/x.y.z` token.
 * Does not fake Chrome or Firefox.
 */
export function sanitizeUserAgent(rawUserAgent: string): string {
  if (!rawUserAgent) return '';
  return rawUserAgent
    .replace(/\s*\baiotube\/[^\s)]+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Exception strictly for `chromewebstore.google.com` ONLY so the Chrome Web Store
 * enables its install button. Removes both `aiotube/x` and `Electron/x` tokens.
 * Every other site (including Google sign-in) must keep `sanitizeUserAgent`.
 */
export function sanitizeChromeWebStoreUserAgent(rawUserAgent: string): string {
  if (!rawUserAgent) return '';
  return rawUserAgent
    .replace(/\s*\baiotube\/[^\s)]+/gi, '')
    .replace(/\s*\bElectron\/[^\s)]+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Strict Content-Security-Policy for the browser chrome UI and internal pages.
 */
export function buildInternalCsp(isDev: boolean): string {
  const scriptSrc = isDev ? "'self' 'unsafe-inline'" : "'self'";
  const styleSrc = "'self' 'unsafe-inline'";
  const connectSrc = isDev ? "'self' ws://localhost:* http://localhost:*" : "'none'";
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    `img-src 'self' data: https: ${INTERNAL_SCHEME}: crx:`,
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}

/**
 * Validates that an IPC sender URL belongs to the trusted bundled browser chrome shell.
 */
export function isTrustedChromeSenderUrl(senderUrl: string, devRendererUrl?: string): boolean {
  if (!senderUrl || typeof senderUrl !== 'string') return false;
  if (devRendererUrl) {
    try {
      const senderParsed = new URL(senderUrl);
      const devParsed = new URL(devRendererUrl);
      if (senderParsed.origin === devParsed.origin) {
        return true;
      }
    } catch {
      return false;
    }
  }
  try {
    const parsed = new URL(senderUrl);
    return parsed.protocol === 'file:' && parsed.pathname.toLowerCase().endsWith('/out/renderer/index.html');
  } catch {
    return false;
  }
}

/**
 * Strips path separators and unsafe characters from filenames before saving.
 */
export function sanitizeFilename(name: string): string {
  const trimmed = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  const strippedDots = trimmed.replace(/\.+$/, '');
  return strippedDots || 'download';
}

export function isValidOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin === origin;
  } catch {
    return false;
  }
}
