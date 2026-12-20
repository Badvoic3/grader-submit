import { type GraderProvider, isFinalStatus, type ProblemList } from '../grader/provider';
import { classifyConnectionError } from '../grader/connection';
import { NetworkError, RedirectRefusedError, ServerBusyError } from '../grader/errors';
import { normalizeProblem } from '../grader/types';
import type { Language, Problem, ProblemLimits, SubmissionBrief, SubmissionDetail, TutorPush } from '../grader/types';
import { type Freshness, RequestCache } from './cache';
import { LiveStream } from './liveStream';
import { STREAM, TIMING } from '../shared/constants';

/**
 * The one shared cache layer between the UI and the grader (no `vscode`
 * import, so request counts are unit tested).
 *
 * Request discipline:
 * - problem list: cached for the session; refreshed on demand or after a submit
 * - languages: cached for the session
 * - history per problem: fresh for 5 minutes
 * - submission details: cached forever once final, never while in progress
 * - file switches are debounced (400 ms) and only fetch missing/stale history
 * - same key in flight → same promise
 * - nothing is fetched while the panel is hidden; pending loads run when it is shown
 * - no background polling, no prefetching of other problems
 * - offline / 429 / 5xx: keep cached data and flag it as possibly out of date
 * - attachments: only on click, never cached (they are saved into the workspace);
 *   the same problem in flight → same promise
 * - tutor live push: only on events (panel shown, window focus with the panel shown, login, Refresh, once after a
 *   submit), fresh 60 s; a server without it (404) is not asked again this session; never while hidden
 * - tutor live connection (`LiveStream`): only where the live push exists, one per window, closed while hidden; it
 *   carries no content, each event asks for the push or the problem list again (the same requests as above)
 * - on a tutoring server the problem list is also loaded again (API only) when an event says it changed, when a push
 *   names a problem that isn't in it, and when the panel or window comes back and it is older than a minute
 */
export const HISTORY_TTL_MS = TIMING.historyTtlMs;
export const SWITCH_DEBOUNCE_MS = TIMING.switchDebounceMs;

const SESSION: Freshness = { kind: 'session' };
const HISTORY: Freshness = { kind: 'ttl', ms: HISTORY_TTL_MS };
const LIVE: Freshness = { kind: 'ttl', ms: TIMING.tutorLiveFreshMs };
const DETAIL: Freshness = { kind: 'final', final: (v) => isFinalStatus((v as SubmissionDetail).status) };

export interface LoadState {
  loading: boolean;
  /** Showing cached data because the last refresh failed (offline, 429, 5xx). */
  stale: boolean;
  error: string | null;
}

const IDLE: LoadState = { loading: false, stale: false, error: null };

export interface DataServiceOptions {
  client: () => GraderProvider;
  /** True when a request may be made (logged in, or a stored password allows a silent re-login). */
  canFetch: () => boolean;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  log?: (line: string) => void;
  describe?: (err: unknown) => string;
  /**
   * Persisted problem list (workspace state, with its timestamp). It is shown
   * immediately on startup but still counts as stale, so the session fetches once.
   */
  persist?: { load(): { at: number; list: ProblemList } | undefined; save(at: number, list: ProblemList): void };
}

export class DataService {
  readonly cache: RequestCache;
  /** Called after any cached data or load state changed. */
  onChange: () => void = () => {};
  /** Every failed load, with its cache key (the controller shows the connection banner / Retry). */
  onError: (err: unknown, key: string) => void = () => {};
  /** A load succeeded (the connection banner can be hidden). */
  onSuccess: () => void = () => {};
  /** Called after the problem list was (re)loaded, e.g. to re-run local matching. */
  onProblemsLoaded: () => void = () => {};

