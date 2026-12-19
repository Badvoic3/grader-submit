/**
 * Sidebar webview. The Submit button. While a submit runs it says in a sentence what is happening to the code,
 * with a slow fill and the time; then how it ended (green, or red when it got lost) for a moment, then Submit again. It stays one button of one size: the old colour fades
 * and the words change in place. The fill and timer follow React Bits' "Call Chip" (the idea only: own code).
 */
import '../lang'; // first: the display language is set before any element is built
import { W } from '../../src/shared/strings';
import type { ViewState } from '../../src/shared/messages';
import { el, icon } from '../dom';
import { hooks, send } from './shared';

/** How long the end stays on the button. */
const DONE_MS = 2500;
const FAILED_MS = 4000;
/** Each sentence stays at least this long: a quick grader would flash three of them past. */
const READ_MS = 700;

type Look = 'idle' | 'sending' | 'judging' | 'done' | 'failed';
/** The last change of look. The panel may redraw mid-way: the change then goes on from where it was. */
let now: Look | null = null;
let was: Look | null = null;
let nowStep: NonNullable<ViewState['submit']['call']>['step'] | null = null;
let since = 0;
let ticking: ReturnType<typeof setInterval> | null = null;
let back: ReturnType<typeof setTimeout> | null = null;

const FACE: Record<Look, string> = {
  idle: 'var(--vscode-button-background)',
  sending: 'color-mix(in srgb, var(--vscode-button-background) 55%, var(--panel-bg))',
  judging: 'color-mix(in srgb, var(--vscode-button-background) 55%, var(--panel-bg))',
  done: 'color-mix(in srgb, var(--vscode-charts-green) 24%, var(--panel-bg))',
  failed: 'color-mix(in srgb, var(--vscode-charts-red) 24%, var(--panel-bg))',
};
const time = (ms: number) => W.seconds((Math.max(0, ms) / 1000).toFixed(1));

export function submitButton(sub: ViewState['submit'], result: ViewState['result'], tip: string | undefined): HTMLButtonElement {
  if (ticking) clearInterval(ticking);
  if (back) clearTimeout(back);
  ticking = back = null;
  const c = sub.call ?? null;
  const left = c && c.endedAt !== null ? c.endedAt + (c.ok ? DONE_MS : FAILED_MS) - Date.now() : 0;
  let look: Look = !c || (c.endedAt !== null && left <= 0) ? 'idle' : c.endedAt !== null ? (c.ok ? 'done' : 'failed') : c.step === 'send' ? 'sending' : 'judging';
  let step = c && look !== 'idle' ? c.step : null;
  const unread = since + READ_MS - Date.now();
  if (c && unread > 0 && (now === 'sending' || now === 'judging') && (look !== now || step !== nowStep)) {
    back = setTimeout(() => hooks.forceRender(), unread);
    look = now;
    step = nowStep;
  }
  if (look !== now || step !== nowStep) {
    was = now;
    now = look;
    nowStep = step;
    since = Date.now();
  }
  const tests = result?.verdicts ?? [];
  const [name, words] = {
    idle: sub.busy ? ['loading', W.grading] : ['cloud-upload', sub.label],
    sending: ['cloud-upload', W.callSend(c?.file ?? '')],
    judging: ['loading', W.callStep[step && step !== 'send' ? step : 'working']],
    done: ['check', result?.compileError ? W.callNotCompiled : tests.length ? W.testsPassed(tests.filter((v) => v.ok).length, tests.length) : W.callDone],
    failed: ['error', c?.step === 'send' ? W.callNotSent : W.callLost],
  }[look];
  const running = look === 'sending' || look === 'judging';
  // From step to step the colour stays: only the words change.
  const fade = was && FACE[was] !== FACE[look] ? el('span', { class: 'submit-was', 'aria-hidden': 'true' }) : null;
  fade?.style.setProperty('--was', FACE[was!]);
  const fill = running ? el('span', { class: 'submit-fill', 'aria-hidden': 'true' }) : null;
  if (fill) fill.style.animationDelay = `${c!.startedAt - Date.now()}ms`;
  const timer = c && look !== 'idle' ? el('span', { class: 'submit-time', 'aria-hidden': 'true' }, time((c.endedAt ?? Date.now()) - c.startedAt)) : null;
  const b = el('button', { class: `btn big submit ${look}`, type: 'button', id: 'submit-btn', disabled: !sub.enabled, title: look === 'idle' ? tip : undefined, onclick: () => send({ type: 'submit' }), 'aria-describedby': sub.reason ? 'submit-reason' : undefined },
    fill, fade,
    el('span', { class: `submit-words${was ? ' swap' : ''}` }, icon(name, name === 'loading' ? 'codicon-modifier-spin' : ''), el('span', { class: 'submit-text' }, words)),
    timer,
  );
  b.style.setProperty('--since', `${since - Date.now()}ms`);
  if (running) ticking = setInterval(() => void (timer!.textContent = time(Date.now() - c!.startedAt)), 100);
  if (!running && look !== 'idle') back = setTimeout(() => hooks.forceRender(), left);
  return b;
}
