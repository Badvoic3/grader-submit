/** Sidebar webview. The bars above the sections: connection banner, inline question, crash report. Grader text goes in through textContent / attributes only (see main.ts). */
import '../lang'; // first: the display language is set before any element is built
import { W } from '../../src/shared/strings';
import { appendChildren, el, icon } from '../dom';
import type { LivePushView, ViewState } from '../../src/shared/messages';
import { sCurrent } from './current';
import { button, iconButton, send, troubleshootingLink } from './shared';

export const banner = el('div', { class: 'banner', role: 'alert', hidden: true });
export const promptBar = el('div', { class: 'prompt', role: 'status', hidden: true });
export const crashBar = el('div', { class: 'crash', role: 'status', hidden: true });
/** A tutor's unread pushes (tutoring server only): the newest in front, the others stacked behind it. */
export const liveBar = el('div', { class: 'live', role: 'status', hidden: true });
let livePushes: LivePushView[] = [];
let liveOpened = false;

/** Anywhere on the stack opens it, except its buttons and links. */
liveBar.addEventListener('click', (e) => {
  if (liveOpened || livePushes.length < 2 || (e.target as Element).closest('button, a')) return;
  openLive(true);
});
function openLive(open: boolean): void {
  liveOpened = open;
  drawLive(open);
}

/** Titles and messages are the server's text: textContent only. */
function liveCard(p: LivePushView, more: number): HTMLElement {
  const title = p.title || p.problemName || '';
  const pageTip = (host: string | null) => (host ? W.liveOpenOtherTip(host) : W.liveOpenLinkTip);
  const openTip = p.kind === 'problem' ? W.liveOpenProblemTip(p.problemName ?? title) : pageTip(p.host);
  const link = p.link;
  const close = iconButton('close', W.liveDismiss, () => send({ type: 'liveDismiss', ids: [p.id] }));
  close.dataset.focus = `close:${p.id}`;
  const open = p.kind === 'note' ? null : button(W.liveOpen, () => send({ type: 'liveOpen', id: p.id }), { kind: 'primary', title: openTip });
  if (open) open.dataset.focus = `open:${p.id}`;
  return el('div', { class: 'live-card' },
    el('div', { class: 'live-row' },
      icon('mortar-board'),
      el('span', { class: 'live-text' }, el('span', { class: 'live-from' }, W.liveFrom), title ? el('span', { class: 'live-title' }, title) : null),
      open,
      close),
    p.message ? el('div', { class: 'live-msg' }, p.message) : null,
    link ? el('div', { class: 'live-msg' },
      el('button', { class: 'link', type: 'button', title: pageTip(link.host), 'data-focus': `link:${p.id}`, onclick: () => send({ type: 'liveLink', id: p.id }) }, link.title || W.liveLink, icon('link-external'))) : null,
    more ? el('button', { class: 'link live-more', type: 'button', title: W.liveMoreTip(more + 1), 'aria-expanded': 'false', 'data-focus': 'stack', onclick: () => openLive(true) }, W.liveMore(more), icon('chevron-down')) : null,
  );
}

function drawLive(opening = false): void {
  const n = livePushes.length;
  if (n < 2) liveOpened = false;
  const focused = liveBar.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.focus : undefined;
  const scroll = liveBar.querySelector('.live-list')?.scrollTop ?? 0;
  liveBar.hidden = n === 0;
  liveBar.classList.toggle('stack', n > 1 && !liveOpened);
  liveBar.classList.toggle('open', liveOpened);
  liveBar.classList.toggle('opening', opening);
  liveBar.replaceChildren();
  if (!n) return;
  if (liveOpened) {
    const list = el('div', { class: 'live-list' }, ...livePushes.map((p, i) => {
      const card = liveCard(p, 0);
      card.style.setProperty('--i', String(Math.min(i, 6)));
      return card;
    }));
    const ids = livePushes.map((p) => p.id);
    appendChildren(liveBar, [
      el('div', { class: 'live-head' },
        el('span', { class: 'live-count' }, W.liveCount(n)),
        el('button', { class: 'link', type: 'button', 'aria-expanded': 'true', 'data-focus': 'stack', onclick: () => openLive(false) }, W.liveLess),
        el('button', { class: 'link', type: 'button', 'data-focus': 'all', onclick: () => send({ type: 'liveDismiss', ids }) }, W.liveDismissAll)),
      list,
    ]);
    list.scrollTop = scroll;
  } else {
    liveBar.append(liveCard(livePushes[0], n - 1));
    for (let i = 1; i < Math.min(n, 3); i++) liveBar.append(el('div', { class: `live-edge e${i}`, 'aria-hidden': 'true' }));
  }
  if (focused === undefined) return;
  // The same button again; the message it belonged to is gone: the next one's ✕.
  const all = [...liveBar.querySelectorAll<HTMLElement>('[data-focus]')];
  (all.find((x) => x.dataset.focus === focused) ?? all.find((x) => x.dataset.focus?.startsWith('close:')))?.focus();
}

