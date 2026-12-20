import { SERVER_SCORE_CAP, TIMING } from '../shared/constants';
/** A language as the API reports it (`GET /api/v1/languages`). */
export interface Language {
  id: number;
  /** Display name, e.g. `C++` (API `pretty_name`). */
  name: string;
  /** Internal name, e.g. `cpp` (API `name`). */
  code: string;
  /** File extension without dot, e.g. `cpp`. */
  ext: string;
}

/** Hint / AI-assist penalty and dataset mode, read from the `/main/list` HTML (the API lacks it). */
export interface ListScoreInfo {
  /** Raw max points shown by the list (`td[data-order]`). */
  rawMax: number | null;
  /** Adjusted score the list shows in green (null in raw-sum mode). */
  adjusted: number | null;
  /** Total hint + AI-assist cost ("Full score reduced by N"), 0 if none. */
  cost: number;
  hintCount: number;
  aiCount: number;
  /** Live dataset uses "raw sum" scoring: no 100 cap, no penalty. */
  rawSum: boolean;
}

/** A problem's limits on the grader. */
export interface ProblemLimits {
  timeMs: number;
  memoryMB: number;
}

export interface Problem {
  id: number;
  /** Short code name (the file-name stem students use), e.g. `hw01_sum`. */
  name: string;
  /** Human title. */
  fullName: string;
  /** Max points over regular submissions (API `best_score`), null when untried. */
  bestScore: number | null;
  lastScore: number | null;
  lastResult: string | null;
  lastSubmissionId: number | null;
  lastSubmissionTime: string | null;
  submissionCount: number;
  hasTestcase: boolean;
  hasAttachment: boolean;
  /** Allowed language ids; null = all languages. */
  permittedLanguageIds: number[] | null;
  /** Public tag names (API `tags`). */
  tags: string[];
  /** From the HTML problem list, when it could be loaded. */
  list: ListScoreInfo | null;
}

/**
 * Fill in fields that older saved data (workspace state from a previous
 * version) may lack, so restored problems always have the current shape.
 */
export function normalizeProblem(p: Partial<Problem> & { id: number }): Problem {
  return {
    id: p.id,
    name: typeof p.name === 'string' ? p.name : `#${p.id}`,
    fullName: typeof p.fullName === 'string' ? p.fullName : (p.name ?? ''),
    bestScore: typeof p.bestScore === 'number' ? p.bestScore : null,
    lastScore: typeof p.lastScore === 'number' ? p.lastScore : null,
    lastResult: p.lastResult ?? null,
    lastSubmissionId: p.lastSubmissionId ?? null,
    lastSubmissionTime: p.lastSubmissionTime ?? null,
    submissionCount: typeof p.submissionCount === 'number' ? p.submissionCount : 0,
    hasTestcase: !!p.hasTestcase,
    hasAttachment: !!p.hasAttachment,
    permittedLanguageIds: Array.isArray(p.permittedLanguageIds) ? p.permittedLanguageIds : null,
    tags: Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === 'string') : [],
    list: p.list ?? null,
  };
}

/** A "topic" tag the website shows as a filter pill (`Tag.where(kind: 'topic')`). */
export interface TopicTag {
  name: string;
  description: string | null;
}

/** Status as on the website's problem list (`main/_problem.html.haml`). */
export type ProblemStatus = 'solved' | 'inprogress' | 'untried';

/** solved = submitted and best >= 100; inprogress = submitted and best < 100; untried = no submission. */
/** Submitted at least once (the website's rule): an untried problem has no score, even when the API reports `best_score: 0`. */
export function wasSubmitted(p: Pick<Problem, 'submissionCount'> & { lastSubmissionId?: number | null }): boolean {
  return p.submissionCount > 0 || (p.lastSubmissionId ?? null) !== null;
}

export function problemStatus(p: Pick<Problem, 'submissionCount' | 'bestScore' | 'lastSubmissionId'>): ProblemStatus {
  if (!wasSubmitted(p)) return 'untried';
  return (p.bestScore ?? 0) >= SERVER_SCORE_CAP ? 'solved' : 'inprogress';
}

export interface Verdict {
  /** 1-based test number. */
  index: number;
  ok: boolean;
  /** e.g. `Test 10 of 20: Wrong Answer`. */
  label: string;
  /** cafe-grader result kind, e.g. `correct`, `wrong`, `time_limit` (or `unknown`). */
  kind: string;
  /** Scoring group (1-based) for tests inside `[...]`. */
  group?: number;
}

export type SubmissionApiStatus =
  | 'submitted'
  | 'evaluating'
  | 'done'
  | 'compilation_error'
  | 'compilation_success'
  | 'grader_error'
  | string;

export interface SubmissionResult {
  id: number;
  /** Attempt number for this problem (API `number`). */
  number: number | null;
  problemId: number;
  status: SubmissionApiStatus;
  state: 'pending' | 'graded';
  points: number | null;
  comment: string | null;
  compilerMessage: string | null;
  compileError: boolean;
  verdicts: Verdict[];
  submittedAt: string | null;
  language: string | null;
}