  private visible = false;
  private focused: number | null = null;
  private timer: unknown = null;
  /** A list load waiting for the panel: the full one, or the API-only one after a submit (penalties don't change). */
  private pendingProblems: false | 'full' | 'apiOnly' = false;
  private readonly states = new Map<string, LoadState>();
  private readonly downloads = new Map<number, ReturnType<GraderProvider['getAttachment']>>();
  private readonly limitsCache = new Map<number, Promise<ProblemLimits | null>>();
  private readonly limitsDone = new Set<number>();
  private readonly setTimer: NonNullable<DataServiceOptions['setTimer']>;
  private readonly clearTimer: NonNullable<DataServiceOptions['clearTimer']>;
  private readonly log: (line: string) => void;
  private readonly stream: LiveStream;
  private readonly now: () => number;

  constructor(private readonly opts: DataServiceOptions) {
    this.log = opts.log ?? (() => {});
    this.now = opts.now ?? (() => Date.now());
    this.cache = new RequestCache(this.now, this.log);
    this.setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = opts.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
    this.stream = new LiveStream({
      connect: async (onEvent, signal) => {
        const gen = this.cache.generation;
        try {
          return await this.opts.client().tutorEvents(onEvent, signal);
        } catch (err) {
          if (gen === this.cache.generation) this.loginProblem(err);
          throw err;
        }
      },
      onEvent: (name) => this.onLiveEvent(name),
      now: this.now,
      setTimer: this.setTimer,
      clearTimer: this.clearTimer,
      log: this.log,
    });
    this.restorePersisted();
  }

  dispose(): void {
    this.stream.stop();
    if (this.timer !== null) this.clearTimer(this.timer);
    if (this.problemsTimer !== null) this.clearTimer(this.problemsTimer);
  }

  /** Seed the cache with the saved list (marked stale: the first load of the session fetches). */
  private restorePersisted(): void {
    let saved: { at: number; list: ProblemList } | undefined;
    try {
      saved = this.opts.persist?.load();
    } catch {
      saved = undefined;
    }
    const raw = saved?.list as Partial<ProblemList> | undefined;
    if (!saved || !raw || !Array.isArray(raw.problems)) return;
    // Saved by an older version: fill in missing fields instead of trusting the shape.
    const list: ProblemList = {
      problems: raw.problems.filter((p) => p && typeof p.id === 'number').map((p) => normalizeProblem(p)),
      listStatus: raw.listStatus ?? 'loaded',
      topics: Array.isArray(raw.topics) ? raw.topics : null,
    };
    this.cache.set('problems', list);
    this.cache.invalidate('problems');
    this.persistedAt = saved.at;
  }

  /** When the shown problem list was fetched (persisted or this session). */
  persistedAt: number | null = null;

  // ------------------------------------------------------------- reading

  problemList(): ProblemList | undefined {
    return this.cache.peek<ProblemList>('problems')?.value;
  }

  history(problemId: number): SubmissionBrief[] | undefined {
    return this.cache.peek<SubmissionBrief[]>(historyKey(problemId))?.value;
  }

  detail(id: number): SubmissionDetail | undefined {
    return this.cache.peek<SubmissionDetail>(detailKey(id))?.value;
  }

  state(key: 'problems' | `history:${number}` | `detail:${number}`): LoadState {
    return this.states.get(key) ?? IDLE;
  }

  historyState(problemId: number): LoadState {
    return this.state(historyKey(problemId));
  }

  isVisible(): boolean {
    return this.visible;
  }

  // --------------------------------------------------------- visibility

  /** The sidebar became visible / hidden. Pending loads run when it becomes visible. */
  setVisible(v: boolean): void {
    if (this.visible === v) return;
    this.visible = v;
    this.log(`panel ${v ? 'visible' : 'hidden'}`);
    if (!v) {
      this.stream.stop();
      if (this.problemsTimer !== null) {
        this.clearTimer(this.problemsTimer);
        this.problemsTimer = null;
        if (!this.pendingProblems) this.pendingProblems = 'apiOnly';
      }
      return;
    }
    if (this.pendingProblems === 'apiOnly') void this.reloadList();
    else if (this.pendingProblems) void this.loadProblems(true);
    if (this.focused !== null && !this.cache.isFresh(historyKey(this.focused), HISTORY)) void this.loadHistory(this.focused);
    void this.lookForTutor();
  }

