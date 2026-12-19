import { NetworkError, RedirectRefusedError } from '../grader/errors';
import { STREAM } from '../shared/constants';

/**
 * Keeps one live connection to a tutoring server open while it is wanted (the panel is shown, the account is logged
 * in). The server only says "something changed"; the caller then makes its normal request. No `vscode` import.
 *
 * - a lost connection is tried again after 4 s, doubling to 60 s, with jitter
 * - offline it gives up after `STREAM.maxFailures` tries in a row: `start()` (panel shown, window focus) or `resume()`
 *   (another request succeeded) tries again
 * - a login problem stops it at once: it never logs in again by itself in a loop (the server throttles logins)
 * - a server without it is not asked again until `reset()` (another account)
 */
export interface LiveStreamOptions {
  /** Opens the connection; `onEvent('open')` once it stands, then the server's event names. Resolves when it ends. */
  connect: (onEvent: (name: string) => void, signal: AbortSignal) => Promise<'ended' | 'unsupported'>;
  /** `open`, or an event's name. */
  onEvent: (name: string) => void;
  now: () => number;
  setTimer: (fn: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
  random?: () => number;
  log?: (line: string) => void;
}

export class LiveStream {
  private abort: AbortController | null = null;
  private timer: unknown = null;
  private failures = 0;
  private unsupported = false;
  private open = false;

  constructor(private readonly opts: LiveStreamOptions) {}

  /** The server has said it is listening to us, and the connection hasn't ended. */
  get connected(): boolean {
    return this.open;
  }

  /** Wanted: connect now, unless it is already connected, connecting or waiting to try again. */
  start(): void {
    if (this.unsupported || this.abort || this.timer !== null) return;
    this.failures = 0;
    void this.run();
  }

  /** Another request got through: if this gave up while offline, try again. Does nothing when never started or stopped. */
  resume(): void {
    if (this.gaveUp) this.start();
  }
  private gaveUp = false;

  stop(): void {
    this.gaveUp = false;
    this.open = false;
    if (this.timer !== null) this.opts.clearTimer(this.timer);
    this.timer = null;
    this.abort?.abort();
    this.abort = null;
  }

  /** Another account or server: what was learned about the last one no longer counts. */
  reset(): void {
    this.stop();
    this.unsupported = false;
  }

  private async run(): Promise<void> {
    this.gaveUp = false;
    const abort = (this.abort = new AbortController());
    const mine = () => this.abort === abort;
    let openedAt: number | null = null;
    let stop: string | null = null;
    try {
      const end = await this.opts.connect((name) => {
        if (!mine()) return;
        if (name === 'open') {
          openedAt = this.opts.now();
          this.open = true;
          this.opts.log?.('live connection open');
        }
        this.opts.onEvent(name);
      }, abort.signal);
      if (end === 'unsupported') {
        if (mine()) this.unsupported = true;
        stop = 'not on this server, not asked again';
      }
    } catch (err) {
      // Anything but a connection problem (login expired, refused) would only repeat itself.
      if (!(err instanceof NetworkError) || err instanceof RedirectRefusedError) stop = `stopped: ${err instanceof Error ? err.message : String(err)}`;
    }
    if (!mine()) return; // stopped meanwhile, or a newer connection took over
    this.abort = null;
    this.open = false;
    if (stop) {
      this.opts.log?.(`live connection ${stop}`);
      return;
    }
    // Only a connection that lasted counts as a success: a server that hangs up at once must not be hammered.
    if (openedAt !== null && this.opts.now() - openedAt >= STREAM.stableMs) this.failures = 0;
    this.failures++;
    if (this.failures > STREAM.maxFailures) {
      this.gaveUp = true;
      this.opts.log?.('live connection paused until the next successful request');
      return;
    }
    const wait = Math.min(STREAM.retryMaxMs, STREAM.retryMs * 2 ** (this.failures - 1));
    const ms = Math.round(wait * (0.75 + 0.5 * (this.opts.random ?? Math.random)()));
    this.opts.log?.(`live connection lost, next try in ${Math.round(ms / 1000)} s`);
    this.timer = this.opts.setTimer(() => {
      this.timer = null;
      void this.run();
    }, ms);
  }
}