export interface EvaluationResult {
  testcaseId: number;
  /** cafe-grader result kind: correct, wrong, partial, time_limit, ... */
  result: string | null;
  score: number | null;
  /** Milliseconds (the website shows time / 1000 s). */
  timeMs: number | null;
  /** Kilobytes (the website shows memory / 1024 MB). */
  memoryKb: number | null;
}

/** `GET /api/v1/submissions/{id}` in full. */
export interface SubmissionDetail extends SubmissionResult {
  /** Only for your own submissions. */
  source: string | null;
  sourceFilename: string | null;
  maxRuntimeMs: number | null;
  peakMemoryKb: number | null;
  evaluations: EvaluationResult[];
  /** Tutoring server only: the student's latest "how hard" answer for this problem (1–5), null = none, undefined = it doesn't say. */
  rated?: number | null;
}

/**
 * A tutor's live push (`GET /api/v1/tutor/live`, an extension of the API that only the tutoring server has):
 * "do this problem now", a page, or only a message. Checked and trimmed by `parseTutorPush`.
 */
export interface TutorPush {
  id: string;
  kind: 'problem' | 'link' | 'note';
  /** kind problem. */
  problemId: number | null;
  title: string;
  message: string;
  /** kind link: an address `webAddress` accepts. */
  url: string | null;
  /** kind problem: what a new file holds. `skeleton`: the source `GraderProvider.starter` returns; else nothing. */
  starter: 'blank' | 'skeleton' | null;
  /** A second page offered with the push (today's page, a video). */
  link: { url: string; title: string } | null;
}

/**
 * An address a tutor may send: on the grader's own origin, or https anywhere (the user's decision, 2026-12-17).
 * Null for everything else (http elsewhere, `javascript:`, `vscode:`, `file:`, an address with a name or password in it).
 */
export function webAddress(raw: unknown, baseUrl: string): string | null {
  if (typeof raw !== 'string' || !raw || raw.length > 2000) return null;
  try {
    const u = new URL(raw, baseUrl);
    if (u.username || u.password) return null;
    return u.origin === new URL(baseUrl).origin || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

/** The host to name before opening an address, or null on the grader's own site. */
export function otherHost(url: string, baseUrl: string): string | null {
  const u = new URL(url);
  return u.origin === new URL(baseUrl).origin ? null : u.host;
}

/** The server's push as the extension may use it, or null (missing, malformed, expired, or an address that may not be opened). */
export function parseTutorPush(raw: unknown, baseUrl: string, now = Date.now()): TutorPush | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(p.id)) return null;
  if (p.kind !== 'problem' && p.kind !== 'link') return null;
  if (typeof p.expires_at === 'string' && Date.parse(p.expires_at) <= now) return null;
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  const l = p.link as { url?: unknown; title?: unknown } | null | undefined;
  const linkUrl = l && typeof l === 'object' ? webAddress(l.url, baseUrl) : null;
  const link = linkUrl ? { url: linkUrl, title: text(l!.title, 80) } : null;
  let problemId: number | null = null;
  let url: string | null = null;
  if (p.kind === 'problem') {
    if (!Number.isSafeInteger(p.problem_id) || (p.problem_id as number) <= 0) return null;
    problemId = p.problem_id as number;
  } else {
    // A message with nothing to open: it comes as a link to the home page, for the versions before 2.1.0.
    if (p.note === true) return { id: p.id, kind: 'note', problemId: null, title: text(p.title, 300), message: text(p.message, 300), url: null, starter: null, link };
    url = webAddress(p.url, baseUrl);
    if (!url) return null;
  }
  const starter = p.kind === 'problem' && (p.starter === 'blank' || p.starter === 'skeleton') ? p.starter : null;
  return { id: p.id, kind: p.kind, problemId, title: text(p.title, 120), message: text(p.message, 300), url, starter, link };
}

/**
 * Every unread push in the answer, newest first: `pushes`, or only the newest (`push`) from a server without it.
 * One that can't be used is left out; the others stay.
 */
export function parseTutorPushes(raw: { push?: unknown; pushes?: unknown }, baseUrl: string, now = Date.now()): TutorPush[] {
  const byId = new Map<string, TutorPush>();
  for (const x of Array.isArray(raw.pushes) ? raw.pushes : [raw.push]) {
    const p = parseTutorPush(x, baseUrl, now);
    if (p && !byId.has(p.id)) byId.set(p.id, p);
  }
  return [...byId.values()].slice(0, TIMING.tutorLiveMax);
}

export interface SubmissionBrief {
  id: number;
  number: number | null;
  language: string | null;
  submittedAt: string | null;
  points: number | null;
  status: SubmissionApiStatus;
  comment: string | null;
}

/** `GET /api/v1/problems/{id}/testcases` entry. */
export interface TestcaseInfo {
  id: number;
  num: number;
  group: number | null;
  groupName: string | null;
  weight: number | null;
  /** `preview` for students (large files are truncated), `full` for staff. */
  access: string;
  inputBytes: number | null;
  solBytes: number | null;
}

export interface GraderUser {
  id: number;
  login: string;
  fullName: string;
}

export interface StoredToken {
  token: string;
  /** ISO time. */
  expiresAt: string;
}
