import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import readline from 'node:readline';
import { app, type Session } from 'electron';
import {
  AIO_NET_DEFAULT_START_PORT,
  buildEngineArgs,
  buildProxyConfig,
  createInitialAioNetState,
  parseEngineLine,
  type AioNetState,
} from '../shared/aionet';

const READY_TIMEOUT_MS = 15_000;
const STOP_GRACE_MS = 2_000;

function isPortFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', () => {
      resolve(false);
    });
    server.listen({ host: '127.0.0.1', port }, () => {
      server.close(() => resolve(true));
    });
  });
}

async function findFreePort(startPort: number): Promise<number> {
  for (let port = startPort; port < startPort + 100; port++) {
    if (await isPortFree(port)) {
      return port;
    }
  }
  throw new Error(`No free local port found starting from ${startPort}.`);
}

function resolveEngineBinaryPath(): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'bin', 'aio-net.exe');
  }
  const appPathCandidate = path.join(app.getAppPath(), 'bin', 'aio-net.exe');
  if (fs.existsSync(appPathCandidate)) {
    return appPathCandidate;
  }
  return path.join(process.cwd(), 'bin', 'aio-net.exe');
}

export class AioNetEngine {
  private readonly webSession: Session;
  private readonly onChanged: () => void;

  private proc: ChildProcessWithoutNullStreams | null = null;
  private stdoutReader: readline.Interface | null = null;
  private state: AioNetState;
  private intentionalStop = false;
  private startPromise: Promise<boolean> | null = null;

  constructor(webSession: Session, initialEnabled: boolean, onChanged: () => void) {
    this.webSession = webSession;
    this.state = createInitialAioNetState(initialEnabled);
    this.onChanged = onChanged;
  }

  getState(): AioNetState {
    return this.state;
  }

  private updateState(patch: Partial<AioNetState>): void {
    this.state = { ...this.state, ...patch };
    this.onChanged();
  }

  /**
   * Starts AIO Net, waits for `{"type":"ready","port":N}`, applies the SOCKS5 proxy
   * exclusively to the `persist:aiotube` session, and closes existing connections.
   * Returns true if ready, false if startup failed (never silently falls back to direct).
   */
  async start(): Promise<boolean> {
    if (this.startPromise) {
      return this.startPromise;
    }
    this.startPromise = this.startInternal().finally(() => {
      this.startPromise = null;
    });
    return this.startPromise;
  }

  private async startInternal(): Promise<boolean> {
    await this.stopProcessOnly();
    this.intentionalStop = false;

    const binaryPath = resolveEngineBinaryPath();
    if (!fs.existsSync(binaryPath)) {
      this.updateState({
        enabled: true,
        status: 'failed',
        port: null,
        error: `AIO Net engine binary was not found at ${binaryPath}.`,
      });
      return false;
    }

    let chosenPort: number;
    try {
      chosenPort = await findFreePort(AIO_NET_DEFAULT_START_PORT);
    } catch (error) {
      this.updateState({
        enabled: true,
        status: 'failed',
        port: null,
        error: error instanceof Error ? error.message : 'Unable to pick a local port.',
      });
      return false;
    }

    this.updateState({
      enabled: true,
      status: 'starting',
      port: null,
      error: null,
      bypassCount: 0,
      blockedCount: 0,
      cutCount: 0,
    });

    const args = buildEngineArgs(chosenPort);
    let child: ChildProcessWithoutNullStreams;
    try {
      child = spawn(binaryPath, args, {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (error) {
      this.updateState({
        enabled: true,
        status: 'failed',
        port: null,
        error: error instanceof Error ? error.message : 'Failed to start AIO Net engine.',
      });
      return false;
    }

    this.proc = child;
    this.stdoutReader = readline.createInterface({
      input: child.stdout,
      crlfDelay: Infinity,
    });

    let stderrTail = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderrTail = (stderrTail + chunk.toString('utf-8')).slice(-500);
    });

    return new Promise<boolean>((resolve) => {
      let settled = false;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(ok);
      };

      const timer = setTimeout(() => {
        if (!settled) {
          this.updateState({
            enabled: true,
            status: 'failed',
            port: null,
            error: 'AIO Net engine did not report ready in time.',
          });
          void this.stopProcessOnly();
          finish(false);
        }
      }, READY_TIMEOUT_MS);

      this.stdoutReader?.on('line', (line) => {
        const event = parseEngineLine(line);
        if (!event) return;

        switch (event.type) {
          case 'ready': {
            void this.applyProxyAndMarkReady(event.port).then((ok) => finish(ok));
            break;
          }
          case 'stats': {
            this.updateState({
              stats: {
                bypass: typeof event.data.bypass === 'number' ? event.data.bypass : this.state.stats.bypass,
                blocked: typeof event.data.blocked === 'number' ? event.data.blocked : this.state.stats.blocked,
                cut: typeof event.data.cut === 'number' ? event.data.cut : this.state.stats.cut,
                raw: event.data,
              },
            });
            break;
          }
          case 'bypass':
            this.updateState({ bypassCount: this.state.bypassCount + 1 });
            break;
          case 'blocked':
            this.updateState({ blockedCount: this.state.blockedCount + 1 });
            break;
          case 'cut':
            this.updateState({ cutCount: this.state.cutCount + 1 });
            break;
          case 'error':
            this.updateState({
              status: 'failed',
              error: event.message,
            });
            finish(false);
            break;
          case 'stopped':
            if (this.intentionalStop) {
              this.updateState({ status: 'stopped', port: null });
            }
            break;
        }
      });

      child.once('error', (error) => {
        if (this.proc === child) {
          this.proc = null;
        }
        if (!this.intentionalStop) {
          this.updateState({
            enabled: true,
            status: 'failed',
            port: null,
            error: error.message || 'AIO Net process error.',
          });
        }
        finish(false);
      });

      child.once('exit', (code, signal) => {
        if (this.proc === child) {
          this.proc = null;
          this.stdoutReader?.close();
          this.stdoutReader = null;
        }
        if (!this.intentionalStop) {
          const reason =
            stderrTail.trim() ||
            `AIO Net exited unexpectedly (${signal ?? `code ${code ?? 'unknown'}`}).`;
          this.updateState({
            enabled: true,
            status: 'failed',
            port: null,
            error: reason,
          });
        }
        finish(false);
      });
    });
  }

