// @vitest-environment node
/**
 * Smoke test of the bundled sidebar script in jsdom: renders sample states,
 * never uses innerHTML for grader text, and sends typed messages.
 */
import { execFileSync } from 'node:child_process';
import { PLAIN_LOOK } from '../src/shared/look';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FromWebview, ScoreView, ViewState } from '../src/shared/messages';

const bundle = resolve(__dirname, '../media/dist/webview.js');

beforeAll(() => {
  execFileSync(process.execPath, ['esbuild.mjs'], { cwd: resolve(__dirname, '..'), stdio: 'ignore' });
}, 60_000);

function boot(lang: 'en' | 'th' = 'en') {
  const dom = new JSDOM(`<!DOCTYPE html><html lang="${lang}"><body><div id="app"></div></body></html>`, { runScripts: 'outside-only' });
  const sent: FromWebview[] = [];
  let saved: unknown;
  Object.assign(dom.window, {
    acquireVsCodeApi: () => ({ postMessage: (m: FromWebview) => sent.push(m), getState: () => saved, setState: (s: unknown) => (saved = s) }),
  });
  dom.window.eval(readFileSync(bundle, 'utf8'));
  const post = (state: ViewState) =>
    dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { type: 'state', state } }));
  return { dom, doc: dom.window.document, sent, post, saved: () => saved };
}

const score = (counted: number | null, extra: Partial<ScoreView> = {}): ScoreView => ({
  counted, best: counted, latest: counted, attempts: counted === null ? 0 : 1, penaltyLabel: null, rawSum: false, outOf: 100, source: 'problem-list', latestBelowCounted: false, ...extra,
});

const base: ViewState = {
  baseUrl: 'https://cedt-grader.nattee.net',
  layout: { sections: ['account', 'current', 'result', 'history', 'problems'], compact: false, look: PLAIN_LOOK },
  account: { status: 'logged-out', username: '', fullName: null, hasSavedPassword: false, rememberPassword: true, error: null, server: { draft: null, status: 'idle', message: null } },
  file: null,
  problem: null,
  matching: { suggestions: [], ambiguous: null, note: null },
  linkedFiles: [],
  linkedNotice: null,
  crash: null,
  notLinked: false,
  prompt: null,
  testcases: { busy: false },
  folder: null,
  folderMode: null,
  attachment: { busy: null },
  runTests: null,
  languages: { loading: false, items: [], selectedId: null, mismatch: null },
  connection: null,
  submit: { enabled: false, busy: false, reason: 'Open a source file to submit it.', label: 'Submit to Grader' },
  result: null,
  gradingElsewhere: null,
  history: { loading: false, stale: false, error: null, items: [], expanded: null },
  problems: { loading: false, loaded: false, stale: false, items: [], error: null, penaltyNote: null, filter: { status: 'all', topic: null }, topics: [], tags: [] },
};

const loggedIn: ViewState = {
  ...base,
  account: { status: 'logged-in', username: 'student', fullName: null, hasSavedPassword: true, rememberPassword: true, error: null, server: { draft: null, status: 'idle', message: null } },
  file: { path: 'grader/00 11 intro.cpp', name: '00 11 intro.cpp', languageGuess: 'C++', supported: true, renameTo: null },
  problem: { id: 1360, name: '00_Intro_11', fullName: '<img src=x onerror=alert(1)>', score: score(70, { latest: 40, attempts: 3, latestBelowCounted: true, penaltyLabel: '-10 AI assist' }), source: 'saved', sourceLabel: 'saved', unavailable: false, hasFile: true, hasTestcase: true, hasAttachment: false, status: 'solved', tags: ['ComProg'], lastSubmissionTime: null, lastOpened: null },
  languages: { loading: false, items: [{ id: 1, name: 'C' }, { id: 2, name: 'C++' }], selectedId: 2, mismatch: null },
  submit: { enabled: true, busy: false, reason: null, label: 'Submit to Grader' },
  result: {
    phase: 'done', problemId: 1360, problemName: '00_Intro_11', submissionId: 2460977, submissionUrl: 'https://x/submissions/2460977', number: 3,
    points: 70, comment: 'PP-T',
    verdicts: [
      { index: 1, ok: true, kind: 'correct', label: 'Test 1 of 4: Correct' },
      { index: 2, ok: true, kind: 'correct', label: 'Test 2 of 4: Correct' },
      { index: 3, ok: false, kind: 'wrong', label: 'Test 3 of 4: Wrong Answer' },
      { index: 4, ok: false, kind: 'brand_new', label: 'Test 4 of 4: <b>Mystery</b>', group: 1 },
    ],
    compileError: false, compilerMessage: null, improvement: 'Counted score improved: 40 → 70.', message: null,
  },
  history: {
    loading: false, stale: false, error: null, expanded: null,
    items: [
      { submissionId: 2460977, number: 3, points: 70, status: 'done', comment: 'PP-T', submittedAt: '2026-11-02T12:43:48+07:00', language: 'C++', compileError: false, counted: true,
        verdicts: [{ index: 1, ok: true, kind: 'correct', label: 'Test 1 of 2: Correct' }, { index: 2, ok: false, kind: 'wrong', label: 'Test 2 of 2: Wrong Answer' }] },
      { submissionId: 2460900, number: 2, points: 0, status: 'compilation_error', comment: 'Compilation error', submittedAt: '2026-11-02T12:30:00+07:00', language: 'C++', compileError: true, counted: false, verdicts: [] },
    ],
  },
  problems: { loading: false, loaded: true, items: [{ id: 1360, name: '00_Intro_11', fullName: 'Hello', score: score(100), hasFile: true, hasTestcase: true, hasAttachment: false, status: 'solved', tags: ['ComProg'], lastSubmissionTime: '2026-11-01T10:00:00Z', lastOpened: 5 }, { id: 1271, name: '01_Expr_11', fullName: 'An Expression', score: score(null), hasFile: false, hasTestcase: false, hasAttachment: false, status: 'untried', tags: [], lastSubmissionTime: null, lastOpened: null }], error: null, penaltyNote: null, stale: false, filter: { status: 'all', topic: null }, topics: [], tags: [] },
};

/** Open the "…" menu with this aria-label and click the item with this text. */
/** Right-click `target` and return the context-menu item labels (full labels, from aria-label). */
function rightClick(doc: Document, target: Element): string[] {
  const W = doc.defaultView as unknown as typeof globalThis;
  target.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 40 }));
  return [...doc.querySelectorAll('.context-menu .menu-item')].map((b) => b.getAttribute('aria-label') ?? '');
}
function menuPick(doc: Document, target: Element, item: string): void {
  rightClick(doc, target);
  [...doc.querySelectorAll<HTMLButtonElement>('.context-menu .menu-item')].find((b) => b.getAttribute('aria-label') === item)!.click();
}
/** `loggedIn` with an attachment on the current problem and on row 1. */
const withAttachment = (extra: Partial<ViewState> = {}): ViewState => ({
  ...loggedIn,
  problem: { ...loggedIn.problem!, hasAttachment: true },
  problems: { ...loggedIn.problems, items: loggedIn.problems.items.map((p, i) => (i === 1 ? { ...p, hasAttachment: true } : p)) },
  folderMode: { on: false, disabledReason: null },
  ...extra,
});
const row = (doc: Document, i: number) => doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')[i];
const header = (doc: Document) => doc.querySelector('#sec-current .problem-field')!;
/** Opens the Result's Details (the tiles and the legend live there in layout A). */
const resultDetails = (doc: Document) => {
  const d = doc.querySelector<HTMLButtonElement>('#sec-result .disclosure');
  if (d?.getAttribute('aria-expanded') === 'false') d.click();
};
/** An item of the open menu, by its full label. */
const item = (doc: Document, label: string) => [...doc.querySelectorAll<HTMLButtonElement>('.context-menu .menu-item')].find((b) => b.getAttribute('aria-label') === label);

