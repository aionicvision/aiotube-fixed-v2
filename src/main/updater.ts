import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import electronUpdater from 'electron-updater';
import {
  createInitialUpdaterState,
  formatUpdaterError,
  sanitizeProgressPercent,
  type UpdaterState,
} from '../shared/updater';

const { autoUpdater } = electronUpdater;

/**
 * GitHub Releases auto-updater powered by `electron-updater`.
 * Gracefully disables itself in unpackaged dev builds or when no update feed
 * (`app-update.yml`) is bundled into the installer.
 */
export class AppUpdater {
  private readonly onChanged: () => void;
  private readonly enabled: boolean;
  private state: UpdaterState;
  private checking = false;
  private downloading = false;

  constructor(onChanged: () => void) {
    this.onChanged = onChanged;
    const currentVersion = app.getVersion();
    this.state = createInitialUpdaterState(currentVersion);

    const updateConfigPath = path.join(process.resourcesPath, 'app-update.yml');
    this.enabled = app.isPackaged && fs.existsSync(updateConfigPath);

    if (!this.enabled) {
      this.state = {
        ...this.state,
        status: 'disabled',
      };
      return;
    }

    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('checking-for-update', () => {
      this.state = {
        ...this.state,
        status: 'checking',
        error: null,
      };
      this.onChanged();
    });

    autoUpdater.on('update-available', (info) => {
      this.state = {
        ...this.state,
        status: 'available',
        availableVersion: typeof info?.version === 'string' ? info.version : null,
        progressPercent: null,
        lastCheckedAt: Date.now(),
        error: null,
      };
      this.onChanged();
    });

    autoUpdater.on('update-not-available', () => {
      this.state = {
        ...this.state,
        status: 'not-available',
        availableVersion: null,
        progressPercent: null,
        lastCheckedAt: Date.now(),
        error: null,
      };
      this.onChanged();
    });

    autoUpdater.on('download-progress', (progress) => {
      this.state = {
        ...this.state,
        status: 'downloading',
        progressPercent: sanitizeProgressPercent(progress?.percent),
        error: null,
      };
      this.onChanged();
    });

    autoUpdater.on('update-downloaded', (info) => {
      this.downloading = false;
      this.state = {
        ...this.state,
        status: 'downloaded',
        availableVersion:
          typeof info?.version === 'string' ? info.version : this.state.availableVersion,
        progressPercent: 100,
        error: null,
      };
      this.onChanged();
    });

    autoUpdater.on('error', (error) => {
      this.checking = false;
      this.downloading = false;
      this.state = {
        ...this.state,
        status: 'error',
        error: formatUpdaterError(error),
      };
      this.onChanged();
    });
  }

  getState(): UpdaterState {
    return { ...this.state };
  }

  async checkForUpdates(): Promise<void> {
    if (!this.enabled || this.checking || this.downloading) return;
    this.checking = true;
    try {
      await autoUpdater.checkForUpdates();
    } catch (error) {
      this.state = {
        ...this.state,
        status: 'error',
        error: formatUpdaterError(error),
      };
      this.onChanged();
    } finally {
      this.checking = false;
    }
  }

  async downloadUpdate(): Promise<void> {
    if (!this.enabled || this.downloading || this.state.status !== 'available') return;
    this.downloading = true;
    this.state = {
      ...this.state,
      status: 'downloading',
      progressPercent: 0,
      error: null,
    };
    this.onChanged();
    try {
      await autoUpdater.downloadUpdate();
    } catch (error) {
      this.downloading = false;
      this.state = {
        ...this.state,
        status: 'error',
        error: formatUpdaterError(error),
      };
      this.onChanged();
    }
  }

  installUpdate(): void {
    if (!this.enabled || this.state.status !== 'downloaded') return;
    autoUpdater.quitAndInstall(false, true);
  }
}
