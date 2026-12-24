import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AioCleanState } from '@shared/adblock';
import type { AioNetState } from '@shared/aionet';
import type { BadwareState } from '@shared/badware';
import { formatMessage } from '@shared/i18n';
import type {
  AppSettings,
  DefaultBrowserStatus,
  InternalPageRoute,
  PermissionKind,
} from '@shared/types';
import type { UpdaterState } from '@shared/updater';
import type { VaultState } from '@shared/vault';
import { useI18n } from '../../i18nContext';

interface SettingsPageProps {
  settings: AppSettings;
  aioNet: AioNetState;
  aioClean: AioCleanState;
  vault: VaultState;
  badware: BadwareState;
  updater: UpdaterState;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onPickDownloadDir: () => Promise<void>;
  onResetSitePermission: (origin: string, permission?: PermissionKind) => Promise<void>;
  onSetAioNetEnabled: (enabled: boolean) => Promise<void>;
  onRestartAioNet: () => Promise<void>;
  onSetAioCleanEnabled: (enabled: boolean) => Promise<void>;
  onAddAioCleanException: (site: string) => Promise<void>;
  onRemoveAioCleanException: (site: string) => Promise<void>;
  onRebuildAioCleanCache: () => Promise<void>;
  onRebuildBadwareList: () => Promise<void>;
  onCheckForUpdates: () => Promise<void>;
  onDownloadUpdate: () => Promise<void>;
  onInstallUpdate: () => Promise<void>;
  onOpenInternal: (route: InternalPageRoute) => void;
}

const SHORTCUTS: Array<[string, string]> = [
  ['Ctrl+T', 'New tab (YouTube)'],
  ['Ctrl+Shift+T', 'Reopen closed tab'],
  ['Ctrl+W', 'Close current tab'],
  ['Ctrl+L', 'Focus address bar'],
  ['Ctrl+R / F5', 'Reload page'],
  ['Alt+Left / Alt+Right', 'Back / Forward'],
  ['Ctrl+F', 'Find in page'],
  ['Ctrl+H', 'Open history'],
  ['Ctrl+J', 'Open downloads'],
  ['Ctrl+Shift+B', 'Toggle bookmarks bar'],
  ['Ctrl++ / Ctrl+- / Ctrl+0', 'Zoom in / out / reset'],
  ['Ctrl+Tab / Ctrl+1-9', 'Switch tabs'],
  ['F11', 'Toggle fullscreen'],
  ['F12', 'Open developer tools'],
];

