import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { shell, type DownloadItem, type Session } from 'electron';
import type { DownloadItemInfo } from '../shared/types';
import { sanitizeFilename } from '../shared/security';
import type { BrowserStore } from './storage';

export class DownloadManager {
  private readonly store: BrowserStore;
  private readonly onChanged: () => void;
  private readonly activeItems = new Map<string, DownloadItem>();

  constructor(store: BrowserStore, onChanged: () => void) {
    this.store = store;
    this.onChanged = onChanged;
  }

  attachToSession(ses: Session): void {
    ses.on('will-download', (_event, item) => {
      const id = crypto.randomUUID();
      const safeName = sanitizeFilename(item.getFilename());
      const downloadDir = this.store.getSettings().downloadDir;
      const targetPath = this.resolveUniquePath(downloadDir, safeName);

      try {
        fs.mkdirSync(downloadDir, { recursive: true });
        item.setSavePath(targetPath);
      } catch {
        // Fallback to Electron's default prompt if configured folder is unavailable.
      }

      this.activeItems.set(id, item);

      const record: DownloadItemInfo = {
        id,
        filename: path.basename(targetPath),
        url: item.getURL(),
        savePath: item.getSavePath() || targetPath,
        receivedBytes: item.getReceivedBytes(),
        totalBytes: item.getTotalBytes(),
        state: 'progressing',
        startedAt: Date.now(),
      };

      this.store.upsertDownload(record);
      this.onChanged();

      item.on('updated', (_ev, state) => {
        const updated: DownloadItemInfo = {
          ...record,
          savePath: item.getSavePath() || record.savePath,
          receivedBytes: item.getReceivedBytes(),
          totalBytes: item.getTotalBytes(),
          state: state === 'interrupted' ? 'interrupted' : 'progressing',
        };
        this.store.upsertDownload(updated);
        this.onChanged();
      });

      item.once('done', (_ev, state) => {
        this.activeItems.delete(id);
        const finalState =
          state === 'completed'
            ? 'completed'
            : state === 'cancelled'
              ? 'cancelled'
              : 'interrupted';
        const finished: DownloadItemInfo = {
          ...record,
          savePath: item.getSavePath() || record.savePath,
          receivedBytes: item.getReceivedBytes(),
          totalBytes: item.getTotalBytes(),
          state: finalState,
          finishedAt: Date.now(),
        };
        this.store.upsertDownload(finished);
        this.onChanged();
      });
    });
  }

  private resolveUniquePath(dir: string, filename: string): string {
    const ext = path.extname(filename);
    const stem = path.basename(filename, ext);
    let candidate = path.join(dir, filename);
    let counter = 1;
    while (fs.existsSync(candidate) && counter < 1000) {
      candidate = path.join(dir, `${stem} (${counter})${ext}`);
      counter += 1;
    }
    return candidate;
  }

  cancel(id: string): void {
    const item = this.activeItems.get(id);
    if (!item) return;
    try {
      item.cancel();
    } catch {
      // The download already finished or was released.
    }
  }

  async openFile(id: string): Promise<void> {
    const entry = this.store.getDownloads().find((d) => d.id === id);
    if (!entry || entry.state !== 'completed' || !entry.savePath) return;
    if (!fs.existsSync(entry.savePath)) return;
    await shell.openPath(entry.savePath);
  }

  showInFolder(id: string): void {
    const entry = this.store.getDownloads().find((d) => d.id === id);
    if (!entry || !entry.savePath) return;
    shell.showItemInFolder(entry.savePath);
  }

  clearCompleted(): DownloadItemInfo[] {
    const list = this.store.clearCompletedDownloads();
    this.onChanged();
    return list;
  }
}
