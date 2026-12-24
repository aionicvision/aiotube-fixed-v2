import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { app, clipboard, safeStorage } from 'electron';
import {
  isEligibleForAutofill,
  isSameExactOrigin,
  normalizeVaultOrigin,
  type AutofillCredential,
  type PasswordPromptAction,
  type PendingPasswordPrompt,
  type SavedCredentialSummary,
  type VaultState,
} from '../shared/vault';

const VAULT_FILE = 'aiotube-vault.json';
const CLIPBOARD_CLEAR_DELAY_MS = 30_000;

interface StoredCredentialRecord {
  id: string;
  origin: string;
  username: string;
  encryptedPassword: string; // base64 from safeStorage.encryptString()
  updatedAt: number;
}

interface PersistedVaultData {
  entries: StoredCredentialRecord[];
  neverSites: string[];
}

interface InternalPendingPrompt extends PendingPasswordPrompt {
  password: string;
}

function emptyVaultData(): PersistedVaultData {
  return {
    entries: [],
    neverSites: [],
  };
}

/**
 * Local password vault backed exclusively by Electron `safeStorage`.
 * Plaintext passwords are never written to disk and never logged.
 */
export class PasswordVault {
  private readonly filePath: string;
  private readonly onChanged: () => void;
  private data: PersistedVaultData;
  private pendingQueue: InternalPendingPrompt[] = [];
  private clipboardTimer: NodeJS.Timeout | null = null;
  private lastCopiedValue: string | null = null;

  constructor(onChanged: () => void) {
    this.filePath = path.join(app.getPath('userData'), VAULT_FILE);
    this.onChanged = onChanged;
    this.data = this.load();
  }

  private load(): PersistedVaultData {
    try {
      if (!fs.existsSync(this.filePath)) {
        return emptyVaultData();
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedVaultData>;

      const entries: StoredCredentialRecord[] = [];
      if (Array.isArray(parsed.entries)) {
        for (const item of parsed.entries) {
          if (
            item &&
            typeof item.id === 'string' &&
            typeof item.origin === 'string' &&
            typeof item.username === 'string' &&
            typeof item.encryptedPassword === 'string' &&
            typeof item.updatedAt === 'number'
          ) {
            const origin = normalizeVaultOrigin(item.origin);
            if (!origin || !item.encryptedPassword) continue;
            entries.push({
              id: item.id,
              origin,
              username: item.username,
              encryptedPassword: item.encryptedPassword,
              updatedAt: item.updatedAt,
            });
          }
        }
      }

      const neverSet = new Set<string>();
      if (Array.isArray(parsed.neverSites)) {
        for (const site of parsed.neverSites) {
          if (typeof site !== 'string') continue;
          const normalized = normalizeVaultOrigin(site);
          if (normalized) neverSet.add(normalized);
        }
      }

      return {
        entries,
        neverSites: Array.from(neverSet),
      };
    } catch {
      return emptyVaultData();
    }
  }

  private saveSync(): void {
    try {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const tempPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, this.filePath);
    } catch {
      // Never log credential payloads.
    }
  }