  private async applyProxyAndMarkReady(port: number): Promise<boolean> {
    try {
      await this.webSession.setProxy(buildProxyConfig(port));
      await this.webSession.closeAllConnections();
      this.updateState({
        enabled: true,
        status: 'ready',
        port,
        error: null,
      });
      this.sendStats();
      return true;
    } catch (error) {
      this.updateState({
        enabled: true,
        status: 'failed',
        port: null,
        error: error instanceof Error ? error.message : 'Failed to configure session proxy.',
      });
      return false;
    }
  }

  sendStats(): void {
    if (!this.proc || this.proc.killed || !this.proc.stdin.writable) return;
    try {
      this.proc.stdin.write('STATS\n');
    } catch {
      // Ignore write error if process is exiting.
    }
  }

  private async stopProcessOnly(): Promise<void> {
    const child = this.proc;
    this.proc = null;
    if (this.stdoutReader) {
      this.stdoutReader.close();
      this.stdoutReader = null;
    }
    if (!child) return;

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(killTimer);
        resolve();
      };

      const killTimer = setTimeout(() => {
        try {
          child.kill();
        } catch {
          // Ignore if already exited.
        }
        finish();
      }, STOP_GRACE_MS);

      child.once('exit', finish);

      try {
        if (child.stdin.writable) {
          child.stdin.write('STOP\n');
          child.stdin.end();
        }
      } catch {
        // Closing stdin triggers engine exit as well.
      }
    });
  }

  /**
   * Stops the engine and explicitly switches the browser session to direct connection.
   */
  async disable(): Promise<void> {
    this.intentionalStop = true;
    await this.stopProcessOnly();
    await this.webSession.setProxy({ mode: 'direct' });
    await this.webSession.closeAllConnections();
    this.updateState({
      enabled: false,
      status: 'disabled',
      port: null,
      error: null,
    });
  }

  /**
   * Explicit user action after a failure ("Continue without AIO Net").
   * Never invoked automatically.
   */
  async continueWithoutEngine(): Promise<void> {
    this.intentionalStop = true;
    await this.stopProcessOnly();
    await this.webSession.setProxy({ mode: 'direct' });
    await this.webSession.closeAllConnections();
    this.updateState({
      status: 'bypassed',
      port: null,
      error: null,
    });
  }

  async shutdown(): Promise<void> {
    this.intentionalStop = true;
    await this.stopProcessOnly();
  }
}
