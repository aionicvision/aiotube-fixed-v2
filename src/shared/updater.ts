export type UpdaterStatus =
  | 'idle'
  | 'disabled'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error';

export interface UpdaterState {
  status: UpdaterStatus;
  currentVersion: string;
  availableVersion: string | null;
  progressPercent: number | null;
  lastCheckedAt: number | null;
  error: string | null;
}

export function createInitialUpdaterState(currentVersion = '0.0.0'): UpdaterState {
  return {
    status: 'idle',
    currentVersion,
    availableVersion: null,
    progressPercent: null,
    lastCheckedAt: null,
    error: null,
  };
}

export function sanitizeProgressPercent(raw: number | undefined | null): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function formatUpdaterError(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim().slice(0, 300);
  }
  if (typeof err === 'string' && err.trim()) {
    return err.trim().slice(0, 300);
  }
  return 'Update check failed.';
}