describe.runIf(existsSync(resolve(__dirname, '../esbuild.mjs')))('sidebar webview', () => {
  it('starts with "ready" and shows the login form when logged out', () => {
    const { doc, sent, post } = boot();
    expect(sent[0]).toEqual({ type: 'ready' });
    post(base);
    expect(doc.querySelector('#login-user')).not.toBeNull();
    expect(doc.querySelector<HTMLInputElement>('#login-pass')!.type).toBe('password');
  });

  it('sends the password once and clears the field', () => {
    const { dom, doc, sent, post, saved } = boot();
    post(base);
    doc.querySelector<HTMLInputElement>('#login-user')!.value = 'student';
    doc.querySelector<HTMLInputElement>('#login-pass')!.value = 's3cret';
    doc.querySelector('form')!.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
    expect(sent.at(-1)).toEqual({ type: 'login', username: 'student', password: 's3cret', remember: true });
    expect(doc.querySelector<HTMLInputElement>('#login-pass')!.value).toBe('');
    expect(JSON.stringify(saved() ?? {})).not.toContain('s3cret');
  });

  it('login form: password manager friendly, remember checkbox, Keychain tip', () => {
    const { dom, doc, sent, post } = boot();
    post({ ...base, account: { ...base.account, rememberPassword: false } });
    const pass = doc.querySelector<HTMLInputElement>('#login-pass')!;
    expect(pass.getAttribute('autocomplete')).toBe('current-password');
    expect(doc.querySelector<HTMLInputElement>('#login-user')!.getAttribute('autocomplete')).toBe('username');
    const remember = doc.querySelector<HTMLInputElement>('#login-remember')!;
    expect(remember.checked).toBe(false); // follows the saved preference
    expect(doc.body.textContent).not.toContain('Tip: copy it from the Passwords app');
    doc.querySelector<HTMLInputElement>('#login-user')!.value = 'student';
    pass.value = 'pw';
    doc.querySelector('form')!.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
    expect(sent.at(-1)).toEqual({ type: 'login', username: 'student', password: 'pw', remember: false });
  });

  it('renders problem, languages, verdict tiles and history; grader text is escaped', () => {
    const { doc, post } = boot();
    post(loggedIn);
    expect(doc.querySelector('img')).toBeNull(); // not interpreted as HTML
    expect(doc.body.textContent).toContain('<img src=x onerror=alert(1)>');
    // A language is chosen: no dropdown (Change language… is in the ⋯ menu); none chosen yet: the dropdown asks.
    expect(doc.querySelector('#lang')).toBeNull();
    post({ ...loggedIn, languages: { ...loggedIn.languages, selectedId: null } });
    expect([...doc.querySelectorAll('#lang option')].map((o) => o.textContent)).toEqual(['Choose language…', 'C', 'C++']);
    post(loggedIn);
    resultDetails(doc);
    const tiles = [...doc.querySelectorAll('#sec-result .strip .tile')];
    expect(tiles.map((t) => t.getAttribute('data-tip'))).toEqual([
      'Test 1 of 4: Correct', 'Test 2 of 4: Correct', 'Test 3 of 4: Wrong Answer', 'Test 4 of 4: <b>Mystery</b>',
    ]);
    expect(tiles[3].className).toContain('v-unknown');
    expect(doc.querySelector('.tile-group')).not.toBeNull();
    expect(doc.querySelector('#sec-result .score')!.textContent).toBe('70 / 100');
    expect(doc.querySelector('#sec-current .score')!.textContent).toBe('70 / 100');
    expect(doc.querySelector('#sec-current')!.textContent).toContain('Latest: 40. Your best, 70, still counts.');
    expect(doc.querySelector('#sec-current .penalty')!.textContent).toBe('-10 AI assist');
    expect(doc.querySelector('#sec-result')!.textContent).toContain('Counted score improved: 40 → 70.');
    expect(doc.querySelectorAll('.history-row')).toHaveLength(2);
    expect(doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')).toHaveLength(2);
  });

  it('submit / map / language actions post typed messages', () => {
    const { dom, doc, sent, post } = boot();
    post(loggedIn);
    doc.querySelector<HTMLButtonElement>('#submit-btn')!.click();
    expect(sent.at(-1)).toEqual({ type: 'submit' });
    // Row click opens the linked file (or offers choices); it never links by itself.
    doc.querySelectorAll<HTMLButtonElement>('#sec-problems .problem-main')[1].click();
    expect(sent.at(-1)).toEqual({ type: 'problemRowClick', problemId: 1271 });
    // Linking is an explicit action in the row's right-click menu.
    menuPick(doc, row(doc, 1), 'Use for 00 11 intro.cpp');
    expect(sent.at(-1)).toEqual({ type: 'mapProblem', problemId: 1271 });
    menuPick(doc, header(doc), 'Change language…');
    const sel = doc.querySelector<HTMLSelectElement>('#lang')!;
    sel.value = '1';
    sel.dispatchEvent(new dom.window.Event('change'));
    expect(sent.at(-1)).toEqual({ type: 'selectLanguage', languageId: 1 });
  });

  it('problem picker: typing keeps the search box open and focused (regression)', () => {
    const { dom, doc, post } = boot();
    post(loggedIn);
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    const search = doc.querySelector<HTMLInputElement>('.picker-search')!;
    expect(doc.activeElement).toBe(search);
    for (const ch of ['0', '1']) {
      search.value += ch;
      search.dispatchEvent(new dom.window.Event('input'));
      const again = doc.querySelector<HTMLInputElement>('.picker-search');
      expect(again).toBe(search); // still the same, attached element
      expect(doc.body.contains(search)).toBe(true);
    }
    expect(doc.querySelectorAll('.picker-list .problem-row')).toHaveLength(1); // '01' → 01_Expr_11
    post({ ...loggedIn }); // a state push while typing must not close or blur it
    expect(doc.body.contains(search)).toBe(true);
    expect(doc.activeElement).toBe(search);
  });

  it('result section only shows the active file result', () => {
    const { doc, post } = boot();
    post(loggedIn);
    expect(doc.querySelector('#sec-result .score')).not.toBeNull();
    post({ ...loggedIn, file: { path: 'b.cpp', name: 'b.cpp', languageGuess: 'C++', supported: true, renameTo: null }, result: null, gradingElsewhere: '00_Intro_11' });
    expect(doc.querySelector('#sec-result .score')).toBeNull();
    expect(doc.querySelector('#sec-result')!.classList.contains('empty')).toBe(true); // nothing to show: no Result at all
    expect(doc.querySelector('#sec-current')!.textContent).toContain('Grading 00_Intro_11 for another file');
  });

  it('history: counted marker, mini strip, expand sends toggle, details and actions', () => {
    const { doc, sent, post } = boot();
    post(loggedIn);
    const rows = doc.querySelectorAll<HTMLButtonElement>('#sec-history .history-row');
    expect(rows[0].querySelector('.badge.counted')).not.toBeNull();
    expect(rows[1].querySelector('.badge.counted')).toBeNull();
    // The star has the colour of the problem's counted score (70 → partial), not always green.
    expect(rows[0].querySelector('.badge.counted')!.classList.contains('score-partial')).toBe(true);
    expect(doc.querySelectorAll('#sec-history .history-item')[0].querySelectorAll('.mini-strip .mini')).toHaveLength(2);
    expect(rows[1].textContent).toContain('CE');
    expect(rows[0].getAttribute('data-tip')).toContain('Submission #2460977');
    rows[0].click();
    expect(sent.at(-1)).toEqual({ type: 'toggleSubmission', submissionId: 2460977 });

    post({
      ...loggedIn,
      history: {
        ...loggedIn.history,
        expanded: {
          submissionId: 2460977, loading: false, error: null,
          detail: {
            submissionId: 2460977, url: 'https://x/submissions/2460977', status: 'done', compilerMessage: null, maxRuntimeMs: 2461, peakMemoryKb: 134016,
            hasSource: true, sourceFilename: 'sol.cpp',
            evaluations: [{ index: 1, kind: 'correct', label: 'Test 1: Correct', score: 1, timeMs: 2395, memoryKb: 127952 }],
          },
        },
      },
    });
    const detail = doc.querySelector('#sec-history .detail')!;
    expect(detail.textContent).toContain('2.461 s');
    expect(detail.textContent).toContain('130.88 MB');
    expect(detail.querySelectorAll('.evals tbody tr')).toHaveLength(1);
    expect(detail.querySelector('.evals td.verdict')!.textContent).toBe(' Correct'); // the cell that may wrap
    const [openBtn, compareBtn] = [...detail.querySelectorAll<HTMLButtonElement>('button.btn')];
    openBtn.click();
    expect(sent.at(-1)).toEqual({ type: 'openSubmissionSource', submissionId: 2460977 });
    compareBtn.click();
    expect(sent.at(-1)).toEqual({ type: 'compareSubmission', submissionId: 2460977 });
    doc.querySelector<HTMLButtonElement>('#sec-history summary [aria-label="Refresh history"]')!.click();
    expect(sent.at(-1)).toEqual({ type: 'refreshHistory' });
  });

  it('history: "may be out of date" note when stale', () => {
    const { doc, post } = boot();
    post({ ...loggedIn, history: { ...loggedIn.history, stale: true } });
    expect(doc.querySelector('#sec-history')!.textContent).toContain('May be out of date');
  });

  it('wrong language: one notice with Change, Submit disabled with a tooltip, no duplicate message', () => {
    const { doc, post } = boot();
    post({
      ...loggedIn,
      languages: { ...loggedIn.languages, items: [{ id: 8, name: 'Digital' }], selectedId: null, mismatch: { wanted: 'C++', allowed: ['Digital'] } },
      submit: { enabled: false, busy: false, reason: "This problem doesn't accept C++.", label: 'Submit to Grader' },
    });
    const text = doc.querySelector('#sec-current')!.textContent!;
    expect(text.match(/doesn't accept C\+\+/g)).toHaveLength(1);
    const submit = doc.querySelector<HTMLButtonElement>('#submit-btn')!;
    expect(submit.disabled).toBe(true);
    expect(submit.getAttribute('data-tip')).toBe("This problem doesn't accept C++.");
    expect(doc.querySelector('#sec-current .error')).toBeNull();
    const change = [...doc.querySelectorAll<HTMLButtonElement>('#sec-current .notice button')].find((b) => b.textContent === 'Change')!;
    change.click();
    expect(doc.querySelector('.picker-search')).not.toBeNull();
    expect(doc.activeElement).toBe(doc.querySelector('.picker-search'));
  });

  it('connection banner with Retry; hidden when the problem is gone', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, connection: { kind: 'offline', title: 'No internet connection', message: 'Check your internet connection, then press Retry.', action: 'retry' } });
    const banner = doc.querySelector<HTMLElement>('.banner')!;
    expect(banner.hidden).toBe(false);
    expect(banner.textContent).toContain('No internet connection');
    expect(banner.textContent).toContain('may be out of date');
    banner.querySelector<HTMLButtonElement>('button')!.click();
    expect(sent.at(-1)).toEqual({ type: 'retry' });
    expect(doc.querySelector('#sec-problems .problem-row:not([hidden])')).not.toBeNull(); // cached data still shown
    post(loggedIn);
    expect(doc.querySelector<HTMLElement>('.banner')!.hidden).toBe(true);
  });

  it('session banner offers Log in', () => {
    const { doc, post } = boot();
    post({ ...base, connection: { kind: 'session', title: 'Session expired', message: 'Log in again.', action: 'login' } });
    expect(doc.querySelector('.banner button')!.textContent).toContain('Log in');
  });

  it('Phase 3: source badge, Change, copy, test-case button, row actions', () => {
    const { doc, sent, post } = boot();
    post(loggedIn);
    const cur = doc.querySelector('#sec-current')!;
    // Layout A: "<file> is for" over the picker; how it was linked is in the picker's tooltip.
    expect(cur.querySelector('.is-for')!.textContent).toBe('00 11 intro.cpp is for');
    expect(cur.querySelector<HTMLElement>('.combo')!.dataset.tip).toContain('Chosen by you');
    expect(cur.querySelector('.source-line')).toBeNull();
    // No icons on the card: the actions are in the ⋯ menu and on right-click; Read problem is a button.
    expect(header(doc).querySelectorAll('.icon-btn').length).toBe(0);
    expect([...cur.querySelectorAll('button')].some((b) => b.textContent === 'Change')).toBe(false); // removed: same as the dropdown
    expect(cur.querySelector('[aria-label^="More actions"]')).toBeNull(); // no "…" menu
    menuPick(doc, header(doc), 'Copy problem name');
    expect(sent.at(-1)).toEqual({ type: 'copyName', problemId: 1360 });
    // Right-click on the header: the problem's actions, then linking.
    expect(rightClick(doc, header(doc))).toEqual(['Read problem', 'Copy problem name', 'Open on the grader website', 'Change problem…', 'Change language…', 'Find the problem for me', 'Forget the problem']);
    doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
    expect(doc.querySelector('.context-menu')).toBeNull();
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    expect(doc.activeElement).toBe(doc.querySelector('.picker-search'));
    // Row icons as before the "…" menu (same icons, order, tooltips).
    const icons = (r: Element) => [...r.querySelectorAll('.row-actions button')].map((b) => b.getAttribute('aria-label'));
    expect(icons(row(doc, 0))).toEqual(['Copy problem name', 'Open its file', 'New file for this problem', 'Read problem']); // has a mapped file
    expect(icons(row(doc, 1))).toEqual(['Copy problem name', 'Find a matching file', 'New file for this problem', 'Read problem']);
    row(doc, 1).querySelector<HTMLButtonElement>('[aria-label="New file for this problem"]')!.click();
    expect(sent.at(-1)).toEqual({ type: 'newFile', problemId: 1271 });
    // Right-click: the same actions plus linking the open file and the website.
    expect(rightClick(doc, row(doc, 1))).toEqual([
      'Use for 00 11 intro.cpp', 'Copy problem name', 'Find a matching file', 'New file for this problem', 'Read problem', 'Open on the grader website',
    ]);
    menuPick(doc, row(doc, 1), 'Open on the grader website');
    expect(sent.at(-1)).toEqual({ type: 'openProblemInBrowser', problemId: 1271 });
    expect(doc.querySelector('.context-menu')).toBeNull(); // closes after choosing
    // Row tooltip: just the names.
    const main = doc.querySelectorAll<HTMLElement>('#sec-problems .problem-main')[1];
    expect(main.dataset.tipTitle).toBe('01_Expr_11 #1271');
    expect(main.dataset.tip).toBe('An Expression');
  });

  it('suggested match: labelled as a guess, works like a link (score, history, test cases, statement), picker lists suggestions first', () => {
    const { doc, sent, post } = boot();
    const sug = { id: 1271, name: '01_Expr_11', fullName: 'An Expression', score: score(null), hasFile: false, hasTestcase: true, hasAttachment: false, status: 'untried' as const, tags: [], lastSubmissionTime: null, lastOpened: null };
    post({ ...loggedIn, problem: { ...sug, source: 'suggested', sourceLabel: 'Suggested — click to confirm', unavailable: false }, matching: { suggestions: [sug], ambiguous: null, note: null } });
    // A guess: "<file> looks like", a dashed picker, and Yes, that one / Choose another.
    expect(doc.querySelector('#sec-current .is-for')!.textContent).toContain('looks like');
    expect(doc.querySelector('#sec-current .combo.guess')).not.toBeNull();
    const confirm = [...doc.querySelectorAll<HTMLButtonElement>('#sec-current button')].find((b) => b.textContent === 'Yes, that one')!;
    expect([...doc.querySelectorAll<HTMLButtonElement>('#sec-current .guess-actions button')].map((b) => b.textContent)).toEqual(['Yes, that one', 'Choose another']);
    confirm.click();
    expect(sent.at(-1)).toEqual({ type: 'confirmProblem', problemId: 1271 });
    // Read-only features as for a link; write actions ask in the extension (one question, then confirmed).
    expect(doc.querySelector('#sec-current .score-card, #sec-current .score')).not.toBeNull();
    expect([...doc.querySelectorAll('#sec-current .loop .btn')].some((b) => b.textContent!.includes('Read problem'))).toBe(true);
    post({ ...loggedIn, problem: { ...sug, source: 'suggested', sourceLabel: 'Suggested — click to confirm', unavailable: false }, matching: { suggestions: [sug], ambiguous: null, note: null } });
    expect(doc.querySelectorAll('#sec-history .history-row').length).toBeGreaterThan(0); // history shown for the suggestion
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    expect(doc.querySelector('.picker-group')!.textContent).toBe('Suggested for this file');
  });

  it('Phase 3: ambiguous match shows the note and the candidates', () => {
    const { doc, post } = boot();
    const a = { id: 1, name: 'dup', fullName: 'Dup A', score: score(null), hasFile: false, hasTestcase: false, hasAttachment: false, status: 'untried' as const, tags: [], lastSubmissionTime: null, lastOpened: null };
    const b = { ...a, id: 2, fullName: 'Dup B' };
    post({ ...loggedIn, problem: null, matching: { suggestions: [], ambiguous: [a, b], note: 'Several problems match this file name. Choose one.' } });
    expect(doc.querySelector('#sec-current')!.textContent).toContain('Several problems match this file name');
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    expect(doc.querySelector('.picker-group')!.textContent).toBe('Matches for this file');
  });

  it('Test my code row: summary pill, Getting test cases, Stop while running, Open tests, for a file with or without a problem; Load is only in the Test view', () => {
    const { doc, sent, post } = boot();
    const cur = doc.querySelector('#sec-current')!;
    const find = (t: string) => [...cur.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(t));
    const pill = () => cur.querySelector('.run-pill')!;
    post({ ...loggedIn, runTests: { summary: { kind: 'no-cases' }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(find('Load test cases')).toBeUndefined();
    expect(find('Load samples')).toBeUndefined();
    // No cases yet: still enabled, since it gets them first.
    expect(find('Test my code')!.disabled).toBe(false);
    expect(find('Test my code')!.dataset.tip).toContain("gets the grader's test cases");
    find('Test my code')!.click();
    expect(sent.at(-1)).toEqual({ type: 'testMyCode' });
    post({ ...loggedIn, runTests: { summary: { kind: 'no-cases' }, running: false, preparing: true, testsOpen: false, marks: [] } });
    expect(find('Test my code')).toBeUndefined();
    expect(find('Getting test cases')!.disabled).toBe(true);
    // Layout A: no cases yet, no summary line; Read problem and Test my code side by side, Submit right under them.
    post({ ...loggedIn, runTests: { summary: { kind: 'no-cases' }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(cur.querySelector('.run-pill')).toBeNull();
    expect([...cur.querySelectorAll('.loop > .btn')].map((b) => b.textContent!.trim())).toEqual(['Read problem', 'Test my code']);
    expect(cur.querySelector('.loop')!.nextElementSibling).toBe(doc.querySelector('#submit-btn'));
    find('Read problem')!.click();
    expect(sent.at(-1)).toEqual({ type: 'openStatement', problemId: 1360 });
    // The summary line opens and closes the Test view.
    post({ ...loggedIn, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } });
    const line = () => cur.querySelector<HTMLButtonElement>('.tested-line')!;
    expect(line().dataset.tip).toBe('Open the test cases beside the code');
    expect(line().getAttribute('aria-expanded')).toBe('false');
    line().click();
    expect(sent.at(-1)).toEqual({ type: 'openTests' });
    post({ ...loggedIn, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: true, marks: [] } });
    expect(line().dataset.tip).toBe('Close tests');
    expect(line().getAttribute('aria-expanded')).toBe('true');

    post({ ...loggedIn, runTests: { summary: { kind: 'running', done: 3, total: 6 }, running: true, preparing: false, testsOpen: false, marks: [] } });
    expect(find('Test my code')).toBeUndefined();
    expect(pill().textContent).toBe('Running 3/6…');
    expect(pill().classList.contains('busy')).toBe(true);
    find('Stop')!.click();
    expect(sent.at(-1)).toEqual({ type: 'stopTests' });

    post({ ...loggedIn, runTests: { summary: { kind: 'done', passed: 3, total: 6 }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(pill().textContent).toBe('3 / 6 passed');
    expect(pill().classList.contains('bad')).toBe(true);
    find('Test my code')!.click();
    expect(sent.at(-1)).toEqual({ type: 'testMyCode' });
    post({ ...loggedIn, runTests: { summary: { kind: 'done', passed: 6, total: 6 }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(pill().classList.contains('good')).toBe(true);
    post({ ...loggedIn, runTests: { summary: { kind: 'compile-error' }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(pill().textContent).toBe('Compile error');

    // The code changed after the run: grey, a clock, and the tooltip says why.
    post({ ...loggedIn, runTests: { summary: { kind: 'done', passed: 3, total: 6, edited: true }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(pill().textContent).toBe(' 3 / 6 passed');
    expect([...pill().classList]).toEqual(['pill', 'run-pill', 'quiet', 'edited']);
    expect(pill().querySelector('.codicon-history')).not.toBeNull();
    expect(pill().getAttribute('data-tip')).toBe('You changed the code after this run.');
    expect(pill().getAttribute('aria-label')).toBe('3 / 6 passed. You changed the code after this run.');

    // Not linked to a problem: Test my code alone (no Read problem), across the width.
    post({ ...loggedIn, problem: null, notLinked: true, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } });
    expect(find('Test my code')!.disabled).toBe(false);
    expect(find('Read problem')).toBeUndefined();
    expect(cur.querySelector('.loop')!.classList.contains('single')).toBe(true);
    expect(pill().textContent).toBe('Not run');
    // No file: none.
    post({ ...loggedIn, file: null, problem: null, runTests: null });
    expect(find('Test my code')).toBeUndefined();
  });

  it('accessibility: every icon-only button has a tooltip and the same aria-label; disabled buttons say why', () => {
    const states: ViewState[] = [
      base,
      { ...base, account: { ...base.account, hasSavedPassword: true, username: 'student' } },
      loggedIn,
      { ...loggedIn, connection: { kind: 'offline', title: 'No internet connection', message: 'x', action: 'retry' } },
      { ...loggedIn, languages: { ...loggedIn.languages, items: [{ id: 8, name: 'Digital' }], mismatch: { wanted: 'C++', allowed: ['Digital'] } }, submit: { ...loggedIn.submit, enabled: false, reason: "This problem doesn't accept C++." } },
      { ...loggedIn, problem: { ...loggedIn.problem!, source: 'suggested', sourceLabel: 'Suggested — click to confirm', unavailable: false } },
      { ...loggedIn, result: { ...loggedIn.result!, phase: 'error', message: 'x' }, submit: { ...loggedIn.submit, enabled: false, reason: 'Log in first.' } },
      { ...loggedIn, result: { ...loggedIn.result!, compileError: true, verdicts: [], compilerMessage: 'err' } },
      { ...loggedIn, testcases: { busy: true } },
      // Attachment + folder mode: download icon (also busy), folder toggle (also disabled), submit-file select.
      withAttachment({ folderMode: { on: false, disabledReason: 'This file is at the top of the workspace folder.' }, attachment: { busy: 1360 } }),
      withAttachment({ folder: { path: 'pkg/', matched: false, submitFile: 'student.h', submitWhy: 'the included file named student.*', submitChosen: false, submitAuto: null, runFile: 'main.cpp', runWhy: 'the only file with main()', runChosen: false, runAuto: null, candidates: ['main.cpp', 'student.h', 'vector.h'], runCandidates: ['main.cpp'] }, folderMode: { on: true, disabledReason: null }, runTests: { summary: { kind: 'no-cases' }, running: false, preparing: false, testsOpen: false, marks: [] } }),
      withAttachment({ folder: { ...({ path: 'pkg/', matched: false, submitFile: 'student.h', submitWhy: 'the included file named student.*', submitChosen: false, submitAuto: null, runFile: 'main.cpp', runWhy: 'the only file with main()', runChosen: false, runAuto: null, candidates: ['main.cpp', 'student.h', 'vector.h'], runCandidates: ['main.cpp'] }), submitFile: null, submitWhy: null, runFile: null, runWhy: null }, folderMode: { on: true, disabledReason: null }, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } }),
      {
        ...loggedIn,
        history: {
          ...loggedIn.history,
          expanded: { submissionId: 2460977, loading: false, error: null, detail: { submissionId: 2460977, url: 'u', status: 'done', compilerMessage: 'm', maxRuntimeMs: 1, peakMemoryKb: 1, hasSource: false, sourceFilename: null, evaluations: [] } },
        },
      },
    ];
    const problems: string[] = [];
    for (const st of states.flatMap((s) => [['en', s], ['th', s]] as const)) {
      const { doc, post } = boot(st[0]);
      post(st[1]);
      doc.querySelector<HTMLButtonElement>('#sec-current .combo')?.click(); // picker open too
      for (const b of doc.querySelectorAll<HTMLButtonElement>('button')) {
        const iconOnly = !(b.textContent ?? '').trim();
        const title = b.getAttribute('data-tip') ?? '';
        if (b.hasAttribute('title')) problems.push(`native title (use data-tip): ${b.outerHTML.slice(0, 120)}`);
        const aria = b.getAttribute('aria-label') ?? '';
        if (iconOnly && (!title || title !== aria)) problems.push(`icon button without matching title/aria-label: ${b.outerHTML.slice(0, 120)}`);
        if (b.disabled && !title) problems.push(`disabled button without a reason: ${b.outerHTML.slice(0, 120)}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('Link the whole folder is offered before a problem is chosen', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, problem: null, notLinked: true, folderMode: { on: false, disabledReason: null } });
    menuPick(doc, header(doc), 'This whole folder is one problem');
    expect(sent).toContainEqual({ type: 'toggleFolderMode' });
    post({ ...loggedIn, problem: null, notLinked: true, folderMode: null }); // no source file open
    expect(rightClick(doc, header(doc))).not.toContain('This whole folder is one problem');
  });

  it('attachment: a download icon (header, row, right-click) only for problems that have one', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, folderMode: { on: false, disabledReason: null } });
    expect(rightClick(doc, header(doc))).not.toContain('Download attachment');
    expect(row(doc, 1).querySelector('[aria-label="Download attachment"]')).toBeNull();
    expect(rightClick(doc, row(doc, 1))).not.toContain('Download attachment');
    post(withAttachment());
    menuPick(doc, header(doc), 'Download attachment');
    expect(sent.at(-1)).toEqual({ type: 'downloadAttachment', problemId: 1360 });
    const icons = [...row(doc, 1).querySelectorAll('.row-actions button')].map((b) => b.getAttribute('aria-label'));
    // Download first: the icons are right-aligned, so the other four keep their columns on every row.
    expect(icons).toEqual(['Download attachment', 'Copy problem name', 'Find a matching file', 'New file for this problem', 'Read problem']);
    expect(row(doc, 0).querySelector('[aria-label="Download attachment"]')).toBeNull();
    menuPick(doc, row(doc, 1), 'Download attachment');
    expect(sent.at(-1)).toEqual({ type: 'downloadAttachment', problemId: 1271 });
    expect(rightClick(doc, header(doc))).toContain('Download attachment');
    // While it downloads: disabled, and the tooltip says why.
    post(withAttachment({ attachment: { busy: 1360 } }));
    rightClick(doc, header(doc));
    const busy = item(doc, 'Download attachment')!;
    expect(busy.disabled).toBe(true);
    expect(busy.dataset.tip).toBe('(Downloading…)');
  });

  it('folder mode: visible toggle + header menu, folder line, submit-file dropdown, ✕ unlinks the folder', () => {
    const { doc, sent, post } = boot();
    post(withAttachment());
    menuPick(doc, header(doc), 'This whole folder is one problem');
    expect(sent.at(-1)).toEqual({ type: 'toggleFolderMode' });
    // At the top of the workspace: disabled with the reason.
    post(withAttachment({ folderMode: { on: false, disabledReason: 'This file is at the top of the workspace folder.' } }));
    rightClick(doc, header(doc));
    const off = item(doc, 'This whole folder is one problem')!;
    expect(off.disabled).toBe(true);
    expect(off.dataset.tip).toContain('top of the workspace folder');
    doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
    // In folder mode.
    post(withAttachment({ folder: { path: 'pkg/', matched: false, submitFile: 'student.h', submitWhy: 'the included file named student.*', submitChosen: false, submitAuto: null, runFile: 'main.cpp', runWhy: 'the only file with main()', runChosen: false, runAuto: null, candidates: ['main.cpp', 'student.h', 'vector.h'], runCandidates: ['main.cpp'] }, folderMode: { on: true, disabledReason: null }, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } }));
    const cur = doc.querySelector('#sec-current')!;
    expect(cur.querySelector('.is-for')!.textContent).toBe('pkg/ is for');
    expect(cur.querySelector<HTMLElement>('.combo')!.dataset.tip).toContain('You chose this folder: pkg/');
    // One line says what is sent and run; Change shows the two dropdowns.
    expect(cur.querySelector('.folder-line')!.textContent).toBe('Sends student.h · runs it with main.cpp' + 'Change');
    [...cur.querySelectorAll<HTMLButtonElement>('.folder-line button')].find((b) => b.textContent === 'Change')!.click();
    expect(rightClick(doc, header(doc))).toEqual(expect.arrayContaining(['Only this file is for the problem', "Forget the folder's problem"]));
    doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
    // Submits / Runs: detected files first ("Automatic: …", why in the tooltip); picking one is remembered.
    const pick = cur.querySelector<HTMLSelectElement>('#submit-file')!;
    expect([...pick.options].map((o) => o.textContent)).toEqual(['Automatic: student.h', 'main.cpp', 'student.h', 'vector.h']);
    expect(pick.dataset.tip).toContain('the included file named student.*');
    expect(pick.dataset.tip).toContain('only this file is sent. Found automatically'); // one period, not two
    const runs = cur.querySelector<HTMLSelectElement>('#run-file')!;
    expect([...runs.options].map((o) => o.textContent)).toEqual(['Automatic: main.cpp', 'main.cpp']);
    expect(cur.textContent).toContain('The grader takes one file per submission: only this file is sent.');
    const W = doc.defaultView as unknown as typeof globalThis;
    pick.value = 'vector.h';
    pick.dispatchEvent(new W.Event('change'));
    expect(sent.at(-1)).toEqual({ type: 'setFolderRole', role: 'submit', file: 'vector.h' });
    pick.value = '';
    pick.dispatchEvent(new W.Event('change'));
    expect(sent.at(-1)).toEqual({ type: 'setFolderRole', role: 'submit', file: '' }); // back to automatic
    // A saved choice: the first option still names what Automatic would pick (it read "Asked on the first submit").
    const chosen = { path: 'pkg/', matched: false, submitFile: 'vector.h', submitWhy: 'your choice', submitChosen: true, submitAuto: 'student.h' as string | null, runFile: 'main.cpp', runWhy: 'your choice', runChosen: true, runAuto: 'main.cpp', candidates: ['main.cpp', 'student.h', 'vector.h'], runCandidates: ['main.cpp'] };
    post(withAttachment({ folder: chosen, folderMode: { on: true, disabledReason: null }, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } }));
    const picked = doc.querySelector<HTMLSelectElement>('#submit-file')!;
    expect([...picked.options].map((o) => o.textContent)).toEqual(['Automatic: student.h', 'main.cpp', 'student.h', 'vector.h']);
    expect(picked.selectedOptions[0].textContent).toBe('vector.h');
    expect(doc.querySelector<HTMLSelectElement>('#run-file')!.options[0].textContent).toBe('Automatic: main.cpp');
    // Nothing to detect: Automatic would ask on the first submit, and says so.
    post(withAttachment({ folder: { ...chosen, submitAuto: null }, folderMode: { on: true, disabledReason: null }, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } }));
    expect(doc.querySelector<HTMLSelectElement>('#submit-file')!.options[0].textContent).toBe('Asked on the first submit');
    // Test my code, with or without test cases.
    [...cur.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Test my code'))!.click();
    expect(sent.at(-1)).toEqual({ type: 'testMyCode' });
    post(withAttachment({ folder: { path: 'pkg/', matched: false, submitFile: 'student.h', submitWhy: 'the included file named student.*', submitChosen: false, submitAuto: null, runFile: 'main.cpp', runWhy: 'the only file with main()', runChosen: false, runAuto: null, candidates: ['main.cpp', 'student.h', 'vector.h'], runCandidates: ['main.cpp'] }, folderMode: { on: true, disabledReason: null }, runTests: { summary: { kind: 'no-cases' }, running: false, preparing: false, testsOpen: false, marks: [] } }));
    const run = [...cur.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Test my code'))!;
    expect(run.disabled).toBe(false);
    post({ ...withAttachment(), runTests: null });
    expect([...cur.querySelectorAll('button')].some((b) => b.textContent?.includes('Test my code'))).toBe(false); // no file: no button
    // Matched by the folder's name (no folder link): "Forget the folder's problem".
    post({ ...withAttachment(), problem: { ...withAttachment().problem!, source: 'folder', sourceLabel: 'Matched by folder name' } });
    expect(cur.querySelector<HTMLElement>('.combo')!.dataset.tip).toContain('Matched by folder name');
    expect(rightClick(doc, header(doc))).toContain("Forget the folder's problem"); doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
    // ...and its files are detected like a linked folder's (nothing saved until a choice): Submits / Runs shown,
    // the match line stays "Matched by folder name", the folder icon still offers to link it.
    post({
      ...withAttachment({ folder: { path: 'pkg/', matched: true, submitFile: 'student.h', submitWhy: 'the included file named student.*', submitChosen: false, submitAuto: null, runFile: 'main.cpp', runWhy: 'the only file with main()', runChosen: false, runAuto: null, candidates: ['main.cpp', 'student.h'], runCandidates: ['main.cpp'] }, folderMode: { on: false, disabledReason: null } }),
      problem: { ...withAttachment().problem!, source: 'folder', sourceLabel: 'Matched by folder name' },
    });
    expect(cur.querySelector<HTMLElement>('.combo')!.dataset.tip).toContain('Matched by folder name');
    expect([...cur.querySelector<HTMLSelectElement>('#submit-file')!.options].map((o) => o.textContent)).toEqual(['Automatic: student.h', 'main.cpp', 'student.h']);
    expect(rightClick(doc, header(doc))).toContain("Forget the folder's problem"); doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
    expect(rightClick(doc, header(doc))).toContain("This whole folder is one problem"); doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
  });

  it('how to use and troubleshooting links in the logged-out Account section and connection banner; Result revealed after grading', () => {
    const { doc, sent, post, dom } = boot();
    // Logged-out normal form: both How to use and Troubleshooting sit on the bottom .account-help row.
    post(base);
    const helpLinks = () => [...doc.querySelectorAll<HTMLButtonElement>('#sec-account .account-help button')].map((b) => b.textContent?.trim());
    expect(helpLinks()).toEqual(['How to use', 'Troubleshooting']);
    const howBtn = doc.querySelector<HTMLButtonElement>('#sec-account .account-help button')!;
    expect(howBtn.getAttribute('data-tip')).toBe('Open the guide (README) on GitHub');
    howBtn.click();
    expect(sent).toContainEqual({ type: 'openUserGuide' });
    // Saved-login state also shows the bottom help row.
    post({ ...base, account: { ...base.account, username: '6830000021', hasSavedPassword: true } });
    expect(helpLinks()).toEqual(['How to use', 'Troubleshooting']);
    // Login error state shows the error alert followed by the bottom help row.
    post({ ...base, account: { ...base.account, error: 'Wrong username or password.' } });
    expect(helpLinks()).toEqual(['How to use', 'Troubleshooting']);
    // Logged in: the bottom help row is not in Account; Troubleshooting is in the connection banner.
    post({ ...loggedIn, connection: { kind: 'offline', title: 'No internet connection', message: 'x', action: 'retry' } });
    expect(doc.querySelector('#sec-account .account-help')).toBeNull();
    const link = [...doc.querySelectorAll<HTMLButtonElement>('.banner button')].find((b) => b.textContent?.includes('Troubleshooting'))!;
    expect(link.getAttribute('data-tip')).toBe('Open the troubleshooting guide on GitHub');
    link.click();
    expect(sent).toContainEqual({ type: 'openTroubleshooting' });
    // Collapsed Result section: the host's "result" focus opens it.
    post(loggedIn);
    const result = doc.querySelector<HTMLDetailsElement>('#sec-result')!;
    result.open = false;
    result.dispatchEvent(new dom.window.Event('toggle'));
    dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { type: 'focus', target: 'result' } }));
    expect(result.open).toBe(true);
  });

  it('layout: the setting only hides sections (fixed order); Account and Current problem always shown; compact class', () => {
    const { doc, post } = boot();
    const order = () => [...doc.querySelectorAll<HTMLElement>('#app > details.section')].filter((d) => !d.hidden).map((d) => d.id);
    post(loggedIn);
    expect(order()).toEqual(['sec-account', 'sec-current', 'sec-result', 'sec-history', 'sec-problems']);
    // A reordered list from an older version: only hides History, the order stays.
    post({ ...loggedIn, layout: { sections: ['current', 'problems', 'result'], compact: false, look: PLAIN_LOOK } });
    expect(order()).toEqual(['sec-account', 'sec-current', 'sec-result', 'sec-problems']);
    expect(doc.querySelector<HTMLElement>('#sec-history')!.hidden).toBe(true);
    post({ ...base, layout: { sections: ['problems'], compact: false, look: PLAIN_LOOK } });
    expect(order()).toEqual(['sec-account', 'sec-current', 'sec-problems']);
    expect(doc.body.classList.contains('compact')).toBe(false);
    post({ ...loggedIn, layout: { sections: ['account', 'current', 'result', 'history', 'problems'], compact: true, look: PLAIN_LOOK } });
    expect(doc.body.classList.contains('compact')).toBe(true);
    expect(order()).toHaveLength(5);
    // Hidden Result: the "result" focus after grading does nothing.
    post({ ...loggedIn, layout: { sections: ['current'], compact: false, look: PLAIN_LOOK } });
    doc.defaultView!.dispatchEvent(new doc.defaultView!.MessageEvent('message', { data: { type: 'focus', target: 'result' } }));
    expect(doc.querySelector<HTMLElement>('#sec-result')!.hidden).toBe(true);
  });

  it('layout: only the first visible section has no line above it (the hidden banner comes first in the DOM)', () => {
    const { doc, post } = boot();
    const firsts = () => [...doc.querySelectorAll<HTMLElement>('#app > details.section.first-visible')].map((d) => d.id);
    post(loggedIn);
    expect(doc.querySelector('#app > .banner')!.nextElementSibling).not.toBeNull(); // banner (hidden) before the sections
    expect(firsts()).toEqual(['sec-account']);
    // The account line is always first, whatever the setting says.
    post({ ...loggedIn, layout: { sections: ['history', 'current'], compact: false, look: PLAIN_LOOK } });
    expect(firsts()).toEqual(['sec-account']);
    post({ ...base, layout: { sections: ['problems'], compact: false, look: PLAIN_LOOK } });
    expect(firsts()).toEqual(['sec-account']);
    const css = readFileSync(resolve(__dirname, '../webview/style.css'), 'utf8');
    expect(css).toMatch(/\.section\.first-visible\s*\{\s*border-top:\s*none/);
    expect(css).not.toMatch(/\.section:first-child/);
  });

  it('Thai: the panel is built in the language of <html lang> (texts from strings.th.ts)', () => {
    const out = boot('th');
    out.post(base);
    const doc = out.doc;
    expect([...doc.querySelectorAll('summary, .section-title, h2')].map((e) => e.textContent).join(' ')).toContain('บัญชี');
    expect(doc.querySelector<HTMLInputElement>('#login-user')!.placeholder).toBe('ชื่อผู้ใช้');
    expect(doc.body.textContent).toContain('เข้าสู่ระบบ');
    expect(doc.body.textContent).toContain('จำรหัสผ่านไว้ในเครื่องนี้');
    out.post(loggedIn);
    expect(doc.querySelector('#sec-current')!.textContent).toContain('คะแนนของคุณ');
    // Grader content stays as it is.
    expect(doc.querySelector('#sec-current')!.textContent).toContain('00_Intro_11');
    // The same bundle in English.
    const en = boot('en');
    en.post(base);
    expect(en.doc.body.textContent).toContain('Remember password on this computer');
  });

  it('header: no repeated name, subtitle from full name; how it was matched in the picker tooltip; score pill tooltip', () => {
    const { doc, post } = boot();
    post({ ...loggedIn, problem: { ...loggedIn.problem!, name: '104_68_1_exam2_P1', fullName: '104_68_1_exam2_P1: Scholarship', id: 1643 } });
    const combo = doc.querySelector('#sec-current .combo')!;
    expect(combo.textContent).toContain('104_68_1_exam2_P1 #1643');
    expect(combo.textContent).toContain('Scholarship');
    expect(combo.textContent!.match(/104_68_1_exam2_P1/g)).toHaveLength(1);
    expect(doc.querySelector<HTMLElement>('#sec-current .combo')!.dataset.tip).toContain('Chosen by you');
    const pill = doc.querySelector('#sec-problems .score-pill')!;
    expect(pill.getAttribute('data-tip')).toMatch(/^Your score: 100 \/ 100/);
    expect(doc.querySelectorAll('#sec-problems .score-pill')[1].getAttribute('data-tip')).toBe('Not tried yet');
  });

  it('never submitted: grey "–" pill and "–" counted score on the card', () => {
    const { doc, post } = boot();
    post({ ...loggedIn, problem: { ...loggedIn.problem!, score: score(null, { attempts: 0, latest: null, latestBelowCounted: false, penaltyLabel: null }), status: 'untried' } });
    const pill = doc.querySelectorAll('#sec-problems .score-pill')[1];
    expect(pill.textContent).toBe('–');
    expect(pill.classList.contains('score-none')).toBe(true);
    const big = doc.querySelector('#sec-current .score')!;
    expect(big.textContent).toBe('–');
    expect(big.classList.contains('score-none')).toBe(true);
    expect(big.getAttribute('data-tip')).toBe('Not tried yet');
  });

  it('verdict groups drawn as a box with the website tooltip; plain text for non-strips; legend', () => {
    const { doc, post } = boot();
    const verdicts = [
      { index: 1, ok: true, kind: 'correct', label: 'Test 1 of 3: Correct', group: 1 },
      { index: 2, ok: false, kind: 'wrong', label: 'Test 2 of 3: Wrong Answer', group: 1 },
      { index: 3, ok: true, kind: 'correct', label: 'Test 3 of 3: Correct' },
    ];
    post({ ...loggedIn, result: { ...loggedIn.result!, verdicts } });
    resultDetails(doc);
    const box = doc.querySelector('#sec-result .tile-group')!;
    expect(box.getAttribute('data-tip')).toBe('Group 1 of 1: 1/2 passed. Tests in a box are scored together — the box earns the lowest score inside it.');
    expect(box.querySelectorAll('.tile')).toHaveLength(2);
    expect(doc.querySelectorAll('#sec-result .strip > .tile')).toHaveLength(1);
    // legend popover
    doc.querySelector<HTMLButtonElement>('#sec-result [aria-label="Reading the results"]')!.click();
    expect(doc.querySelector('#sec-result .legend')!.textContent).toContain('Reading the results');
    expect(doc.querySelectorAll('#sec-result .legend .tile').length).toBeGreaterThanOrEqual(9);
    // plain text
    post({ ...loggedIn, result: { ...loggedIn.result!, verdicts: [], comment: 'No testcase' } });
    expect(doc.querySelector('#sec-result code.comment')!.textContent).toBe('[No testcase]');
    expect(doc.querySelector('#sec-result .tile')).toBeNull();
  });

  it('status + topic filters: segmented control, pills, counter, persisted through the host', () => {
    const { doc, sent, post } = boot();
    const st = { ...loggedIn, problems: { ...loggedIn.problems, topics: [{ name: 'ComProg', description: null }] } };
    post(st);
    const segs = [...doc.querySelectorAll<HTMLButtonElement>('#sec-problems .segmented .seg')];
    expect(segs.map((b) => b.textContent)).toEqual(['All', 'Not done', 'In progress', 'Done']);
    doc.querySelector<HTMLButtonElement>('#sec-problems .filter-toggle')!.click(); // the topic pills are in the Filter panel
    segs[1].click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'unsolved', topic: null } });
    post({ ...st, problems: { ...st.problems, filter: { status: 'unsolved', topic: null } } });
    expect(doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')).toHaveLength(1); // the untried one
    expect(doc.querySelector('#sec-problems')!.textContent).toContain('1 of 2 problems');
    // Topic pill, three states (default order): not chosen → show only → hide → not chosen.
    const pill = () => doc.querySelector<HTMLButtonElement>('#sec-problems .topic')!;
    expect(pill().className).toBe('topic');
    expect(pill().getAttribute('aria-label')).toBe('ComProg: click to show only ComProg problems');
    pill().click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'unsolved', topic: null, topicsIn: ['ComProg'], topicsOut: [] } });
    post({ ...st, problems: { ...st.problems, filter: { status: 'all', topic: null, topicsIn: ['ComProg'], topicsOut: [] } } });
    expect(pill().classList.contains('active')).toBe(true);
    expect(pill().querySelector('.codicon-check')).not.toBeNull();
    expect(pill().getAttribute('aria-label')).toBe('Showing only ComProg problems. Click to hide ComProg problems');
    expect(doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')).toHaveLength(1); // only the ComProg one
    pill().click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, topicsIn: [], topicsOut: ['ComProg'] } });
    post({ ...st, problems: { ...st.problems, filter: { status: 'all', topic: null, topicsIn: [], topicsOut: ['ComProg'] } } });
    expect(pill().classList.contains('excluded')).toBe(true);
    expect(pill().querySelector('.codicon-circle-slash')).not.toBeNull();
    expect(pill().getAttribute('aria-label')).toBe('Hiding ComProg problems. Click to stop filtering by ComProg');
    expect(doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')).toHaveLength(1); // the ComProg one is hidden
    pill().click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, topicsIn: [], topicsOut: [] } });
    // Setting "hide first": the first click hides.
    post({ ...st, problems: { ...st.problems, filter: { status: 'all', topic: null }, topicClickOrder: 'hideFirst' } });
    expect(pill().getAttribute('aria-label')).toBe('ComProg: click to hide ComProg problems');
    pill().click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, topicsIn: [], topicsOut: ['ComProg'] } });
    // An older saved filter (one topic) shows as "show only".
    post({ ...st, problems: { ...st.problems, filter: { status: 'all', topic: 'ComProg' } } });
    expect(pill().classList.contains('active')).toBe(true);
    expect(doc.querySelector('#sec-problems')!.textContent).not.toMatch(/Random/);
  });

  it('problem rows show their tags; the Filter panel filters by several other tags with Any / All', () => {
    const { doc, sent, post } = boot();
    const items = loggedIn.problems.items.map((p, i) => ({ ...p, tags: i === 0 ? ['ComProg', 'Graph', 'DFS'] : ['BFS'] }));
    const st = { ...loggedIn, problems: { ...loggedIn.problems, items, topics: [{ name: 'ComProg', description: null }], tags: ['BFS', 'DFS', 'Graph'] } };
    post(st);
    const firstRow = doc.querySelector('#sec-problems .problem-row:not([hidden])')!;
    expect([...firstRow.querySelectorAll('.problem-tags .tag')].map((t) => t.textContent)).toEqual(['ComProg', 'Graph', 'DFS']);
    expect(firstRow.querySelector('.problem-main')!.getAttribute('aria-label')).toContain('tags: ComProg, Graph, DFS');
    // closed: the Filter button; open it
    const toggle = doc.querySelector<HTMLButtonElement>('#sec-problems .filter-toggle')!;
    expect(toggle.textContent).toBe('Filter');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    const boxes = [...doc.querySelectorAll<HTMLInputElement>('#sec-problems .tag-list .tag-option input[type=checkbox]')];
    expect(boxes.map((b) => b.parentElement!.textContent)).toEqual(['BFS', 'DFS', 'Graph']);
    boxes[2].click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, tags: ['Graph'], tagMode: 'or' } });
    post({ ...st, problems: { ...st.problems, filter: { status: 'all', topic: null, tags: ['Graph', 'DFS'], tagMode: 'or' } } });
    expect(doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')).toHaveLength(1);
    expect(doc.querySelector('#sec-problems .filter-toggle')!.textContent).toBe('Filter (2)');
    // Any / All
    const all = [...doc.querySelectorAll<HTMLButtonElement>('#sec-problems .tag-menu .seg')].find((b) => b.textContent === 'All of these')!;
    all.click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, tags: ['Graph', 'DFS'], tagMode: 'and' } });
    // Clear
    [...doc.querySelectorAll<HTMLButtonElement>('#sec-problems .tag-menu button')].find((b) => b.textContent === 'Clear')!.click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, tags: [], tagMode: 'or' } });
  });

  it('the status filter is a radio group: one Tab stop, arrow keys pick, focus stays on the choice', () => {
    const { dom, doc, sent, post } = boot();
    const win = dom.window;
    post(loggedIn);
    const segs = () => [...doc.querySelectorAll<HTMLButtonElement>('#sec-problems .segmented .seg')];
    expect(segs().map((b) => b.tabIndex)).toEqual([0, -1, -1, -1]); // All | Not done | In progress | Done, All chosen
    segs()[0].focus();
    const press = (key: string) => doc.activeElement!.dispatchEvent(new win.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    press('ArrowRight');
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'unsolved', topic: null } });
    expect(doc.activeElement).toBe(segs()[1]);
    post({ ...loggedIn, problems: { ...loggedIn.problems, filter: { status: 'unsolved', topic: null } } });
    expect((doc.activeElement as HTMLElement).dataset.focus).toBe('status-unsolved'); // the rebuilt button
    expect(segs().map((b) => b.tabIndex)).toEqual([-1, 0, -1, -1]);
    press('ArrowLeft');
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null } });
    press('End');
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'solved', topic: null } });
    const n = sent.length;
    press('a'); // other keys do nothing
    expect(sent).toHaveLength(n);
  });

  it('no other tags: no Tags dropdown', () => {
    const { doc, post } = boot();
    post(loggedIn);
    expect(doc.querySelector('#sec-problems .tag-toggle')).toBeNull();
  });

  it('unrelated state pushes do not recreate a hovered element (tooltips stay)', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const copy = doc.querySelector('#sec-problems [aria-label="Copy problem name"]');
    post({ ...loggedIn, history: { ...loggedIn.history, loading: true } }); // only History changed
    expect(doc.querySelector('#sec-problems [aria-label="Copy problem name"]')).toBe(copy);
    post({ ...loggedIn, result: { ...loggedIn.result!, message: 'x' } }); // only Result changed
    expect(doc.querySelector('#sec-problems [aria-label="Copy problem name"]')).toBe(copy);
  });

  it('verdicts with 12, 40 and 120 tests (+ groups): every tile shown, groups intact, history strips never cut', () => {
    const codes = 'PPPPPPPPP-TPPPPxPPPsPPMPPPPPPP-PPPP!PPPPE';
    const kinds: Record<string, string> = { P: 'correct', '-': 'wrong', T: 'time_limit', x: 'crash', s: 'partial', M: 'memory_limit', '!': 'grader_error', E: 'unknown_error' };
    for (const n of [12, 40, 120]) {
      const verdicts = Array.from({ length: n }, (_, i) => {
        const c = codes[i % codes.length];
        return { index: i + 1, ok: c === 'P', kind: kinds[c], label: `Test ${i + 1} of ${n}: x`, ...(i >= 3 && i < 8 ? { group: 1 } : i >= 8 && i < 11 ? { group: 2 } : {}) };
      });
      const { doc, post } = boot();
      post({
        ...loggedIn,
        result: { ...loggedIn.result!, verdicts },
        history: { ...loggedIn.history, items: [{ ...loggedIn.history.items[0], verdicts }] },
      });
      resultDetails(doc);
      expect(doc.querySelectorAll('#sec-result .strip .tile')).toHaveLength(n);
      const groups = doc.querySelectorAll('#sec-result .strip > .tile-group');
      expect(groups).toHaveLength(2); // one element per group: never split
      expect(groups[0].querySelectorAll('.tile')).toHaveLength(5);
      expect(groups[1].querySelectorAll('.tile')).toHaveLength(3);
      expect(doc.querySelector('#sec-result .strip > .tile:nth-child(1)')!.getAttribute('data-tip')).toBe(`Test 1 of ${n}: x`);
      const mini = doc.querySelector('#sec-history .mini-strip')!;
      expect(mini.querySelectorAll('.mini')).toHaveLength(n); // no cut-off at 40
      expect(mini.querySelectorAll('.mini-group')).toHaveLength(2);
      expect(mini.textContent).not.toMatch(/\+\d/);
      expect(doc.querySelector('#sec-history .history-row')!.textContent).toContain(`/${n}`);
    }
  });

  it('problem no longer available: notice with Change problem / Remove link, Submit disabled, history kept', () => {
    const { doc, sent, post } = boot();
    post({
      ...loggedIn,
      problem: { ...loggedIn.problem!, unavailable: true },
      submit: { enabled: false, busy: false, reason: 'This problem is no longer available on the grader.', label: 'Submit to Grader' },
      history: { ...loggedIn.history, stale: true },
    });
    const cur = doc.querySelector('#sec-current')!;
    expect(cur.textContent).toContain('This problem is no longer available on the grader.');
    expect(doc.querySelector<HTMLButtonElement>('#submit-btn')!.disabled).toBe(true);
    [...cur.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Forget it')!.click();
    expect(sent.at(-1)).toEqual({ type: 'unmapProblem' });
    [...cur.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Change problem')!.click();
    expect(doc.activeElement).toBe(doc.querySelector('.picker-search'));
    expect(doc.querySelector('#sec-history')!.textContent).toContain('May be out of date');
    expect(doc.querySelectorAll('#sec-history .history-row').length).toBeGreaterThan(0);
  });

  it('duplicate links notice, jump to a file, keep only this one', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, linkedFiles: [{ path: 'a/sol.cpp', current: true, how: 'chosen' }, { path: 'b/sol_v2.cpp', current: false, how: 'chosen' }], linkedNotice: '2 files are linked to this problem' });
    const n = doc.querySelector('#sec-current .notice.linked')!;
    expect(n.textContent).toContain('2 files are linked to this problem');
    [...n.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Show')!.click();
    const rows = doc.querySelectorAll<HTMLElement>('#sec-current .notice.linked .linked-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('this file · chosen by you');
    // this file: actions hidden but kept in place (row height doesn't change)
    expect([...rows[0].querySelectorAll('button')].every((b) => b.classList.contains('invisible'))).toBe(true);
    [...rows[1].querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Open')!.click();
    expect(sent.at(-1)).toEqual({ type: 'openLinkedFile', index: 1 });
    [...rows[1].querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Forget')!.click();
    expect(sent.at(-1)).toEqual({ type: 'unlinkLinkedFile', index: 1 });
    const dismiss = [...n.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Dismiss')!;
    expect(dismiss.dataset.tip).toBe('Hide this notice until the files for this problem change');
    dismiss.click();
    expect(sent.at(-1)).toEqual({ type: 'dismissLinkedNotice' });
    [...doc.querySelectorAll<HTMLButtonElement>('#sec-current .notice.linked button')].find((b) => b.textContent === 'Keep only this file')!.click();
    expect(sent.at(-1)).toEqual({ type: 'keepOnlyThisFile' });
  });

  it('account shows the full name (Thai) and the host on one line, the login ID in the tooltip', () => {
    const { doc, post } = boot();
    post({ ...loggedIn, account: { ...loggedIn.account, username: '1234567890', fullName: 'สมชาย ใจดี' } });
    const acc = doc.querySelector<HTMLElement>('#sec-account .account-name')!;
    expect(acc.querySelector('strong')!.textContent).toBe('สมชาย ใจดี');
    expect(acc.querySelector('.account-host')!.textContent).toBe('cedt-grader.nattee.net');
    expect(acc.dataset.tip).toContain('1234567890');
  });

  describe('server line', () => {
    const server = (status: string, draft: string | null, message: string | null = null) => ({ ...base, account: { ...base.account, server: { draft, status, message } } }) as typeof base;
    const open = (doc: Document) => doc.querySelector<HTMLButtonElement>('#sec-account .server-line button.link')!.click();
    const input = (doc: Document) => doc.querySelector<HTMLInputElement>('#login-server')!;
    const submit = (doc: Document) => doc.querySelector<HTMLButtonElement>('#sec-account button[type=submit]')!;

    it('sits under Log in with "Use another server"; the address field stays hidden until asked for', () => {
      const { doc, post } = boot();
      post({ ...base, baseUrl: 'https://grader.example/sub' });
      const line = doc.querySelector<HTMLElement>('#sec-account .server-line')!;
      expect(line.textContent).toContain('grader.example/sub');
      expect(doc.querySelector('#sec-account button[type=submit]')!.compareDocumentPosition(line) & 4).toBeTruthy();
      const link = line.querySelector<HTMLButtonElement>('button.link')!;
      expect(link.textContent).toBe('Use another server');
      expect(link.dataset.tip).toBe('Log in to a cafe-grader-web server other than this one');
      expect(doc.querySelector<HTMLElement>('#sec-account .server-field')!.hidden).toBe(true);
    });

    it('a plain http address shows its scheme', () => {
      const { doc, post } = boot();
      post({ ...base, baseUrl: 'http://plain.example' });
      expect(doc.querySelector('#sec-account .server-line')!.textContent).toContain('http://plain.example');
    });

    it('a closed line sends no server with the login', () => {
      const { doc, sent, post, dom } = boot();
      post(base);
      doc.querySelector<HTMLFormElement>('#sec-account .login-form')!.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
      expect(sent.at(-1)).not.toHaveProperty('server');
    });

    it('the pencil opens the field on the current address, and login carries it', () => {
      const { doc, sent, post, dom } = boot();
      post({ ...base, baseUrl: 'https://grader.example' });
      open(doc);
      expect(input(doc).value).toBe('https://grader.example');
      expect(doc.activeElement).toBe(input(doc));
      input(doc).value = 'other.example';
      doc.querySelector<HTMLFormElement>('#sec-account .login-form')!.dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
      expect(sent.at(-1)).toMatchObject({ type: 'login', server: 'other.example' });
    });

    it('Enter checks the address and does not log in', () => {
      const { doc, sent, post, dom } = boot();
      const win = dom.window;
      post(base);
      open(doc);
      input(doc).value = 'other.example';
      const enter = new win.KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true });
      input(doc).dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(true);
      expect(sent.at(-1)).toEqual({ type: 'checkServer', url: 'other.example' });
    });

    it('leaving the field checks it', () => {
      const { doc, sent, post, dom } = boot();
      const win = dom.window;
      post(base);
      open(doc);
      input(doc).value = 'other.example';
      input(doc).dispatchEvent(new win.Event('change'));
      expect(sent.at(-1)).toEqual({ type: 'checkServer', url: 'other.example' });
    });

    it('a refused address disables Log in, with the reason; editing it enables Log in again', () => {
      const { doc, post, dom } = boot();
      const win = dom.window;
      post(base);
      open(doc);
      input(doc).value = 'bad.example';
      post(server('bad', 'bad.example', 'Not a grader.'));
      expect(doc.querySelector('#sec-account .server-status [role=alert]')!.textContent).toContain('Not a grader.');
      expect(submit(doc).disabled).toBe(true);
      expect(submit(doc).dataset.tip).toBe('Not a grader.');
      input(doc).value = 'bad.example2';
      input(doc).dispatchEvent(new win.Event('input'));
      expect(submit(doc).disabled).toBe(false);
      expect(doc.querySelector('#sec-account .server-status')!.textContent).toBe('');
    });

    it('unreachable keeps Log in enabled, so the user can try again', () => {
      const { doc, post } = boot();
      post(base);
      open(doc);
      input(doc).value = 'far.example';
      post(server('unreachable', 'far.example', "Couldn't reach it."));
      expect(doc.querySelector('#sec-account .server-status')!.textContent).toContain("Couldn't reach it.");
      expect(submit(doc).disabled).toBe(false);
    });

    it('an answer about older text is not shown', () => {
      const { doc, post } = boot();
      post(base);
      open(doc);
      input(doc).value = 'new.example';
      post(server('ok', 'old.example'));
      expect(doc.querySelector('#sec-account .server-status')!.textContent).toBe('');
    });

    it('a refused address from Settings opens the field to show it', () => {
      const { doc, post } = boot();
      post(server('bad', 'https://edited.example', 'Not a grader.'));
      expect(input(doc).value).toBe('https://edited.example');
      expect(doc.querySelector<HTMLElement>('#sec-account .server-field')!.hidden).toBe(false);
      expect(doc.querySelector<HTMLElement>('#sec-account .server-line')!.hidden).toBe(true);
    });

    it('Use the default server empties the field and checks it', () => {
      const { doc, sent, post } = boot();
      post(base);
      open(doc);
      input(doc).value = 'other.example';
      [...doc.querySelectorAll<HTMLButtonElement>('#sec-account .server-field .link')].find((b) => b.textContent === 'Use the default server')!.click();
      expect(input(doc).value).toBe('');
      expect(sent.at(-1)).toEqual({ type: 'checkServer', url: '' });
    });

    it('an answer arriving while typing keeps the focus and the text', () => {
      const { doc, post } = boot();
      post(base);
      open(doc);
      input(doc).value = 'other.example';
      const pass = doc.querySelector<HTMLInputElement>('#login-pass')!;
      pass.focus();
      pass.value = 'typing';
      post(server('checking', 'other.example'));
      post(server('ok', 'other.example'));
      expect(doc.activeElement).toBe(pass);
      expect(pass.value).toBe('typing');
      expect(doc.querySelector('#sec-account .server-status')!.textContent).toContain('This server works');
      input(doc).focus();
      post(server('bad', 'other.example', 'Not a grader.'));
      expect(doc.activeElement).toBe(input(doc));
    });

    it('a login closes the field again', () => {
      const { doc, post } = boot();
      post(base);
      open(doc);
      post(loggedIn);
      post(base);
      expect(doc.querySelector<HTMLElement>('#sec-account .server-field')!.hidden).toBe(true);
    });
  });

  it('account: one line with no section header; the ⋯ menu holds Log out, the website, settings and help, in groups', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, runTests: { summary: { kind: 'not-run' }, running: false, preparing: false, testsOpen: false, marks: [] } });
    const more = doc.querySelector<HTMLButtonElement>('#sec-account .account [aria-haspopup="menu"]')!;
    expect(more.getAttribute('aria-label')).toBe('More actions');
    expect(more.dataset.tip).toBe('More actions');
    expect(doc.querySelectorAll('#sec-account .row').length).toBe(1);
    expect(readFileSync(resolve(__dirname, '../webview/style.css'), 'utf8')).toMatch(/#sec-account > summary, #sec-current > summary \{ display: none; \}/);
    const items = () => [...doc.querySelectorAll<HTMLElement>('.context-menu > *')].map((x) => (x.classList.contains('menu-sep') ? '—' : x.getAttribute('aria-label')));
    more.click();
    const all = items();
    // The problem's actions first (statement, copy, website, then linking), then the Test view, then the panel and the account.
    expect(all.slice(0, 3)).toEqual(['Read problem', 'Copy problem name', 'Open on the grader website']);
    expect(all).toContain('Change problem…');
    expect(all).toContain('Open tests');
    expect(all.slice(-8)).toEqual(['Refresh problem list', 'Grader website', 'Settings', '—', 'How to use', 'Troubleshooting', '—', 'Log out']);
    expect(all[0]).not.toBe('—');
    expect(all.some((x, i) => x === '—' && all[i + 1] === '—')).toBe(false);
    more.click(); // a second click closes it
    expect(doc.querySelector('.context-menu')).toBeNull();
    const pick = (label: string) => {
      more.click();
      [...doc.querySelectorAll<HTMLButtonElement>('.context-menu .menu-item')].find((b) => b.getAttribute('aria-label') === label)!.click();
    };
    pick('Log out');
    expect(sent.at(-1)).toEqual({ type: 'logout' });
    pick('Grader website');
    expect(sent.at(-1)).toEqual({ type: 'openGraderWebsite' });
    pick('Settings');
    expect(sent.at(-1)).toEqual({ type: 'openSettings' });
    pick('Open tests');
    expect(sent.at(-1)).toEqual({ type: 'openTests' });
  });

  it('open on website (problem and each submission), auto-detect, sort menu', () => {
    const { doc, sent, post } = boot();
    post(loggedIn);
    menuPick(doc, header(doc), 'Open on the grader website');
    expect(sent.at(-1)).toEqual({ type: 'openProblemInBrowser', problemId: 1360 });
    doc.querySelector<HTMLButtonElement>('#sec-history [aria-label="Open on the grader website"]')!.click();
    expect(sent.at(-1)).toEqual({ type: 'openSubmission', submissionId: 2460977 });
    menuPick(doc, header(doc), 'Find the problem for me');
    expect(sent.at(-1)).toEqual({ type: 'autoDetect' });
    doc.querySelector<HTMLButtonElement>('#sec-problems .sort-btn')!.click();
    [...doc.querySelectorAll<HTMLButtonElement>('.context-menu .menu-item')].find((x) => x.getAttribute('aria-label') === 'Best score (high to low)')!.click();
    expect(sent.at(-1)).toEqual({ type: 'setFilter', filter: { status: 'all', topic: null, sort: 'score-desc' } });
  });

  it('sort button: says the order, marks a non-default one, and its menu is a pick-one list', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const btn = () => doc.querySelector<HTMLButtonElement>('#sec-problems .sort-btn')!;
    const items = () => [...doc.querySelectorAll<HTMLButtonElement>('.context-menu .menu-item')];
    expect(btn().getAttribute('aria-label')).toBe('Sort problems: Default order');
    expect(btn().classList.contains('changed')).toBe(false);
    expect(btn().getAttribute('aria-haspopup')).toBe('menu');

    const sorted = { ...loggedIn, problems: { ...loggedIn.problems, filter: { status: 'all' as const, topic: null, sort: 'latest' as const } } };
    post(sorted);
    expect(btn().getAttribute('aria-label')).toBe('Sort problems: Latest submission');
    expect(btn().classList.contains('changed')).toBe(true);

    btn().click();
    expect(items().map((x) => x.getAttribute('role'))).toEqual(items().map(() => 'menuitemradio'));
    const checked = items().filter((x) => x.getAttribute('aria-checked') === 'true');
    expect(checked.map((x) => x.getAttribute('aria-label'))).toEqual(['Latest submission']);
    expect(checked[0].querySelector('.codicon-check')).not.toBeNull();
    expect(doc.activeElement).toBe(checked[0]);

    // A second click closes the menu instead of opening it again.
    btn().dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).MouseEvent('mousedown', { bubbles: true }));
    expect(items()).toHaveLength(8);
    btn().click();
    expect(items()).toHaveLength(0);
    expect(doc.activeElement).toBe(btn());
  });

  it('search, Filter and sort share one row; the Filter panel opens below it with the topics and the tags', () => {
    const { doc, post } = boot();
    const st = { ...loggedIn, problems: { ...loggedIn.problems, topics: [{ name: 'ComProg', description: null }], tags: ['BFS'] } };
    post(st);
    const row = doc.querySelector('#sec-problems .filter-row')!;
    expect(row.querySelector('input[type=search]')).not.toBeNull();
    expect(row.querySelector('.filter-toggle')).not.toBeNull();
    expect(row.querySelector('.sort-btn')).not.toBeNull();
    expect(doc.querySelector('#sec-problems .filter-panel')).toBeNull(); // closed: no pills on show
    row.querySelector<HTMLButtonElement>('.filter-toggle')!.click();
    const panel = doc.querySelector('#sec-problems .filter-panel')!;
    expect(doc.querySelector('#sec-problems .filter-row')!.nextElementSibling).toBe(panel);
    expect(panel.querySelector('.topics .topic')).not.toBeNull();
    expect(panel.querySelector('.tag-menu')).not.toBeNull();
    // A topic on counts on the button.
    post({ ...st, problems: { ...st.problems, filter: { status: 'all', topic: null, topicsIn: ['ComProg'], topicsOut: [] } } });
    expect(doc.querySelector('#sec-problems .filter-toggle')!.textContent).toBe('Filter (1)');
    // Neither topics nor tags: no Filter button at all.
    post({ ...st, problems: { ...st.problems, topics: [], tags: [] } });
    expect(doc.querySelector('#sec-problems .filter-toggle')).toBeNull();
    expect(doc.querySelector('#sec-problems .filter-panel')).toBeNull();
  });

  it('same-name notice: rows never move when the active file changes; "Don\'t match this file" for a name match', () => {
    const { doc, sent, post } = boot();
    const DA = 'data algo/da68_f2_zero_one_subset_sum.cpp';
    const I2 = 'i2cedt/da68_f2_zero_one_subset_sum.cpp';
    const view = (cur: string) => ({
      ...loggedIn,
      linkedFiles: [
        { path: DA, current: cur === DA, how: 'filename' as const },
        { path: I2, current: cur === I2, how: 'chosen' as const },
      ],
      linkedNotice: 'Another file with the same name also matches this problem.',
    });
    post(view(DA));
    const n = doc.querySelector('#sec-current .notice.linked')!;
    expect(n.textContent).toContain('Another file with the same name also matches this problem.');
    expect(n.textContent).not.toContain(`problem: ${I2}`);
    [...n.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Show')!.click();
    const paths = () => [...doc.querySelectorAll('#sec-current .linked-row .ellipsis')].map((e) => e.textContent);
    const marked = () => [...doc.querySelectorAll('#sec-current .linked-row')].findIndex((r) => r.classList.contains('current'));
    expect(paths()).toEqual([DA, I2]);
    expect(marked()).toBe(0);
    let rows = doc.querySelectorAll<HTMLElement>('#sec-current .linked-row');
    expect(rows[0].textContent).toContain('this file · matched by file name');
    expect(rows[1].textContent).toContain('chosen by you');
    expect(rows[0].querySelectorAll('button').length).toBe(rows[1].querySelectorAll('button').length); // same height
    post(view(I2)); // clicked Open on the other file
    expect(paths()).toEqual([DA, I2]); // same order
    expect(marked()).toBe(1); // the mark moved instead
    rows = doc.querySelectorAll<HTMLElement>('#sec-current .linked-row');
    const open = [...rows[1].querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Open')!;
    expect(open.classList.contains('invisible')).toBe(true);
    [...rows[0].querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Forget the problem')!.click();
    expect(sent.at(-1)).toEqual({ type: 'unlinkLinkedFile', index: 0 });
  });

  it('problem list: all 300 problems in normal flow (no positions or heights set), plain count, no 150 limit', () => {
    const { doc, post } = boot();
    const many = Array.from({ length: 300 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${String(i).padStart(3, '0')}`, fullName: `Problem ${i}` }));
    post({ ...loggedIn, problem: null, problems: { ...loggedIn.problems, items: many } });
    const vp = doc.querySelector<HTMLElement>('#sec-problems .problem-list')!;
    const rows = [...vp.children] as HTMLElement[];
    expect(rows).toHaveLength(300);
    expect(rows.map((r) => r.dataset.key)).toEqual(many.map((p) => String(p.id)));
    // The browser lays the rows out: nothing positions them or fixes their height (that made rows overlap).
    expect(rows.filter((r) => r.style.top || r.style.height || r.style.position)).toEqual([]);
    expect(doc.querySelector('#sec-problems .list-count')!.textContent).toBe('300 problems');
    expect(doc.querySelector('#sec-problems')!.textContent).not.toContain('Refine the filter');
    // filtered count; the remaining rows are the same elements, in order
    const input = doc.querySelector<HTMLInputElement>('#sec-problems input[type=search]')!;
    input.value = 'p_1';
    input.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).Event('input'));
    expect(doc.querySelector('#sec-problems .list-count')!.textContent).toBe('100 of 300 problems');
    const left = [...doc.querySelectorAll('#sec-problems .problem-list > :not([hidden])')];
    expect(left).toHaveLength(100);
    expect(left.every((r) => rows.includes(r as HTMLElement))).toBe(true);
    // cleared: the same 300 elements, in order, none hidden
    input.value = '';
    input.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).Event('input'));
    expect([...vp.children]).toEqual(rows);
    expect(rows.filter((r) => r.hidden)).toEqual([]);
  });

  it('Choose problem: lists every problem, not only the first 50 (regression: problems seemed to be missing)', () => {
    const { dom, doc, post } = boot();
    const many = Array.from({ length: 292 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${String(i).padStart(3, '0')}`, fullName: `Problem ${i}` }));
    post({ ...loggedIn, problem: null, problems: { ...loggedIn.problems, items: many } });
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    const names = () => [...doc.querySelectorAll('.picker-list .problem-row')].length;
    expect(names()).toBe(292);
    const search = doc.querySelector<HTMLInputElement>('.picker-search')!;
    search.value = 'p_29';
    search.dispatchEvent(new dom.window.Event('input'));
    expect(names()).toBe(2); // p_290, p_291
    search.value = '';
    search.dispatchEvent(new dom.window.Event('input'));
    expect(names()).toBe(292);
  });

  it('problem count follows a refresh that changes what a filter shows, with the same number of problems', () => {
    const { doc, post } = boot();
    const many = Array.from({ length: 4 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${i}`, status: 'untried' as const }));
    const filter = { ...loggedIn.problems.filter, status: 'unsolved' as const };
    post({ ...loggedIn, problem: null, problems: { ...loggedIn.problems, filter, items: many } });
    expect(doc.querySelector('#sec-problems .list-count')!.textContent).toBe('4 problems');
    post({ ...loggedIn, problem: null, problems: { ...loggedIn.problems, filter, items: many.map((p, i) => (i ? p : { ...p, status: 'solved' as const })) } });
    expect(doc.querySelector('#sec-problems .list-count')!.textContent).toBe('3 of 4 problems');
  });

  it('panel CSS: selected row outline inside the row; score facts and verdicts never cut or scroll sideways', () => {
    const css = readFileSync(resolve(__dirname, '../webview/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = (sel: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].trim() === sel)?.[2] ?? '';
    // The scrolling list clips anything outside a row: the selected row's outline is drawn inside it.
    expect(rule('.problem-row.mapped')).toMatch(/outline-offset:\s*-1px/);
    // "Best 60", "-10 AI assist", …: each item stays on one line; whole items wrap.
    expect(rule('.score-facts > :not(.mono)')).toMatch(/white-space:\s*nowrap/);
    // History details: the verdict cell wraps, so the table fits a narrow panel.
    expect(rule('.evals td.verdict')).toMatch(/white-space:\s*normal/);
  });

  it('problem list CSS: rows stay in normal flow (never absolute, never a fixed height)', () => {
    const css = readFileSync(resolve(__dirname, '../webview/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
    const rowRules = rules.filter((r) => /problem-(row|list)/.test(r.sel) && !/row-actions/.test(r.sel));
    expect(rowRules.length).toBeGreaterThan(3);
    for (const r of rowRules) {
      expect(r.body, r.sel).not.toMatch(/position:\s*(absolute|fixed)/);
      expect(r.body, r.sel).not.toMatch(/(^|[;\s])height:/);
    }
  });

  it('problem list: one Tab stop (roving), ↑ / ↓ / Home / End move between rows, filtering moves the Tab stop', () => {
    const { doc, post } = boot();
    const many = Array.from({ length: 5 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${i}`, fullName: `Problem ${i}` }));
    post({ ...loggedIn, problem: null, problems: { ...loggedIn.problems, items: many } });
    const vp = doc.querySelector<HTMLElement>('#sec-problems .problem-list')!;
    const tabbable = () => [...vp.querySelectorAll<HTMLElement>('button')].filter((b) => b.tabIndex >= 0).map((b) => `${b.closest<HTMLElement>('.problem-row')!.dataset.key}:${b.getAttribute('aria-label')?.split(',')[0]}`);
    expect(tabbable()).toEqual(['5000:p_0 #5000', '5000:Copy problem name', '5000:Find a matching file', '5000:New file for this problem', '5000:Read problem']);
    const key = (k: string) => (doc.activeElement as HTMLElement).dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: k, bubbles: true }));
    vp.querySelector<HTMLElement>('.problem-main')!.focus();
    key('ArrowDown');
    expect(doc.activeElement!.getAttribute('aria-label')).toMatch(/^p_1 #5001/);
    expect(tabbable()[0]).toBe('5001:p_1 #5001');
    expect(tabbable().filter((t) => t.startsWith('5000:'))).toEqual([]);
    key('End');
    expect(doc.activeElement!.getAttribute('aria-label')).toMatch(/^p_4 #5004/);
    key('ArrowDown'); // last row: stays
    expect(doc.activeElement!.getAttribute('aria-label')).toMatch(/^p_4 #5004/);
    key('Home');
    key('ArrowUp'); // first row: stays
    expect(doc.activeElement!.getAttribute('aria-label')).toMatch(/^p_0 #5000/);
    // A click (focus) on another row moves the Tab stop there.
    vp.querySelectorAll<HTMLElement>('.problem-main')[3].focus();
    expect(tabbable()[0]).toBe('5003:p_3 #5003');
    // The current row filtered out: the first remaining row gets the Tab stop.
    const input = doc.querySelector<HTMLInputElement>('#sec-problems input[type=search]')!;
    input.value = 'p_2';
    input.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).Event('input'));
    expect(tabbable()[0]).toBe('5002:p_2 #5002');
  });

  it('problem list: a filter keystroke over 292 problems is fast (cached rows are moved, not rebuilt)', () => {
    const { doc, post } = boot();
    const many = Array.from({ length: 292 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${String(i).padStart(3, '0')}`, fullName: `Problem ${i}: a longer full name`, tags: ['DataAlgo', 'Graph', 'S-Path'].slice(0, i % 4) }));
    post({ ...loggedIn, problem: null, problems: { ...loggedIn.problems, items: many } });
    const input = doc.querySelector<HTMLInputElement>('#sec-problems input[type=search]')!;
    const type = (v: string) => {
      input.value = v;
      input.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).Event('input'));
    };
    type('p'); // warm up
    type('');
    const rows = () => [...doc.querySelectorAll('#sec-problems .problem-row')];
    const before = new Set(rows());
    // The best of several rounds: a busy machine only ever adds time, so its slowest moments say nothing
    // about the code. A rebuild of the rows would be many times over the limit in every round.
    const round = () => {
      const times: number[] = [];
      for (const v of ['p_1', 'p_', 'p_2', 'p', '', 'p_0', '']) {
        const t = performance.now();
        type(v);
        times.push(performance.now() - t);
      }
      return times.sort((a, b) => a - b)[Math.floor(times.length / 2)]; // median keystroke, ms
    };
    expect(Math.min(...Array.from({ length: 5 }, round))).toBeLessThan(30);
    expect(rows().every((r) => before.has(r))).toBe(true); // moved, never rebuilt
    expect(doc.querySelectorAll('#sec-problems .problem-list > :not([hidden])')).toHaveLength(292);
  });

  it('click a row near the bottom: after the file opens the scroll position is unchanged and the row shows ✓', () => {
    const { doc, sent, post } = boot();
    const many = Array.from({ length: 300 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${String(i).padStart(3, '0')}`, fullName: `Problem ${i}` }));
    const st = { ...loggedIn, problem: null, problems: { ...loggedIn.problems, items: many } };
    post(st);
    const vp = doc.querySelector<HTMLElement>('#sec-problems .problem-list')!;
    let top = 0; // jsdom has no layout: back scrollTop with a value and send the scroll event
    Object.defineProperty(vp, 'scrollTop', { get: () => top, set: (v: number) => { top = v; }, configurable: true });
    top = 280 * 38;
    vp.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).Event('scroll'));
    const rowEl = [...vp.querySelectorAll<HTMLElement>('.problem-row')].find((r) => r.textContent?.includes('p_285'))!;
    const before = [...vp.querySelectorAll('.problem-row')];
    rowEl.querySelector<HTMLButtonElement>('.problem-main')!.click();
    expect(sent.at(-1)).toEqual({ type: 'problemRowClick', problemId: 5285 });
    // the extension opens the file → the active problem changes
    post({ ...st, problem: { ...many[285], source: 'filename', sourceLabel: 'Matched by file name', unavailable: false } });
    expect(top).toBe(280 * 38); // unchanged
    expect(doc.querySelector('#sec-problems .problem-list')).toBe(vp); // same element, not re-created
    const now = [...vp.querySelectorAll<HTMLElement>('.problem-row')];
    const marked = now.find((r) => r.textContent?.includes('p_285'))!;
    expect(marked.classList.contains('mapped')).toBe(true);
    expect(marked.querySelector('.codicon-check')).not.toBeNull();
    // only the changed row was rebuilt; the others are the same elements
    expect(now.filter((r) => !before.includes(r))).toEqual([marked]);
  });

  it('active file changed by the user (not a row click): minimal scroll to the row; scroll kept in webview state', () => {
    const { doc, post, saved } = boot();
    const many = Array.from({ length: 300 }, (_, i) => ({ ...loggedIn.problems.items[1], id: 5000 + i, name: `p_${String(i).padStart(3, '0')}`, fullName: `Problem ${i}` }));
    const st = { ...loggedIn, problem: null, problems: { ...loggedIn.problems, items: many } };
    post(st);
    const vp = doc.querySelector<HTMLElement>('#sec-problems .problem-list')!;
    let top = 0;
    Object.defineProperty(vp, 'scrollTop', { get: () => top, set: (v: number) => { top = v; }, configurable: true });
    Object.defineProperty(vp, 'clientHeight', { get: () => 420, configurable: true });
    // jsdom has no layout: rows 38 px tall, in order (the browser lays them out in normal flow).
    const proto = (doc.defaultView as unknown as typeof globalThis).HTMLElement.prototype;
    Object.defineProperty(proto, 'offsetTop', { configurable: true, get(this: HTMLElement) { return this.parentElement === vp ? [...vp.children].indexOf(this) * 38 : 0; } });
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get: () => 38 });
    post({ ...st, problem: { ...many[5], source: 'filename', sourceLabel: 'Matched by file name', unavailable: false } });
    expect(top).toBe(0); // already visible: no scroll
    post({ ...st, problem: { ...many[200], source: 'filename', sourceLabel: 'Matched by file name', unavailable: false } });
    expect(top).toBe(201 * 38 - 420); // just enough to show it at the bottom ("nearest"), not to the top
    vp.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).Event('scroll'));
    return new Promise<void>((r) => setTimeout(() => {
      expect((saved() as { listScroll: number }).listScroll).toBe(201 * 38 - 420);
      r();
    }, 200));
  });

  it('score rule everywhere: "x / 100", raw-sum problems show the raw number with a tooltip', () => {
    const { doc, post } = boot();
    post(loggedIn);
    expect(doc.querySelector('#sec-current .score')!.textContent).toBe('70 / 100');
    expect(doc.querySelector('#sec-result .score')!.textContent).toBe('70 / 100');
    expect(doc.querySelector('#sec-history .history-row .pill')!.getAttribute('data-tip')).toBe('70 / 100');
    const raw = score(37, { rawSum: true, outOf: null });
    post({ ...loggedIn, problem: { ...loggedIn.problem!, score: raw }, problems: { ...loggedIn.problems, items: [{ ...loggedIn.problems.items[0], score: raw }] } });
    const card = doc.querySelector<HTMLElement>('#sec-current .score')!;
    expect(card.textContent).toBe('37');
    expect(card.dataset.tip).toMatch(/raw-sum scoring/);
    expect(doc.querySelector('#sec-result .score')!.textContent).toBe('70'); // the result's raw points, no "/ 100"
    expect(doc.querySelector('#sec-history .history-row .pill')!.getAttribute('data-tip')).toMatch(/^70\. .*raw-sum/);
    expect(doc.querySelector('#sec-problems .score-pill')!.getAttribute('data-tip')).toMatch(/raw-sum scoring/);
  });

  it('"Rename file to match the problem" only when the name does not match', () => {
    const { doc, sent, post } = boot();
    post(loggedIn); // renameTo: null → not offered
    expect(rightClick(doc, header(doc))).not.toContain('Rename file to match the problem');
    doc.dispatchEvent(new (doc.defaultView as unknown as typeof globalThis).KeyboardEvent('keydown', { key: 'Escape' }));
    post({ ...loggedIn, file: { ...loggedIn.file!, name: 'sol.cpp', renameTo: '00_Intro_11.cpp' } });
    // Layout A: in the menus only (right-click and ⋯), with what it does in the tooltip.
    expect(doc.querySelector('#sec-current')!.textContent).not.toContain('Rename file to match the problem');
    rightClick(doc, header(doc));
    expect(item(doc, 'Rename file to match the problem')!.dataset.tip).toBe('Rename sol.cpp to 00_Intro_11.cpp (you can edit the name first)');
    item(doc, 'Rename file to match the problem')!.click();
    expect(sent.at(-1)).toEqual({ type: 'renameFileToProblem' });
  });

  it('inline prompt (no modal): text, detail and plain buttons answer by id', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, prompt: { id: 7, text: 'Auto-detect found 104_exam67_1_P2 (from the file name).', detail: null, tone: 'info', buttons: [{ id: 'switch', label: 'Switch to it', primary: true }, { id: 'keep', label: 'Keep current' }], near: null } });
    const bar = doc.querySelector<HTMLElement>('.prompt')!;
    expect(bar.hidden).toBe(false);
    expect(bar.textContent).toContain('Auto-detect found 104_exam67_1_P2 (from the file name).');
    [...bar.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Keep current')!.click();
    expect(sent.at(-1)).toEqual({ type: 'promptAnswer', id: 7, button: 'keep' });
    post({ ...loggedIn, prompt: null });
    expect(doc.querySelector<HTMLElement>('.prompt')!.hidden).toBe(true);
  });

  it('a question about submitting is shown right above the Submit button (the setting cannot hide Current problem)', () => {
    const { doc, sent, post } = boot();
    const q = {
      id: 9,
      text: 'Which file do you submit to 00_Intro_11 (#1360)?',
      detail: 'The grader takes one file per submission.',
      tone: 'info' as const,
      buttons: [{ id: 'target', label: 'Submit student.h', primary: true }, { id: 'open', label: 'Submit main.cpp (open file)' }, { id: 'cancel', label: 'Cancel' }],
      near: 'submit' as const,
    };
    post({ ...loggedIn, prompt: q });
    expect(doc.querySelector<HTMLElement>('.prompt:not(#submit-prompt)')!.hidden).toBe(true);
    const box = doc.querySelector<HTMLElement>('#sec-current #submit-prompt')!;
    expect(box.textContent).toContain('Which file do you submit');
    expect(box.nextElementSibling?.id).toBe('submit-btn');
    [...box.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Submit main.cpp (open file)')!.click();
    expect(sent.at(-1)).toEqual({ type: 'promptAnswer', id: 9, button: 'open' });
    post({ ...loggedIn, prompt: null });
    expect(doc.querySelector('#submit-prompt')).toBeNull();
    // Current problem left out of the setting: still shown, so the question stays above Submit.
    post({ ...loggedIn, layout: { sections: ['account', 'result', 'history', 'problems'], compact: false, look: PLAIN_LOOK }, prompt: q });
    expect(doc.querySelector('#sec-current #submit-prompt')!.textContent).toContain('Which file do you submit');
    expect(doc.querySelector<HTMLElement>('.prompt:not(#submit-prompt)')!.hidden).toBe(true);
  });

  it('"How hard was it?": stars light up to the pointer, one click answers, the arrows only look', () => {
    const { dom, doc, sent, post } = boot();
    post(loggedIn);
    expect(doc.querySelector('.rate')).toBeNull(); // a regular grader
    post({ ...loggedIn, result: { ...loggedIn.result!, rate: { value: null } } });
    expect(doc.querySelector('#submit-btn')!.nextElementSibling!.className).toBe('rate');
    const stars = () => [...doc.querySelectorAll<HTMLButtonElement>('.rate-star')];
    const lit = () => stars().filter((s) => s.classList.contains('lit')).length;
    expect(stars().map((s) => s.getAttribute('aria-label'))).toEqual(['1 of 5: Very easy', '2 of 5: Easy', '3 of 5: Okay', '4 of 5: Hard', '5 of 5: Very hard']);
    expect(lit()).toBe(0);
    stars()[3].dispatchEvent(new dom.window.Event('pointerenter'));
    expect(lit()).toBe(4);
    expect(doc.querySelector('.rate-tip.on')!.textContent).toBe('Hard');
    doc.querySelector('.rate-stars')!.dispatchEvent(new dom.window.Event('pointerleave'));
    expect(lit()).toBe(0);
    const before = sent.length;
    stars()[0].focus();
    stars()[0].dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(doc.activeElement).toBe(stars()[1]);
    expect(sent.length).toBe(before);
    stars()[3].click();
    expect(sent.at(-1)).toEqual({ type: 'rate', submissionId: 2460977, value: 4 });
    doc.querySelector<HTMLButtonElement>('.rate .icon-btn')!.click();
    expect(sent.at(-1)).toEqual({ type: 'rate', submissionId: 2460977, value: 0 });
    post({ ...loggedIn, result: { ...loggedIn.result!, rate: { value: 4 } } });
    expect(lit()).toBe(4);
    expect(stars()[3].getAttribute('aria-checked')).toBe('true');
    expect([...doc.querySelector('.rate')!.children].map((x) => x.className)).toEqual(['rate-stars']); // only the stars
  });

  it('Submit says how far it is in plain words, then how it ended, then Submit again', async () => {
    const { doc, post } = boot();
    const btn = () => doc.querySelector<HTMLButtonElement>('#submit-btn')!;
    const words = () => btn().querySelector('.submit-words')!.textContent!.trim();
    const call = { step: 'send' as 'send' | 'queued' | 'tests', file: 'a b.cpp', startedAt: Date.now() - 1200, endedAt: null as number | null, ok: false };
    const busy = (c: typeof call) => post({ ...loggedIn, result: { ...loggedIn.result!, phase: 'grading', message: 'Waiting' }, submit: { ...loggedIn.submit, enabled: false, busy: true, call: c } });
    const read = () => new Promise((r) => setTimeout(r, 750));
    post(loggedIn);
    expect(btn().querySelector('.swap')).toBeNull(); // nothing moves when the panel opens
    busy(call);
    expect(btn().disabled).toBe(true);
    expect(words()).toBe('Sending a b.cpp…');
    expect(btn().querySelector('.swap')).not.toBeNull();
    expect(btn().querySelector('.submit-time')!.textContent).toMatch(/^1\.\d s$/);
    busy({ ...call, step: 'queued' });
    expect(words()).toBe('Sending a b.cpp…'); // long enough to read
    await read();
    expect(words()).toBe('Got it, waiting in line…');
    busy({ ...call, step: 'tests' });
    await read();
    expect(words()).toBe('Testing your code…');
    expect(btn().textContent).not.toMatch(/GET|POST|api/);
    expect(doc.querySelector('#sec-result .status')).toBeNull(); // not said twice
    const ended = (ok: boolean, ago: number) => post({ ...loggedIn, submit: { ...loggedIn.submit, call: { ...call, ok, endedAt: Date.now() - ago } } });
    await read();
    ended(true, 0);
    expect(words()).toBe('2 of 4 tests passed');
    expect(btn().disabled).toBe(false);
    ended(false, 0);
    expect(words()).toBe("Couldn't send your code");
    ended(true, 60_000);
    expect(words()).toBe('Submit to Grader');
  });

  it('a tutor\'s push: one notice above the sections, server text as text, Open and ✕ send its id', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, livePushes: [{ id: 'a1', kind: 'problem', title: '<b>03_Loop_12</b>', message: 'Do this one now', problemName: '03_Loop_12', host: null, link: null }] });
    const bar = doc.querySelector<HTMLElement>('#app > .live')!;
    expect(bar.hidden).toBe(false);
    expect(bar.nextElementSibling?.classList.contains('prompt') || bar.nextElementSibling?.tagName === 'DETAILS').toBe(true);
    expect(bar.querySelector('.live-title')!.textContent).toBe('<b>03_Loop_12</b>');
    expect(bar.querySelector('b')).toBeNull();
    expect(bar.querySelector('.live-msg')!.textContent).toBe('Do this one now');
    [...bar.querySelectorAll('button')].find((b) => b.textContent === 'Open')!.click();
    expect(sent.at(-1)).toEqual({ type: 'liveOpen', id: 'a1' });
    const close = bar.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!;
    expect(close.dataset.tip).toBe('Dismiss');
    close.click();
    expect(sent.at(-1)).toEqual({ type: 'liveDismiss', ids: ['a1'] });
    // A second link: its own button, the other site named in its tooltip; the notice stays.
    post({ ...loggedIn, livePushes: [{ id: 'a2', kind: 'problem', title: 'x', message: '', problemName: 'x', host: null, link: { title: '<i>Video</i>', host: 'example.com' } }] });
    const link = bar.querySelector<HTMLButtonElement>('button.link')!;
    expect(link.textContent).toBe('<i>Video</i>');
    expect(link.dataset.tip).toBe('Open example.com in your browser');
    link.click();
    expect(sent.at(-1)).toEqual({ type: 'liveLink', id: 'a2' });
    // A page elsewhere: Open says where it leads. A note has nothing to open.
    post({ ...loggedIn, livePushes: [{ id: 'a3', kind: 'link', title: 'Video', message: '', problemName: null, host: 'example.com', link: null }] });
    expect([...bar.querySelectorAll('button')].find((b) => b.textContent === 'Open')!.dataset.tip).toBe('Open example.com in your browser');
    post({ ...loggedIn, livePushes: [{ id: 'a4', kind: 'note', title: 'Take five', message: '', problemName: null, host: null, link: null }] });
    expect([...bar.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Dismiss']);
    post({ ...loggedIn, livePushes: [] });
    expect(bar.hidden).toBe(true);
    // jsdom applies no CSS: the stylesheet must hide every top bar when [hidden] (their display: flex would win).
    const css = readFileSync(resolve(__dirname, '../webview/style.css'), 'utf8');
    for (const cls of ['banner', 'crash', 'prompt', 'live']) expect(css, cls).toMatch(new RegExp(`\\.${cls}\\[hidden\\]\\s*\\{\\s*display:\\s*none`));
  });

  it('several unread pushes: a stack that a click anywhere opens, except on its buttons; Dismiss all sends the ones shown', () => {
    const { doc, sent, post } = boot();
    const p = (id: string) => ({ id, kind: 'link' as const, title: `t-${id}`, message: 'm', problemName: null, host: null, link: { title: 'more', host: null } });
    const bar = doc.querySelector<HTMLElement>('#app > .live')!;
    const titles = () => [...bar.querySelectorAll('.live-title')].map((x) => x.textContent);
    const byText = (t: string) => [...bar.querySelectorAll('button')].find((b) => b.textContent === t)!;
    post({ ...loggedIn, livePushes: [p('a')] });
    bar.querySelector<HTMLElement>('.live-title')!.click();
    expect(bar.querySelector('.live-list, .live-more, .live-edge')).toBeNull(); // one message: no stack
    post({ ...loggedIn, livePushes: [p('d'), p('c'), p('b'), p('a')] });
    expect(titles()).toEqual(['t-d']);
    expect(bar.querySelectorAll('.live-edge')).toHaveLength(2);
    expect(byText('3 more').getAttribute('aria-expanded')).toBe('false');
    byText('Open').click();
    byText('more').click();
    bar.querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!.click();
    expect(sent.slice(-3)).toEqual([{ type: 'liveOpen', id: 'd' }, { type: 'liveLink', id: 'd' }, { type: 'liveDismiss', ids: ['d'] }]);
    expect(titles()).toEqual(['t-d']); // none of them opened it
    bar.querySelector<HTMLElement>('.live-msg')!.click();
    expect(titles()).toEqual(['t-d', 't-c', 't-b', 't-a']);
    expect(bar.querySelector('.live-count')!.textContent).toBe('4 messages');
    // It stays open when the messages change, and the keyboard goes on to the next ✕.
    bar.querySelectorAll<HTMLButtonElement>('button[aria-label="Dismiss"]')[0].focus();
    post({ ...loggedIn, livePushes: [p('c'), p('b'), p('a')] });
    expect(titles()).toEqual(['t-c', 't-b', 't-a']);
    expect((doc.activeElement as HTMLElement).dataset.focus).toBe('close:c');
    byText('Show less').focus();
    byText('Show less').click();
    expect(titles()).toEqual(['t-c']);
    expect(doc.activeElement).toBe(bar.querySelector('.live-more')); // the same switch
    byText('2 more').click();
    byText('Dismiss all').click();
    expect(sent.at(-1)).toEqual({ type: 'liveDismiss', ids: ['c', 'b', 'a'] });
    // Down to one, then several again: closed.
    post({ ...loggedIn, livePushes: [p('e')] });
    post({ ...loggedIn, livePushes: [p('f'), p('e')] });
    expect(titles()).toEqual(['t-f']);
  });

  it('Result has no Resubmit button (Submit to Grader is the one way to submit)', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const sec = doc.querySelector('#sec-result')!;
    expect(sec.querySelector('.score')).not.toBeNull(); // a finished result is shown
    expect(sec.textContent).not.toMatch(/Resubmit/);
    expect(sec.querySelector('.codicon-debug-restart')).toBeNull();
  });

  it('layout A: the score block: a big number, "Your score", the tries and the penalty; the counted submission\'s strip; a rule in the score\'s colour', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const block = doc.querySelector('#sec-current .score-block')!;
    expect(block.classList.contains('score-partial')).toBe(true);
    expect(block.querySelector('.score')!.textContent).toBe('70 / 100');
    expect(block.querySelector('.score small')!.textContent).toBe(' / 100');
    expect(block.querySelector('.score-under')!.textContent).toBe('Your score3 tries-10 AI assist');
    expect(block.querySelector<HTMLElement>('.score')!.dataset.tip).toContain('Best 70 · Latest 40');
    // The strip is the counted submission's (history marks it), one tile per test, with a label for screen readers.
    const strip = block.querySelector<HTMLElement>('.card-strip')!;
    const counted = loggedIn.history.items.find((h) => h.counted)!;
    expect(strip.querySelectorAll('.tile')).toHaveLength(counted.verdicts.length);
    expect(strip.getAttribute('aria-label')).toMatch(/^The submission that counts passed \d+ of \d+ tests$/);
  });

  it('layout A: "On your computer" with one bar per case, above Read problem / Test my code; a click opens the Test view', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, runTests: { summary: { kind: 'done', passed: 2, total: 3 }, running: false, preparing: false, testsOpen: false, marks: ['correct', 'wrong', 'correct'] } });
    const line = doc.querySelector<HTMLButtonElement>('#sec-current .tested-line')!;
    expect(line.textContent).toBe('On your computer2 / 3 passed');
    expect([...line.querySelectorAll('.bars i')].map((i) => i.className)).toEqual(['v-correct', 'v-wrong', 'v-correct']);
    expect(line.nextElementSibling!.classList.contains('loop')).toBe(true);
    line.click();
    expect(sent.at(-1)).toEqual({ type: 'openTests' });
  });

  it('other files for this problem: no notice on the card; the ⋯ menu opens the list', () => {
    const { doc, post } = boot();
    const files = [{ path: 'a/sol.cpp', current: true, how: 'chosen' as const }, { path: 'b/sol_v2.cpp', current: false, how: 'chosen' as const }];
    post({ ...loggedIn, linkedFiles: files, linkedNotice: null });
    expect(doc.querySelector('#sec-current .notice.linked')).toBeNull();
    menuPick(doc, header(doc), 'Other file for this problem');
    expect(doc.querySelector('#sec-current .notice.linked')).not.toBeNull();
  });

  it('layout A result: "Last submit, <when>", the score and how many tests passed, the failing tests by name, Details for the rest', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const sec = doc.querySelector('#sec-result')!;
    expect(sec.querySelector('.result-when')!.textContent).toMatch(/^Last submit, /);
    expect(sec.querySelector('.result-headline')!.textContent).toBe('70 / 1002 of 4 tests passed');
    // Failing tests: number and word, at most three; the rest are counted.
    expect([...sec.querySelectorAll('.why li')].map((li) => li.textContent)).toEqual(['3wrong answer', '4<b>Mystery</b>']); // plain words; an unknown kind: the grader's own word, as text
    const many = Array.from({ length: 6 }, (_, i) => ({ index: i + 1, ok: i === 0, kind: 'wrong', label: `Test ${i + 1} of 6: Wrong Answer` }));
    post({ ...loggedIn, result: { ...loggedIn.result!, verdicts: many } });
    expect([...sec.querySelectorAll('.why li')].map((li) => li.textContent)).toEqual(['2wrong answer', '3wrong answer', '4wrong answer', 'and 2 more in Details']);
    // Details: closed at first; then the tiles, the attempt and the submission's page.
    const d = sec.querySelector<HTMLButtonElement>('.disclosure')!;
    expect(d.getAttribute('aria-expanded')).toBe('false');
    expect(sec.querySelector('.strip')).toBeNull();
    d.click();
    expect(sec.querySelector('.disclosure')!.getAttribute('aria-expanded')).toBe('true');
    expect(sec.querySelectorAll('.strip .tile')).toHaveLength(6);
    expect(sec.querySelector('.result-details')!.textContent).toContain('Try 3');
    expect(sec.querySelector('.result-details')!.textContent).toContain('#2460977');
  });

  it('layout A: Past submissions and All problems are folded by default and show how many there are', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const h = doc.querySelector<HTMLDetailsElement>('#sec-history')!;
    expect(h.open).toBe(false);
    expect(h.querySelector('summary .section-title')!.textContent).toBe('Past submissions');
    expect(h.querySelector('summary .section-count')!.textContent).toBe(String(loggedIn.history.items.length));
    const p = doc.querySelector<HTMLDetailsElement>('#sec-problems')!;
    expect(p.open).toBe(false);
    expect(p.querySelector('summary .section-title')!.textContent).toBe('All problems');
    expect(p.querySelector('summary .section-count')!.textContent).toBe(String(loggedIn.problems.items.length));
  });

  it('a file with no problem: "Which problem is <file> for?", the picker and Find it for me', () => {
    const { doc, sent, post } = boot();
    post({ ...loggedIn, problem: null, notLinked: true });
    const cur = doc.querySelector('#sec-current')!;
    expect(cur.querySelector('.is-for')!.textContent).toBe('Which problem is 00 11 intro.cpp for?');
    [...cur.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === 'Find it for me')!.click();
    expect(sent.at(-1)).toEqual({ type: 'autoDetect' });
    cur.querySelector<HTMLButtonElement>('.combo')!.click();
    expect(doc.activeElement).toBe(doc.querySelector('.picker-search'));
  });

  it('the menu\'s last problem item in every state: "Unlink this file" for a chosen link, "Don\'t match this file" for name matches and suggestions', () => {
    const { doc, sent, post } = boot();
    for (const [source, label] of [
      ['saved', 'Forget the problem'],
      ['filename', 'Forget the problem'],
      ['suggested', 'Forget the problem'],
    ] as const) {
      post({ ...loggedIn, problem: { ...loggedIn.problem!, source, sourceLabel: source } });
      expect(rightClick(doc, header(doc)).at(-1), source).toBe(label);
      expect(item(doc, label)!.dataset.tip, source).toBe("It won't be matched again by its name");
      item(doc, label)!.click();
      expect(sent.at(-1)).toEqual({ type: 'unmapProblem' });
    }
  });

  it('right-click menu: long labels cut in the middle (full label in tooltip and aria-label); text fields keep the normal menu', () => {
    const { dom, doc, post } = boot();
    Object.defineProperty(dom.window, 'innerWidth', { value: 260, configurable: true });
    const name = 'da68_f2_zero_one_subset_sum.cpp';
    post({ ...loggedIn, file: { ...loggedIn.file!, name } });
    rightClick(doc, row(doc, 1));
    const item = [...doc.querySelectorAll<HTMLElement>('.context-menu .menu-item')][0];
    const shown = item.querySelector('.menu-label')!.textContent!;
    expect(shown).toContain('…');
    expect(shown.startsWith('Use for ')).toBe(true);
    expect(shown.endsWith('.cpp')).toBe(true); // the end stays readable
    expect(item.getAttribute('aria-label')).toBe(`Use for ${name}`);
    expect(item.dataset.tip).toContain(`Use for ${name}`);
    // keyboard: arrows move, Escape closes
    const W = dom.window as unknown as typeof globalThis;
    doc.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(doc.activeElement?.getAttribute('aria-label')).toBe('Copy problem name');
    doc.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape' }));
    expect(doc.querySelector('.context-menu')).toBeNull();
    // search box: native menu (not prevented)
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    const ev = new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    doc.querySelector('.picker-search')!.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect(doc.querySelector('.context-menu')).toBeNull();
  });

  it('menu keys: Up with nothing focused goes to the last item; Tab closes the menu and keeps the keyboard on the row', () => {
    const { dom, doc, post } = boot();
    const W = dom.window as unknown as typeof globalThis;
    post(loggedIn);
    const opener = row(doc, 1).querySelector<HTMLButtonElement>('button')!;
    opener.focus();
    rightClick(doc, opener);
    const items = [...doc.querySelectorAll<HTMLElement>('.context-menu .menu-item:not([disabled])')];
    (doc.activeElement as HTMLElement | null)?.blur();
    doc.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(doc.activeElement).toBe(items.at(-1));
    doc.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Tab' }));
    expect(doc.querySelector('.context-menu')).toBeNull();
    expect(doc.activeElement).toBe(opener);
  });

  it('Escape in the problem picker closes it, clears the search and gives the keyboard back to the button', () => {
    const { dom, doc, post } = boot();
    const W = dom.window as unknown as typeof globalThis;
    post(loggedIn);
    doc.querySelector<HTMLButtonElement>('#sec-current .combo')!.click();
    const search = doc.querySelector<HTMLInputElement>('.picker-search')!;
    search.value = 'lab3';
    search.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(doc.querySelector('#sec-current .picker-search')).toBeNull();
    expect(doc.activeElement).toBe(doc.querySelector('#sec-current .combo'));
    expect(search.value).toBe('');
  });

  it('the History "?" says whether the legend is open', () => {
    const { doc, post } = boot();
    post(loggedIn);
    const help = doc.querySelector<HTMLButtonElement>('#sec-history [aria-label="Reading the results"]')!;
    expect(help.getAttribute('aria-expanded')).toBe('false');
    help.click();
    expect(help.getAttribute('aria-expanded')).toBe('true');
  });

  it('History tile tooltips (collapsed strip and expanded details) through the custom tooltip', async () => {
    const { dom, doc, post } = boot();
    const verdicts = [
      { index: 1, ok: true, kind: 'correct', label: 'Test 1 of 3: Correct', group: 1 },
      { index: 2, ok: false, kind: 'wrong', label: 'Test 2 of 3: Wrong Answer', group: 1 },
      { index: 3, ok: false, kind: 'time_limit', label: 'Test 3 of 3: Time Limit Exceed' },
    ];
    const st = { ...loggedIn, history: { ...loggedIn.history, items: [{ ...loggedIn.history.items[0], verdicts }] } };
    post(st);
    const hover = async (el: Element) => {
      el.dispatchEvent(new dom.window.MouseEvent('mouseover', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 350));
      return doc.getElementById('cedt-tooltip')!;
    };
    const tiles = doc.querySelectorAll('#sec-history .mini-strip .mini');
    expect(tiles).toHaveLength(3);
    let tip = await hover(tiles[2]);
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('Test 3 of 3: Time Limit Exceed');
    const group = doc.querySelector('#sec-history .mini-group')!;
    expect(group.getAttribute('data-tip')).toBe('Group 1 of 1: 1/2 passed. Tests in a box are scored together — the box earns the lowest score inside it.');
    // expanded entry: per-test table tiles
    post({
      ...st,
      history: {
        ...st.history,
        expanded: { submissionId: 2460977, loading: false, error: null, detail: { submissionId: 2460977, url: 'u', status: 'done', compilerMessage: null, maxRuntimeMs: 1, peakMemoryKb: 1, hasSource: true, sourceFilename: 'a.cpp', evaluations: [{ index: 1, kind: 'wrong', label: 'Test 1: Wrong Answer', score: 0, timeMs: 1, memoryKb: 1 }] } },
      },
    });
    const evalTile = doc.querySelector('#sec-history .evals .mini')!;
    tip = await hover(evalTile);
    expect(tip.textContent).toBe('Test 1: Wrong Answer');
    for (const t of doc.querySelectorAll('#sec-history .mini')) expect(t.getAttribute('data-tip')).toBeTruthy();
  });

  it('filter narrows the problem list and is remembered (UI state only)', () => {
    const { dom, doc, post, saved } = boot();
    post(loggedIn);
    const f = doc.querySelector<HTMLInputElement>('#sec-problems input[type=search]')!;
    f.value = 'expr';
    f.dispatchEvent(new dom.window.Event('input'));
    expect(doc.querySelectorAll('#sec-problems .problem-row:not([hidden])')).toHaveLength(1);
    expect(saved()).toMatchObject({ filter: 'expr' });
  });

  it('compile error shows the compiler message as text', () => {
    const { doc, post } = boot();
    post({ ...loggedIn, result: { ...loggedIn.result!, points: 0, verdicts: [], compileError: true, compilerMessage: 'a.cpp:1: error: <script>' } });
    expect(doc.querySelector('.compiler pre')!.textContent).toBe('a.cpp:1: error: <script>');
    expect(doc.querySelector('script')).toBeNull();
  });
  it('a compile error with a line in the submitted file offers Go to line beside Open in editor', () => {
    const { doc, post, sent } = boot();
    const buttons = () => [...doc.querySelectorAll<HTMLButtonElement>('.compiler button')].map((b) => b.textContent?.trim());
    post({ ...loggedIn, result: { ...loggedIn.result!, points: 0, verdicts: [], compileError: true, compilerMessage: 'x', errorLine: null } });
    expect(buttons()).toEqual(['Open in editor']);
    post({ ...loggedIn, result: { ...loggedIn.result!, points: 0, verdicts: [], compileError: true, compilerMessage: 'a.cpp:7:3: error: x', errorLine: 7 } });
    expect(buttons()).toEqual(['Go to line 7', 'Open in editor']);
    [...doc.querySelectorAll<HTMLButtonElement>('.compiler button')][0].click();
    expect(sent.at(-1)).toEqual({ type: 'goToCompileError' });
  });
  describe('crash report card', () => {
    const report = 'Extension: 1.0.1\nWhere: command submit\nTypeError: <img src=x onerror=alert(1)>';

    it('shows the exact report as text, and takes no focus', () => {
      const { post, doc } = boot();
      post({ ...loggedIn, crash: { id: 4, report } });
      const box = doc.querySelector('.crash') as HTMLElement;
      expect(box.hidden).toBe(false);
      expect(box.querySelector('pre')?.textContent).toBe(report);
      expect(box.querySelector('img')).toBeNull();
      expect(box.contains(doc.activeElement)).toBe(false);
    });

    it('sends the choice for this card', () => {
      const { post, doc, sent } = boot();
      post({ ...loggedIn, crash: { id: 4, report } });
      const buttons = [...doc.querySelectorAll<HTMLButtonElement>('.crash button')];
      expect(buttons.map((b) => b.textContent)).toEqual(['Report on GitHub', 'Not now']);
      buttons[0].click();
      buttons[1].click();
      expect(sent).toContainEqual({ type: 'crashAction', id: 4, action: 'open' });
      expect(sent).toContainEqual({ type: 'crashAction', id: 4, action: 'dismiss' });
    });

    it('sits apart from an inline question, and goes away', () => {
      const { post, doc } = boot();
      const prompt = { id: 1, text: 'Submit?', detail: null, tone: 'info' as const, buttons: [{ id: 'y', label: 'Yes' }], near: null };
      post({ ...loggedIn, prompt, crash: { id: 4, report } });
      expect((doc.querySelector('.prompt') as HTMLElement).hidden).toBe(false);
      expect((doc.querySelector('.crash') as HTMLElement).hidden).toBe(false);
      expect(doc.querySelector('.prompt .crash-report')).toBeNull();
      post({ ...loggedIn, prompt, crash: null });
      expect((doc.querySelector('.crash') as HTMLElement).hidden).toBe(true);
      expect((doc.querySelector('.prompt') as HTMLElement).hidden).toBe(false);
    });

    it('reports a script error to the host', () => {
      const { dom, sent } = boot();
      const err = new TypeError('boom');
      dom.window.dispatchEvent(new dom.window.ErrorEvent('error', { message: 'Uncaught TypeError: boom', error: err }));
      expect(sent).toContainEqual({ type: 'webviewError', message: 'Uncaught TypeError: boom', stack: err.stack ?? '' });
    });
  });

  describe('celebration and trophies', () => {
    const full: ViewState = {
      ...loggedIn,
      result: { ...loggedIn.result!, points: 100, verdicts: loggedIn.result!.verdicts.map((v) => ({ ...v, ok: true, kind: 'correct' })), improvement: null },
    };
    const party = (id: number, extra: object = {}) => ({ id, problemId: 1360, submissionId: 2460977, problemName: '00_Intro_11', streak: 3, topic: { name: 'ComProg', solved: 5, total: 5 }, at: Date.now(), ...extra });
    const trophies = { firsts: 12, streak: 3, best: 5, wholeTopics: 0, topics: [{ name: 'ComProg', solved: 5, total: 5 }, { name: '<b>Graph</b>', solved: 1, total: 4 }] };
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const reduce = (dom: JSDOM) => Object.assign(dom.window, { matchMedia: (q: string) => ({ matches: q.includes('reduce') }) });

    it('an older celebration coming back after a replay does not play again', () => {
      const { doc, post } = boot();
      post({ ...full, celebrate: party(5) });
      expect(doc.querySelector('.fun-play')).not.toBeNull();
      post({ ...full, celebrate: party(4) });
      expect(doc.querySelector('.fun-play')).toBeNull();
      expect(doc.querySelector('#sec-result .fun-ribbon')).not.toBeNull();
    });

    it('plays once per id: ring, confetti, ribbon, then the trophy toast; later renders keep only the ring and the ribbon', async () => {
      const { doc, post, saved } = boot();
      post({ ...full, celebrate: party(1) });
      const row = doc.querySelector('#sec-result .result-headline')!;
      expect(row.classList.contains('fun-play')).toBe(true);
      expect(row.querySelector('.fun-ring')).not.toBeNull();
      expect(row.querySelector('.fun-ribbon')!.textContent).toBe('First 100!');
      expect(doc.querySelectorAll('#sec-result .fun-confetti i')).toHaveLength(56);
      expect(doc.querySelector('.fun-toast')).toBeNull(); // comes after the ribbon
      expect((saved() as { celebrated: number }).celebrated).toBe(1);
      // A re-render (legend opened, history arrived…) doesn't play it again.
      post({ ...full, celebrate: party(1), history: { ...full.history, loading: true } });
      post({ ...full, celebrate: party(1), result: { ...full.result!, improvement: 'Counted score improved: 70 → 100.' } });
      const again = doc.querySelector('#sec-result .result-headline')!;
      expect(again.classList.contains('fun-play')).toBe(false);
      expect(again.querySelector('.fun-ribbon')).not.toBeNull();
      // Another submission's card has none.
      post({ ...full, celebrate: party(1), result: { ...full.result!, submissionId: 5 } });
      expect(doc.querySelector('#sec-result .fun-ribbon')).toBeNull();
    });

    it('a stale celebration (the panel opened much later) and a compile error never play', () => {
      const { doc, post } = boot();
      post({ ...full, celebrate: party(2, { at: Date.now() - 120_000 }) });
      expect(doc.querySelector('#sec-result .fun-play')).toBeNull();
      expect(doc.querySelector('#sec-result .fun-ribbon')).not.toBeNull();
      post({ ...full, celebrate: party(3), result: { ...full.result!, compileError: true, verdicts: [], compilerMessage: 'e' } });
      expect(doc.querySelector('#sec-result .fun-ribbon')).toBeNull();
    });

    it('reduced motion: no animation and no confetti; the toast says it all, as a status, with a labelled close button', async () => {
      const { dom, doc, post } = boot('th');
      reduce(dom);
      post({ ...full, celebrate: party(4) });
      expect(doc.querySelector('#sec-result .fun-play')).toBeNull();
      expect(doc.querySelector('.fun-confetti')).toBeNull();
      await wait(5);
      const toast = doc.querySelector('.fun-toast')!;
      expect(toast.getAttribute('role')).toBe('status');
      expect(toast.textContent).toContain('ปลดล็อกถ้วยรางวัลใหม่');
      expect(toast.textContent).toContain('ได้ 100 ครั้งแรก · 00_Intro_11');
      expect(toast.textContent).toContain('ทำโจทย์ต่อเนื่อง 3 วัน · ComProg: ผ่านแล้ว 5 จาก 5 ข้อ');
      const close = toast.querySelector<HTMLButtonElement>('button')!;
      expect(close.getAttribute('aria-label')).toBe('ปิด');
      expect(close.dataset.tip).toBe('ปิด');
      close.click();
      expect(doc.querySelector('.fun-toast')).toBeNull();
    });

    it('VS Code\'s reduce-motion setting alone also stops the animation', () => {
      const { doc, post } = boot();
      doc.body.classList.add('vscode-reduce-motion');
      post({ ...full, celebrate: party(9) });
      expect(doc.querySelector('#sec-result .fun-play')).toBeNull();
      expect(doc.querySelector('.fun-confetti')).toBeNull();
    });

    it('the Trophies section: collapsed by default, shown only with the fun extras on, opened by Show Trophies', () => {
      const { dom, doc, post } = boot();
      const sec = () => doc.querySelector<HTMLDetailsElement>('#sec-trophies')!;
      const sections = { sections: ['account', 'current', 'result', 'history', 'trophies', 'problems'] as ViewState['layout']['sections'], compact: false, look: PLAIN_LOOK };
      post({ ...loggedIn, layout: sections, trophies: null });
      expect(sec().hidden).toBe(true);
      post({ ...loggedIn, layout: sections, trophies });
      expect(sec().hidden).toBe(false);
      expect(sec().open).toBe(false);
      expect([...sec().querySelectorAll('.fun-tile b')].map((b) => b.textContent)).toEqual(['12', '3', '0']);
      expect(sec().querySelector('.fun-tile.locked')!.textContent).toContain('whole topics');
      expect(sec().textContent).toContain('day streak · best 5');
      expect(sec().querySelectorAll('.fun-topic')).toHaveLength(2);
      expect([...sec().querySelectorAll('.fun-topic .ellipsis')].map((e) => e.textContent)).toEqual(['ComProg', '<b>Graph</b>']); // text, never HTML
      expect(sec().querySelector('b b')).toBeNull();
      expect([...sec().querySelectorAll<HTMLElement>('.fun-topic .bar i')].map((i) => i.style.width)).toEqual(['100%', '25%']);
      dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { type: 'focus', target: 'trophies' } }));
      expect(sec().open).toBe(true);
      post({ ...loggedIn, layout: sections, trophies: { ...trophies, topics: [] } });
      expect(sec().textContent).toContain('Progress per topic appears');
    });
  });
});
describe('panel look', () => {
  it('the body classes and the frost opacity follow the state; plain removes them', () => {
    const { doc, post } = boot();
    const base = { sections: ['current'] as ViewState['layout']['sections'], compact: false };
    post({ ...loggedIn, layout: { ...base, look: { on: true, frost: true, frostOpacity: 65 } } });
    expect(doc.body.classList.contains('fx')).toBe(true);
    expect(doc.body.classList.contains('fx-frost')).toBe(true);
    expect(doc.documentElement.style.getPropertyValue('--glass-opacity')).toBe('65%');
    post({ ...loggedIn, layout: { ...base, look: { on: true, frost: false, frostOpacity: 80 } } });
    expect(doc.body.classList.contains('fx')).toBe(true);
    expect(doc.body.classList.contains('fx-frost')).toBe(false);
    post({ ...loggedIn, layout: { ...base, look: PLAIN_LOOK } });
    expect(doc.body.classList.contains('fx')).toBe(false);
  });
});