export function SettingsPage({
  settings,
  aioNet,
  aioClean,
  vault,
  badware,
  updater,
  onUpdateSettings,
  onPickDownloadDir,
  onResetSitePermission,
  onSetAioNetEnabled,
  onRestartAioNet,
  onSetAioCleanEnabled,
  onAddAioCleanException,
  onRemoveAioCleanException,
  onRebuildAioCleanCache,
  onRebuildBadwareList,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  onOpenInternal,
}: SettingsPageProps) {
  const { t } = useI18n();
  const [defaultStatus, setDefaultStatus] = useState<DefaultBrowserStatus | null>(null);
  const [exceptionInput, setExceptionInput] = useState('');
  const [rebuilding, setRebuilding] = useState(false);
  const [rebuildingBadware, setRebuildingBadware] = useState(false);

  useEffect(() => {
    void window.aiotube.getDefaultBrowserStatus().then(setDefaultStatus);
  }, []);

  const handleSetDefault = async () => {
    const status = await window.aiotube.setAsDefaultBrowser();
    setDefaultStatus(status);
  };

  const handleAddException = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = exceptionInput.trim();
    if (!trimmed) return;
    await onAddAioCleanException(trimmed);
    setExceptionInput('');
  };

  const handleRebuild = async () => {
    setRebuilding(true);
    try {
      await onRebuildAioCleanCache();
    } finally {
      setRebuilding(false);
    }
  };

  const handleRebuildBadware = async () => {
    setRebuildingBadware(true);
    try {
      await onRebuildBadwareList();
    } finally {
      setRebuildingBadware(false);
    }
  };

  const aioNetStatusLabels: Record<AioNetState['status'], string> = {
    disabled: t.aioNetOff,
    starting: t.aioNetStarting,
    ready: t.aioNetReady,
    failed: t.aioNetFailed,
    stopped: t.aioNetStopped,
    bypassed: t.aioNetBypassed,
  };

  const renderUpdaterStatus = (): string => {
    switch (updater.status) {
      case 'disabled':
        return t.updatesDisabled;
      case 'checking':
        return t.updatesChecking;
      case 'available':
        return formatMessage(t.updatesAvailable, { version: updater.availableVersion ?? '' });
      case 'not-available':
        return t.updatesNotAvailable;
      case 'downloading':
        return formatMessage(t.updatesDownloading, { percent: updater.progressPercent ?? 0 });
      case 'downloaded':
        return formatMessage(t.updatesDownloaded, { version: updater.availableVersion ?? '' });
      case 'error':
        return formatMessage(t.updatesError, { error: updater.error ?? '' });
      default:
        return t.updatesIdle;
    }
  };

  const permissionEntries = Object.entries(settings.sitePermissions);
  const isDefault = Boolean(defaultStatus?.http && defaultStatus?.https);

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="text-2xl font-semibold tracking-tight">{t.settingsTitle}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.settingsSubtitle}</p>
        </div>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.aioNetLabel}</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{t.enableAioNet}</div>
                <div className="text-xs text-slate-500">{t.enableAioNetDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.aioNetEnabled}
                onChange={(e) => void onSetAioNetEnabled(e.target.checked)}
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4 p-4 text-sm">
              <div className="space-y-0.5">
                <div className="font-medium">{t.connectionState}</div>
                <div className="text-xs text-slate-500">
                  {aioNetStatusLabels[aioNet.status]}
                  {aioNet.port ? (
                    <span dir="ltr">{` · 127.0.0.1:${aioNet.port}`}</span>
                  ) : null}
                </div>
                {aioNet.error && (
                  <div className="text-xs text-rose-600 dark:text-rose-400">{aioNet.error}</div>
                )}
              </div>
              {aioNet.status === 'failed' && (
                <button
                  type="button"
                  onClick={() => void onRestartAioNet()}
                  className="h-8 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                >
                  {t.restart}
                </button>
              )}
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
              {t.aioNetVpnDisclaimer}
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.aioCleanLabel}</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{t.enableAioClean}</div>
                <div className="text-xs text-slate-500">{t.enableAioCleanDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.aioCleanEnabled}
                onChange={(e) => void onSetAioCleanEnabled(e.target.checked)}
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800">
              <div className="p-4">
                <div className="text-xs text-slate-500">{t.blockedRequestsLabel}</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {aioClean.currentPageStats.blockedRequests}
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-slate-500">{t.injectedScriptletsLabel}</div>
                <div className="mt-1 text-xl font-semibold tabular-nums">
                  {aioClean.currentPageStats.injectedScriptlets}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-0.5">
                <div className="text-sm font-medium">{t.filterListsTitle}</div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {aioClean.cacheUpdatedAt
                    ? formatMessage(t.filterListsUpdated, {
                        date: new Date(aioClean.cacheUpdatedAt).toLocaleString(),
                      })
                    : t.filterListsNotCached}
                </div>
                {aioClean.lastError && (
                  <div className="text-xs text-amber-600 dark:text-amber-400">
                    {aioClean.lastError}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={rebuilding}
                onClick={() => void handleRebuild()}
                className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {rebuilding ? t.updating : t.updateNow}
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div>
                <div className="text-sm font-medium">{t.siteExceptionsTitle}</div>
                <div className="text-xs text-slate-500">{t.siteExceptionsDesc}</div>
              </div>
              <form onSubmit={handleAddException} className="flex items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={exceptionInput}
                  onChange={(e) => setExceptionInput(e.target.value)}
                  placeholder="example.com"
                  aria-label={t.siteExceptionsTitle}
                  className="h-8 flex-1 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 text-xs text-left focus:border-rose-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex h-8 items-center gap-1 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.add}
                </button>
              </form>
              {aioClean.exceptions.length === 0 ? (
                <p className="text-xs text-slate-500">{t.siteExceptionsEmpty}</p>
              ) : (
                <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-md border border-slate-200 dark:border-slate-800">
                  {aioClean.exceptions.map((host) => (
                    <li key={host} className="flex items-center justify-between px-3 py-2 text-xs">
                      <span dir="ltr">{host}</span>
                      <button
                        type="button"
                        onClick={() => void onRemoveAioCleanException(host)}
                        aria-label={`${t.remove} ${host}`}
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.privacySecurityTitle}</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-0.5">
                <div className="text-sm font-medium">{t.dangerousSiteTitle}</div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {badware.ready
                    ? formatMessage(t.dangerousSiteActive, {
                        count: badware.ruleCount.toLocaleString(),
                        updated: badware.updatedAt
                          ? new Date(badware.updatedAt).toLocaleString()
                          : 'cached',
                      })
                    : t.dangerousSiteWaiting}
                </div>
                {badware.lastError && (
                  <div className="text-xs text-amber-600 dark:text-amber-400">
                    {badware.lastError}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={rebuildingBadware}
                onClick={() => void handleRebuildBadware()}
                className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {rebuildingBadware ? t.updating : t.updateNow}
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
              {t.dangerousSiteDisclaimer}
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.savedPasswordsTitle}</div>
                <div className="text-xs text-slate-500">
                  {vault.encryptionAvailable
                    ? formatMessage(t.savedPasswordsCount, { count: vault.count })
                    : t.encryptionUnavailableShort}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenInternal('passwords')}
                className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.manage}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.clearBrowsingData}</div>
                <div className="text-xs text-slate-500">{t.clearDataDesc}</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenInternal('clear-data')}
                className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.open}
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.updatesTitle}</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-0.5">
                <div className="text-sm font-medium tabular-nums">
                  {formatMessage(t.updatesCurrentVersion, { version: updater.currentVersion })}
                </div>
                <div className="text-xs text-slate-500">{renderUpdaterStatus()}</div>
              </div>
              <div className="flex items-center gap-2">
                {updater.status === 'available' && (
                  <button
                    type="button"
                    onClick={() => void onDownloadUpdate()}
                    className="h-8 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                  >
                    {t.updatesDownloadButton}
                  </button>
                )}
                {updater.status === 'downloaded' && (
                  <button
                    type="button"
                    onClick={() => void onInstallUpdate()}
                    className="h-8 rounded-md bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                  >
                    {t.updatesInstallButton}
                  </button>
                )}
                <button
                  type="button"
                  disabled={
                    updater.status === 'disabled' ||
                    updater.status === 'checking' ||
                    updater.status === 'downloading'
                  }
                  onClick={() => void onCheckForUpdates()}
                  className="h-8 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {t.updatesCheckButton}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.generalTitle}</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.languageLabel}</div>
                <div className="text-xs text-slate-500">{t.languageDescription}</div>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => void onUpdateSettings({ language: 'en' })}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    settings.language === 'en'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.englishOption}
                </button>
                <button
                  type="button"
                  onClick={() => void onUpdateSettings({ language: 'fa' })}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    settings.language === 'fa'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.persianOption}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.homePageLabel}</div>
                <div className="text-xs text-slate-500">
                  {formatMessage(t.homePageDesc, { url: settings.homeUrl })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.themeLabel}</div>
                <div className="text-xs text-slate-500">{t.themeDesc}</div>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => void onUpdateSettings({ theme: 'dark' })}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    settings.theme === 'dark'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.themeDark}
                </button>
                <button
                  type="button"
                  onClick={() => void onUpdateSettings({ theme: 'light' })}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    settings.theme === 'light'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.themeLight}
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{t.showBookmarksBarLabel}</div>
                <div className="text-xs text-slate-500">{t.showBookmarksBarDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.showBookmarksBar}
                onChange={(e) => void onUpdateSettings({ showBookmarksBar: e.target.checked })}
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{t.restoreTabsLabel}</div>
                <div className="text-xs text-slate-500">{t.restoreTabsDesc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.restoreTabsOnStartup}
                onChange={(e) =>
                  void onUpdateSettings({ restoreTabsOnStartup: e.target.checked })
                }
                className="h-4 w-4 accent-rose-600"
              />
            </label>

            <div className="flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="text-sm font-medium">{t.downloadFolderLabel}</div>
                <div className="truncate text-xs text-slate-500" dir="ltr">
                  {settings.downloadDir}
                </div>
              </div>
              <button
                type="button"
                onClick={onPickDownloadDir}
                className="h-8 shrink-0 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.change}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.defaultBrowserLabel}</div>
                <div className="text-xs text-slate-500">
                  {isDefault ? t.defaultBrowserRegistered : t.defaultBrowserPrompt}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSetDefault}
                className="h-8 shrink-0 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {isDefault ? t.registered : t.setAsDefault}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="text-sm font-medium">{t.aboutLicensesTitle}</div>
                <div className="text-xs text-slate-500">{t.aboutLicensesDesc}</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenInternal('licenses')}
                className="h-8 shrink-0 rounded-md border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.viewLicenses}
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.sitePermissionsTitle}</h2>
          {permissionEntries.length === 0 ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm text-slate-500">
              {t.sitePermissionsEmpty}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {permissionEntries.map(([origin, perms]) => (
                <li key={origin} className="space-y-2 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-medium" dir="ltr">
                      {origin}
                    </span>
                    <button
                      type="button"
                      onClick={() => onResetSitePermission(origin)}
                      className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                    >
                      {t.resetAll}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                    {Object.entries(perms).map(([perm, decision]) => (
                      <span key={perm} className="flex items-center gap-1.5">
                        <span dir="ltr">
                          {perm}: {decision}
                        </span>
                        <button
                          type="button"
                          onClick={() => onResetSitePermission(origin, perm as PermissionKind)}
                          className="text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          {t.clear}
                        </button>
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.shortcutsTitle}</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {SHORTCUTS.map(([keys, label]) => (
              <div key={keys} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-slate-700 dark:text-slate-300">{label}</span>
                <kbd
                  dir="ltr"
                  className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-700 dark:text-slate-300"
                >
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