  /**
   * The active file's problem changed. Debounced: rapid switching causes at
   * most one fetch, and none while the cached history is fresh.
   */
  focusProblem(problemId: number | null): void {
    this.focused = problemId;
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = this.setTimer(() => {
      this.timer = null;
      const id = this.focused;
      if (id === null || !this.visible || !this.opts.canFetch()) return;
      if (this.cache.isFresh(historyKey(id), HISTORY)) this.log(`switch    ${historyKey(id)} fresh, no request`);
      else void this.loadHistory(id);
    }, SWITCH_DEBOUNCE_MS);
  }

  // ------------------------------------------------------------ loading

  /** Problem list (+ /main/list penalties). Deferred while the panel is hidden. */
  async loadProblems(force = false): Promise<ProblemList | undefined> {
    if (!this.visible) {
      this.pendingProblems = 'full';
      this.log('problems: deferred (panel hidden)');
      return this.problemList();
    }
    this.pendingProblems = false;
    const fresh = !force && this.cache.isFresh('problems', SESSION);
    const gen = this.cache.generation;
    let ok = false;
    const list = await this.run('problems', async () => {
      const l = await this.cache.get('problems', SESSION, () => this.opts.client().listProblems(), force);
      ok = true;
      return l;
    });
    if (gen !== this.cache.generation) return undefined; // the account changed meanwhile
    if (list && !fresh && ok) {
      this.savePersisted();
      this.onProblemsLoaded();
    }
    // Login and Refresh also look for a tutor's push (fresh 60 s, so a quick second Refresh doesn't).
    if (force) void this.checkLive();
    return list;
  }

  async languages(): Promise<Language[]> {
    return this.cache.get('languages', SESSION, () => this.opts.client().languages());
  }

  async loadHistory(problemId: number, force = false): Promise<SubmissionBrief[] | undefined> {
    if (!this.visible) return this.history(problemId);
    const key = historyKey(problemId);
    return this.run(key, () => this.cache.get(key, HISTORY, () => this.opts.client().listSubmissions(problemId), force));
  }

  /** Drop a problem's cached history without fetching it: the next look at it asks the grader again. */
  forgetHistory(problemId: number): void {
    this.cache.invalidate(historyKey(problemId));
  }

  /** Full detail, on demand. Cached forever once final; in-progress ones are always refetched. */
  async loadDetail(id: number): Promise<SubmissionDetail | undefined> {
    const key = detailKey(id);
    return this.run(key, () => this.cache.get(key, DETAIL, () => this.opts.client().getSubmission(id)));
  }

  /** Store a detail we already have (e.g. the final poll response) without another request. */
  recordDetail(d: SubmissionDetail): void {
    if (isFinalStatus(d.status)) this.cache.set(detailKey(d.id), d);
  }

  /**
   * After a submission is final: refresh that problem's history and the
   * problem list (API only, penalties kept) exactly once.
   */
  async afterSubmit(problemId: number): Promise<void> {
    this.cache.invalidate(historyKey(problemId));
    this.cache.invalidate('problems');
    if (!this.visible) {
      if (this.pendingProblems !== 'full') this.pendingProblems = 'apiOnly';
      return;
    }
    await Promise.all([this.loadHistory(problemId, true), this.refreshAfterSubmit(), this.checkLive(true)]);
  }

  // ---------------------------------------------------- tutor live push

  /** A server without the live API (404) for this account: not asked again until the account changes. */
  private liveUnsupported = false;
  /** This server answered the live API for this account: the live connection and the list reloads are for it only. */
  private tutorServer = false;
  get isTutorServer(): boolean {
    return this.tutorServer;
  }
  /** Pushes opened or dismissed here: an answer that was already on its way must not bring one back. */
  private readonly liveDone = new Set<string>();
  /** The push ids whose unknown problem already caused a reload of the list. */
  private readonly liveListed = new Set<string>();

