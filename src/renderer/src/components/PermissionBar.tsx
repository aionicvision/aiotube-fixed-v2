import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import type { PendingPermissionRequest, PermissionDecision, PermissionKind } from '@shared/types';
import { useI18n } from '../i18nContext';

interface PermissionBarProps {
  request: PendingPermissionRequest | null;
  onRespond: (requestId: string, decision: PermissionDecision, remember: boolean) => void;
}

export function PermissionBar({ request, onRespond }: PermissionBarProps) {
  const { t } = useI18n();
  const [remember, setRemember] = useState(true);

  if (!request) return null;

  const permLabels: Record<PermissionKind, string> = {
    media: t.permMedia,
    geolocation: t.permGeolocation,
    notifications: t.permNotifications,
    'clipboard-read': t.permClipboardRead,
    'clipboard-sanitized-write': t.permClipboardWrite,
  };

  return (
    <div
      className="flex h-11 items-center justify-between gap-4 bg-amber-50 dark:bg-slate-900 border-b border-amber-300 dark:border-amber-700/60 px-3 text-xs"
      role="alert"
    >
      <div className="flex min-w-0 items-center gap-2 text-slate-900 dark:text-slate-100">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span className="truncate">
          <strong className="font-semibold" dir="ltr">{request.origin}</strong> {t.permissionWantsTo}{' '}
          {permLabels[request.permission] ?? request.permission}.
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 whitespace-nowrap cursor-pointer">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="accent-rose-600"
          />
          {t.rememberForSite}
        </label>
        <button
          type="button"
          onClick={() => onRespond(request.id, 'deny', remember)}
          className="h-7 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          {t.block}
        </button>
        <button
          type="button"
          onClick={() => onRespond(request.id, 'allow', remember)}
          className="h-7 rounded-md bg-rose-600 px-3 font-medium text-white hover:bg-rose-700 whitespace-nowrap cursor-pointer"
        >
          {t.allow}
        </button>
      </div>
    </div>
  );
}