  isEncryptionAvailable(): boolean {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  private encrypt(plaintext: string): string | null {
    if (!this.isEncryptionAvailable()) return null;
    try {
      const encrypted = safeStorage.encryptString(plaintext);
      return encrypted.toString('base64');
    } catch {
      return null;
    }
  }

  private decrypt(encoded: string): string | null {
    if (!this.isEncryptionAvailable()) return null;
    try {
      const buf = Buffer.from(encoded, 'base64');
      return safeStorage.decryptString(buf);
    } catch {
      return null;
    }
  }

  getState(): VaultState {
    return {
      encryptionAvailable: this.isEncryptionAvailable(),
      count: this.data.entries.length,
      neverSites: this.data.neverSites.slice().sort(),
    };
  }

  getPendingPrompt(): PendingPasswordPrompt | null {
    const first = this.pendingQueue[0];
    if (!first) return null;
    return {
      id: first.id,
      tabId: first.tabId,
      origin: first.origin,
      username: first.username,
      isUpdate: first.isUpdate,
    };
  }

  listSummaries(): SavedCredentialSummary[] {
    return this.data.entries
      .slice()
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((entry) => ({
        id: entry.id,
        origin: entry.origin,
        username: entry.username,
        updatedAt: entry.updatedAt,
      }));
  }

  handleLoginSubmission(
    tabId: string,
    frameUrl: string,
    isTopFrame: boolean,
    username: string,
    password: string
  ): void {
    // Only capture over HTTPS in the top frame and only when OS encryption is available.
    if (!isEligibleForAutofill(frameUrl, isTopFrame)) return;
    if (!this.isEncryptionAvailable()) return;

    const origin = normalizeVaultOrigin(frameUrl);
    if (!origin) return;

    const cleanUsername = username.trim().slice(0, 256);
    if (!cleanUsername || !password || password.length > 4096) return;

    if (this.data.neverSites.includes(origin)) return;

    // Check if an identical credential is already saved.
    const existing = this.data.entries.find(
      (entry) =>
        entry.origin === origin && entry.username.toLowerCase() === cleanUsername.toLowerCase()
    );
    if (existing) {
      const currentPassword = this.decrypt(existing.encryptedPassword);
      if (currentPassword === password) {
        return;
      }
    }

    // Deduplicate pending prompt for the same origin + tab.
    this.pendingQueue = this.pendingQueue.filter(
      (prompt) => !(prompt.tabId === tabId && prompt.origin === origin)
    );

    this.pendingQueue.push({
      id: crypto.randomUUID(),
      tabId,
      origin,
      username: cleanUsername,
      password,
      isUpdate: Boolean(existing),
    });

    this.onChanged();
  }

  respondPrompt(promptId: string, action: PasswordPromptAction): void {
    const idx = this.pendingQueue.findIndex((p) => p.id === promptId);
    if (idx === -1) return;

    const [prompt] = this.pendingQueue.splice(idx, 1);

    if (action === 'never') {
      if (!this.data.neverSites.includes(prompt.origin)) {
        this.data.neverSites = [...this.data.neverSites, prompt.origin];
        this.saveSync();
      }
      this.pendingQueue = this.pendingQueue.filter((p) => p.origin !== prompt.origin);
    } else if (action === 'save') {
      this.upsertCredential(prompt.origin, prompt.username, prompt.password);
    }

    // Clear reference eagerly.
    prompt.password = '';
    this.onChanged();
  }

  private upsertCredential(origin: string, username: string, password: string): boolean {
    const safeOrigin = normalizeVaultOrigin(origin);
    if (!safeOrigin || !username || !password) return false;

    const encryptedPassword = this.encrypt(password);
    if (!encryptedPassword) return false;

    const now = Date.now();
    const existingIdx = this.data.entries.findIndex(
      (entry) => entry.origin === safeOrigin && entry.username.toLowerCase() === username.toLowerCase()
    );

    if (existingIdx >= 0) {
      const next = this.data.entries.slice();
      next[existingIdx] = {
        ...next[existingIdx],
        username,
        encryptedPassword,
        updatedAt: now,
      };
      this.data.entries = next;
    } else {
      this.data.entries = [
        ...this.data.entries,
        {
          id: crypto.randomUUID(),
          origin: safeOrigin,
          username,
          encryptedPassword,
          updatedAt: now,
        },
      ];
    }

    this.saveSync();
    return true;
  }

  getAutofillCredential(frameUrl: string, isTopFrame: boolean): AutofillCredential | null {
    if (!isEligibleForAutofill(frameUrl, isTopFrame)) return null;
    if (!this.isEncryptionAvailable()) return null;

    const matches = this.data.entries
      .filter((entry) => isSameExactOrigin(frameUrl, entry.origin))
      .sort((a, b) => b.updatedAt - a.updatedAt);

    if (matches.length === 0) return null;

    const password = this.decrypt(matches[0].encryptedPassword);
    if (password === null) return null;

    return {
      username: matches[0].username,
      password,
    };
  }

  revealPassword(id: string): string | null {
    const entry = this.data.entries.find((item) => item.id === id);
    if (!entry) return null;
    return this.decrypt(entry.encryptedPassword);
  }

  copyPassword(id: string): boolean {
    const password = this.revealPassword(id);
    if (password === null) return false;

    if (this.clipboardTimer) {
      clearTimeout(this.clipboardTimer);
      this.clipboardTimer = null;
    }

    clipboard.writeText(password);
    this.lastCopiedValue = password;

    this.clipboardTimer = setTimeout(() => {
      try {
        if (this.lastCopiedValue !== null && clipboard.readText() === this.lastCopiedValue) {
          clipboard.clear();
        }
      } catch {
        // Ignore clipboard errors on shutdown.
      } finally {
        this.lastCopiedValue = null;
        this.clipboardTimer = null;
      }
    }, CLIPBOARD_CLEAR_DELAY_MS);

    return true;
  }

  updateEntry(id: string, username: string, newPassword?: string): SavedCredentialSummary[] {
    const cleanUsername = username.trim().slice(0, 256);
    if (!cleanUsername) return this.listSummaries();

    const idx = this.data.entries.findIndex((item) => item.id === id);
    if (idx === -1) return this.listSummaries();

    let encryptedPassword = this.data.entries[idx].encryptedPassword;
    if (typeof newPassword === 'string' && newPassword.length > 0) {
      if (newPassword.length > 4096) return this.listSummaries();
      const nextEncrypted = this.encrypt(newPassword);
      if (!nextEncrypted) return this.listSummaries();
      encryptedPassword = nextEncrypted;
    }

    const next = this.data.entries.slice();
    next[idx] = {
      ...next[idx],
      username: cleanUsername,
      encryptedPassword,
      updatedAt: Date.now(),
    };
    this.data.entries = next;
    this.saveSync();
    this.onChanged();
    return this.listSummaries();
  }

  deleteEntry(id: string): SavedCredentialSummary[] {
    this.data.entries = this.data.entries.filter((item) => item.id !== id);
    this.saveSync();
    this.onChanged();
    return this.listSummaries();
  }

  removeNeverSite(origin: string): void {
    const normalized = normalizeVaultOrigin(origin);
    const target = normalized ?? origin;
    const next = this.data.neverSites.filter((item) => item !== target);
    if (next.length !== this.data.neverSites.length) {
      this.data.neverSites = next;
      this.saveSync();
      this.onChanged();
    }
  }

  denyPromptsForTab(tabId: string): void {
    const before = this.pendingQueue.length;
    for (const prompt of this.pendingQueue) {
      if (prompt.tabId === tabId) {
        prompt.password = '';
      }
    }
    this.pendingQueue = this.pendingQueue.filter((prompt) => prompt.tabId !== tabId);
    if (this.pendingQueue.length !== before) {
      this.onChanged();
    }
  }

  clearAll(): void {
    for (const prompt of this.pendingQueue) {
      prompt.password = '';
    }
    this.pendingQueue = [];
    this.data = emptyVaultData();
    this.clearClipboardNowIfOurs();
    this.saveSync();
    this.onChanged();
  }

  private clearClipboardNowIfOurs(): void {
    if (this.clipboardTimer) {
      clearTimeout(this.clipboardTimer);
      this.clipboardTimer = null;
    }
    if (this.lastCopiedValue !== null) {
      try {
        if (clipboard.readText() === this.lastCopiedValue) {
          clipboard.clear();
        }
      } catch {
        // Ignore clipboard errors.
      }
      this.lastCopiedValue = null;
    }
  }

  dispose(): void {
    if (this.clipboardTimer) {
      clearTimeout(this.clipboardTimer);
      this.clipboardTimer = null;
    }
    for (const prompt of this.pendingQueue) {
      prompt.password = '';
    }
    this.pendingQueue = [];
    this.lastCopiedValue = null;
  }
}