  /**
   * Look for a tutor's push: only when an event asks (see the class comment), only while visible, at most once a
   * minute unless `force` (after a submit, or the live connection said so). Failures are logged, not shown: the notice
   * is a nice-to-have. False when it couldn't ask.
   */
  async checkLive(force = false): Promise<boolean> {
    if (!this.visible || this.liveUnsupported || !this.opts.canFetch()) return false;
    if (this.tutorServer) this.stream.start();
    if (!force && this.cache.isFresh('tutorLive', LIVE)) return true;
    const gen = this.cache.generation;
    try {
      const r = await this.cache.get('tutorLive', LIVE, () => this.opts.client().tutorLive(), force);
      if (gen !== this.cache.generation) return false;
      if (r === 'unsupported') {
        this.liveUnsupported = true;
        this.log('tutorLive: not on this server (404), not asked again');
      } else {
        this.tutorServer = true;
        if (this.visible) this.stream.start();
        this.listPushedProblem();
      }
      this.onChange();
      return true;
    } catch (err) {
      if (gen === this.cache.generation) this.loginProblem(err);
      this.log(`tutorLive: ${(this.opts.describe?.(err) ?? String(err))}`);
      return false;
    }
  }

  /** An expired login is the one failure of these quiet requests that is shown: a refused password must be forgotten, not sent again. */
  private loginProblem(err: unknown): void {
    if (classifyConnectionError(err)?.kind === 'session') this.onError(err, 'problems');
  }

  /** The panel was shown, or this window got the focus: look for a push, and for problems released meanwhile. */
  async lookForTutor(): Promise<void> {
    if (await this.checkLive()) this.reloadOldList();
  }

  /** The live connection said something. It carries no content: the normal requests follow. */
  private onLiveEvent(name: string): void {
    if (!this.visible) return;
    if (name === 'push') void this.pushChanged();
    else if (name === 'problems') this.problemsChanged();
    else if (name === 'open') {
      // Whatever happened while it was closed.
      void this.pushChanged();
      this.reloadOldList();
    }
  }

  private pushChecking = false;
  private pushAgain = false;

  /** Ask for the push now. An answer already on its way may be older than the event, so it is not shared. */
  private async pushChanged(): Promise<void> {
    this.pushAgain = true;
    if (this.pushChecking || this.markingSeen) return;
    this.pushChecking = true;
    try {
      while (this.pushAgain && !this.markingSeen) {
        this.pushAgain = false;
        await this.cache.pending('tutorLive')?.catch(() => {});
        await this.checkLive(true);
      }
    } finally {
      this.pushChecking = false;
    }
  }

  private problemsTimer: unknown = null;
  private problemsAskedAt = Number.NEGATIVE_INFINITY;

  /** Problems were released or withdrawn: one reload for a burst of them. */
  private problemsChanged(): void {
    if (this.problemsTimer !== null) return;
    const now = this.now();
    const wait = Math.max(STREAM.problemsDebounceMs, this.problemsAskedAt + STREAM.problemsEveryMs - now);
    this.problemsTimer = this.setTimer(() => {
      this.problemsTimer = null;
      this.problemsAskedAt = this.now();
      void this.reloadList();
    }, wait);
  }

  /** A push may name a problem released a moment ago: reload the list once for it, before the student presses Open. */
  private listPushedProblem(): void {
    const list = this.problemList();
    if (!list) return;
    const missing = this.livePushes().filter((p) => p.problemId !== null && !this.liveListed.has(p.id) && !list.problems.some((x) => x.id === p.problemId));
    if (!missing.length) return;
    for (const p of missing) this.liveListed.add(p.id);
    void this.reloadList();
  }