export function renderLive(s: ViewState): void {
  livePushes = s.livePushes ?? [];
  drawLive();
}

/** A question about submitting goes right above the Submit button (when Current problem is shown). */
export function promptNearSubmit(s: ViewState): boolean {
  return s.prompt?.near === 'submit' && !sCurrent.details.hidden;
}

/** The contents of an inline question: text, detail, plain buttons. */
export function fillPrompt(box: HTMLElement, q: NonNullable<ViewState['prompt']>): void {
  box.className = `prompt notice${q.tone === 'warn' ? ' warn' : ''}`;
  appendChildren(box, [
    el('div', { class: 'row' }, icon(q.tone === 'warn' ? 'warning' : 'info'), el('span', { class: 'grow' }, q.text)),
    q.detail ? el('p', { class: 'small muted' }, q.detail) : null,
    el('div', { class: 'row gap' }, ...q.buttons.map((b) => button(b.label, () => send({ type: 'promptAnswer', id: q.id, button: b.id }), { kind: b.primary ? 'primary' : 'secondary' }))),
  ]);
}

/** Inline question with plain buttons (instead of a modal dialog), under the banner. */
export function renderPrompt(s: ViewState): void {
  const q = promptNearSubmit(s) ? null : s.prompt;
  promptBar.hidden = !q;
  promptBar.replaceChildren();
  if (q) fillPrompt(promptBar, q);
}

/** A bug was caught: the exact report, and the choice to open it on GitHub. Its own card, so it never cancels an open question. */
export function renderCrash(s: ViewState): void {
  const c = s.crash;
  crashBar.hidden = !c;
  crashBar.replaceChildren();
  if (!c) return;
  appendChildren(crashBar, [
    el('div', { class: 'row' }, icon('warning'), el('strong', { class: 'grow' }, W.crashTitle)),
    el('p', { class: 'small' }, W.crashNote),
    el('pre', { class: 'crash-report', tabindex: '0', 'aria-label': W.crashReportLabel }, c.report),
    el('div', { class: 'row gap' },
      button(W.crashReport, () => send({ type: 'crashAction', id: c.id, action: 'open' }), { kind: 'primary' }),
      button(W.notNow, () => send({ type: 'crashAction', id: c.id, action: 'dismiss' })),
    ),
  ]);
}

/** The question shown above Submit that was last scrolled into view (only new ones are). */
export let revealedPrompt: number | null = null;
export const setRevealedPrompt = (v: number | null) => { revealedPrompt = v; };

/** One banner for connection problems, with Retry (or Log in). Cached data stays visible below it. */
export function renderBanner(s: ViewState): void {
  const c = s.connection;
  banner.hidden = !c;
  banner.replaceChildren();
  if (!c) return;
  banner.className = `banner banner-${c.kind}`;
  appendChildren(banner, [
    el('div', { class: 'row' },
      icon(c.kind === 'session' ? 'account' : c.kind === 'offline' ? 'debug-disconnect' : 'warning'),
      el('strong', { class: 'grow' }, c.title),
      button(c.action === 'login' ? [icon('sign-in'), ' ', W.logIn] : [icon('refresh'), ' ', W.retry], () => send({ type: 'retry' }), { kind: 'primary' }),
    ),
    el('p', {}, c.message),
    (s.problems.loaded || s.history.items.length > 0) && el('p', { class: 'small muted' }, W.showingSavedData),
    el('div', { class: 'row' }, troubleshootingLink()),
  ]);
}
