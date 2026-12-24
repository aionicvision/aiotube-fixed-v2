import type { Session } from 'electron';
import type { ClearDataOptions } from '../shared/vault';
import type { BrowserStore } from './storage';
import type { PasswordVault } from './vault';

export async function clearBrowsingData(
  options: ClearDataOptions,
  deps: {
    store: BrowserStore;
    webSession: Session;
    vault: PasswordVault;
  }
): Promise<void> {
  const { store, webSession, vault } = deps;

  if (options.history) {
    store.clearHistory();
  }

  if (options.cookies) {
    await webSession.clearStorageData({
      storages: [
        'cookies',
        'localstorage',
        'indexdb',
        'websql',
        'serviceworkers',
        'cachestorage',
      ],
    });
  }

  if (options.cache) {
    await webSession.clearCache();
  }

  if (options.passwords) {
    vault.clearAll();
  }
}