  /** Only on a tutoring server, at most once a minute (the user's decision, 2026-12-17). */
  private reloadOldList(): void {
    if (!this.visible || !this.tutorServer || !this.opts.canFetch()) return;
    const at = this.cache.peek('problems')?.at;
    // No list, or one marked out of date: its own load is on the way or waiting.
    if (at === undefined || at === Number.NEGATIVE_INFINITY || this.now() - at < STREAM.problemsOldMs) return;
    void this.reloadList();
  }

  /** The list from the API only; when its problems changed, the open file is matched again. */
  private async reloadList(): Promise<void> {
    if (!this.visible || !this.opts.canFetch()) return;
    const ids = () => this.problemList()?.problems.map((p) => p.id).join() ?? '';
    const before = ids();
    const gen = this.cache.generation;
    await this.cache.pending('problems')?.catch(() => {});
    if (gen !== this.cache.generation) return;
    await this.refreshAfterSubmit();
    if (gen === this.cache.generation && ids() !== before) this.onProblemsLoaded();
  }

  /** The unread pushes to show, newest first. */
  livePushes(): TutorPush[] {
    const v = this.cache.peek<TutorPush[] | 'unsupported'>('tutorLive')?.value;
    return v && v !== 'unsupported' ? v.filter((p) => !this.liveDone.has(p.id)) : [];
  }

  /** A request succeeded elsewhere: a live connection that gave up while offline may try again. */
  connectionOk(): void {
    if (this.visible) this.stream.resume();
  }

  /** The server answers each "seen" with a `push` event: they wait until all are sent, then one request follows. */
  private markingSeen = 0;

  /**
   * Open, ✕ or Dismiss all: hide them at once and tell the server once each, one after another (never retried; what
   * fails comes back in the next session). Only the ids the student saw, so one that arrives meanwhile stays.
   */
  async markLiveSeen(...ids: string[]): Promise<void> {
    const known = new Set(this.livePushes().map((p) => p.id));
    const seen = [...new Set(ids)].filter((id) => known.has(id));
    if (!seen.length) return;
    for (const id of seen) this.liveDone.add(id);
    this.onChange();
    const gen = this.cache.generation;
    this.markingSeen++;
    try {
      for (const id of seen) {
        if (gen !== this.cache.generation) return; // another account or server by now
        await this.opts.client().tutorSeen(id);
      }
    } catch (err) {
      this.log(`tutorSeen: ${(this.opts.describe?.(err) ?? String(err))}`);
    } finally {
      this.markingSeen--;
      if (this.pushAgain && !this.markingSeen) void this.pushChanged();
    }
  }

  /** The problem list from the API only, keeping the list page's data (penalties don't change by submitting). */
  private async refreshAfterSubmit(): Promise<void> {
    this.pendingProblems = false;
    const prevList = this.problemList();
    const previous = prevList?.problems;
    const gen = this.cache.generation;
    await this.run('problems', () =>
      this.cache.get('problems', SESSION, () => this.opts.client().listProblems({ penalties: false, previous, previousTopics: prevList?.topics ?? null }), true),
    );
    if (gen === this.cache.generation) this.savePersisted();
  }

  /** Replace one problem in the cached list (e.g. after a fresh per-problem fetch). */
  updateProblem(p: Problem): void {
    const list = this.problemList();
    if (!list) return;
    this.cache.set('problems', { ...list, problems: list.problems.map((x) => (x.id === p.id ? { ...p, list: x.list } : x)) });
    this.onChange();
  }

  private savePersisted(): void {
    const e = this.cache.peek<ProblemList>('problems');
    if (e && e.at !== Number.NEGATIVE_INFINITY) {
      this.persistedAt = e.at;
      this.opts.persist?.save(e.at, e.value);
    }
  }

  /** "Clear Cached Data" → downloaded files: forget submission details (refetched when opened again). */
  forgetDetails(): void {
    this.cache.deletePrefix('detail:');
    for (const k of [...this.states.keys()]) if (k.startsWith('detail:')) this.states.delete(k);
    this.onChange();
  }

