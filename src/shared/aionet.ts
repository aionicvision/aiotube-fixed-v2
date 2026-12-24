export const AIO_NET_DEFAULT_START_PORT = 17890;

export type AioNetStatus = 'disabled' | 'starting' | 'ready' | 'failed' | 'stopped' | 'bypassed';

export interface AioNetStats {
  bypass?: number;
  blocked?: number;
  cut?: number;
  raw?: Record<string, unknown>;
}

export interface AioNetState {
  enabled: boolean;
  status: AioNetStatus;
  port: number | null;
  error: string | null;
  stats: AioNetStats;
  bypassCount: number;
  blockedCount: number;
  cutCount: number;
}

export type EngineEvent =
  | { type: 'ready'; port: number }
  | { type: 'stats'; data: Record<string, unknown> }
  | { type: 'bypass'; data: Record<string, unknown> }
  | { type: 'blocked'; data: Record<string, unknown> }
  | { type: 'cut'; data: Record<string, unknown> }
  | { type: 'error'; message: string }
  | { type: 'stopped' };

const KNOWN_TYPES = new Set([
  'ready',
  'stats',
  'bypass',
  'blocked',
  'cut',
  'error',
  'stopped',
]);

export function buildEngineArgs(port: number): string[] {
  return ['--listen', '127.0.0.1', '--port', String(port), '--auto', '--doh'];
}

export function buildProxyConfig(port: number): {
  proxyRules: string;
  proxyBypassRules: string;
} {
  return {
    proxyRules: `socks5://127.0.0.1:${port}`,
    proxyBypassRules: '<local>',
  };
}

/**
 * Parses a single JSON line emitted on stdout by the AIO Net engine.
 * Unknown event types and malformed lines are safely ignored (returns null).
 */
export function parseEngineLine(rawLine: string): EngineEvent | null {
  const trimmed = rawLine.trim();
  if (!trimmed) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.type !== 'string' || !KNOWN_TYPES.has(obj.type)) {
    return null;
  }

  switch (obj.type) {
    case 'ready': {
      const port = obj.port;
      if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65535) {
        return null;
      }
      return { type: 'ready', port };
    }
    case 'stats':
      return { type: 'stats', data: obj };
    case 'bypass':
      return { type: 'bypass', data: obj };
    case 'blocked':
      return { type: 'blocked', data: obj };
    case 'cut':
      return { type: 'cut', data: obj };
    case 'error': {
      const msg =
        typeof obj.message === 'string' && obj.message.trim()
          ? obj.message.trim()
          : typeof obj.error === 'string' && obj.error.trim()
            ? obj.error.trim()
            : 'Engine reported an error.';
      return { type: 'error', message: msg };
    }
    case 'stopped':
      return { type: 'stopped' };
    default:
      return null;
  }
}

export function createInitialAioNetState(enabled: boolean): AioNetState {
  return {
    enabled,
    status: enabled ? 'starting' : 'disabled',
    port: null,
    error: null,
    stats: {},
    bypassCount: 0,
    blockedCount: 0,
    cutCount: 0,
  };
}