  clear(): void {
    if (this.timer !== null) this.clearTimer(this.timer);
    this.limitsCache.clear();
    this.limitsDone.clear();
    this.persistedAt = null;
    this.timer = null;
    this.cache.clear();
    this.states.clear();
    this.pendingProblems = false;
    this.focused = null;
    this.liveUnsupported = false;
    this.tutorServer = false;
    this.liveDone.clear();
    this.liveListed.clear();
    if (this.problemsTimer !== null) this.clearTimer(this.problemsTimer);
    this.problemsTimer = null;
    this.stream.reset();
    this.onChange();
  }

  /**
   * A problem's attachment (`files/attachment`), only when the user asks for
   * it. Not cached; a second click while it is downloading shares the request.
   * Errors are thrown to the caller (which shows them once).
   */
  downloadAttachment(problemId: number): ReturnType<GraderProvider['getAttachment']> {
    const key = `attachment:${problemId}`;
    const inFlight = this.downloads.get(problemId);
    if (inFlight) {
      this.log(`cache dedup ${key} (request already in flight)`);
      return inFlight;
    }
    this.log(`cache miss ${key} (never cached)`);
    const p = this.opts
      .client()
      .getAttachment(problemId)
      .then((v) => {
        this.onSuccess();
        return v;
      })
      .finally(() => this.downloads.delete(problemId));
    this.downloads.set(problemId, p);
    return p;
  }

  /**
   * A problem's limits: one request per problem per session, only when the
   * runner asks, shared while in flight. Any failure means no limits (the
   * runner has defaults), with no banner: a run works offline. Only a
   * connection failure is asked again, by the next run: never by a timer.
   */
  limits(problemId: number): Promise<ProblemLimits | null> {
    const key = `limits:${problemId}`;
    const known = this.limitsCache.get(problemId);
    if (known) {
      this.log(`cache ${this.limitsDone.has(problemId) ? 'hit ' : 'dedup'} ${key}`);
      return known;
    }
    if (!this.opts.canFetch()) return Promise.resolve(null);
    this.log(`cache miss ${key}`);
    const p = this.opts.client().problemLimits(problemId).catch((err) => {
      this.log(`limits not read for ${problemId}: ${err instanceof Error ? err.message : String(err)}`);
      // Offline for now: the next run may ask again. A page that didn't have them won't change.
      if (err instanceof NetworkError && !(err instanceof RedirectRefusedError) && !(err instanceof ServerBusyError)) this.limitsCache.delete(problemId);
      return null;
    }).finally(() => this.limitsDone.add(problemId));
    this.limitsCache.set(problemId, p);
    return p;
  }

  /** Is this problem's attachment downloading right now? */
  isDownloading(problemId: number): boolean {
    return this.downloads.has(problemId);
  }

  /** Track loading / stale / error per key; on network trouble keep the cached value. */
  private async run<T>(key: string, fn: () => Promise<T>): Promise<T | undefined> {
    const gen = this.cache.generation;
    this.states.set(key, { loading: true, stale: this.states.get(key)?.stale ?? false, error: null });
    this.onChange();
    try {
      const v = await fn();
      if (gen !== this.cache.generation) return undefined; // started for the previous account
      this.states.set(key, IDLE);
      this.onSuccess();
      return v;
    } catch (err) {
      if (gen !== this.cache.generation) return undefined; // its error belongs to the previous account
      const cached = this.cache.peek<T>(key);
      const msg = this.opts.describe?.(err) ?? (err instanceof Error ? err.message : String(err));
      // Connection problems are shown once, in the banner; the section only says "may be out of date".
      const connection = classifyConnectionError(err) !== null;
      this.states.set(key, { loading: false, stale: !!cached, error: connection ? null : msg });
      if (cached) this.log(`${key}: showing cached data (${msg})`);
      this.onError(err, key);
      return cached?.value;
    } finally {
      this.onChange();
    }
  }
}

export const historyKey = (id: number) => `history:${id}` as const;
export const detailKey = (id: number) => `detail:${id}` as const;
