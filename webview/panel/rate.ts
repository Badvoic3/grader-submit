/**
 * Sidebar webview. "How hard was it?" below Submit (tutoring server only): five stars that rise in a wave up to the
 * pointer with a word above it, and pop when clicked. After React Bits' "Peek Rating" (the idea only: own code).
 */
import '../lang'; // first: the display language is set before any element is built
import { W } from '../../src/shared/strings';
import { el } from '../dom';
import { iconButton, send } from './shared';

const POP_MS = 400;
/** The star clicked last: the answer redraws the row, and the pop plays on the new one. */
let popped: { id: number; n: number; at: number } | null = null;

const SVG = 'http://www.w3.org/2000/svg';
function star(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M12 4l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z');
  svg.append(path);
  return svg;
}

const wordFor = (n: number) => W.rateWords[n as 1 | 2 | 3 | 4 | 5];

export function rateRow(submissionId: number, value: number | null): HTMLElement {
  const tip = el('span', { class: 'rate-tip', 'aria-hidden': 'true' });
  const stars = ([1, 2, 3, 4, 5] as const).map((n) => {
    const word = W.rateWords[n];
    const b = el('button', {
      class: 'rate-star', type: 'button', role: 'radio', 'aria-checked': String(value === n), 'aria-label': W.rateStar(n, word), 'data-focus': `rate-${n}`,
      onclick: () => {
        popped = { id: submissionId, n, at: Date.now() };
        send({ type: 'rate', submissionId, value: n });
      },
    });
    b.append(star());
    b.tabIndex = n === (value ?? 1) ? 0 : -1;
    b.addEventListener('pointerenter', () => peek(n));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) peek(n); });
    if (popped && popped.id === submissionId && popped.n === n && value === n && Date.now() - popped.at < POP_MS) b.classList.add('pop');
    return b;
  });
  /** Light the stars up to n and lift them, the nearest most; null: back to the answer. */
  const peek = (n: number | null) => {
    const upTo = n ?? value ?? 0;
    stars.forEach((b, i) => {
      b.classList.toggle('lit', i < upTo);
      b.classList.toggle('at', n === i + 1);
      b.style.setProperty('--lift', n !== null && i < n ? String(Math.max(0.15, 1 - (n - 1 - i) * 0.35)) : '0');
    });
    tip.textContent = n === null ? '' : wordFor(n);
    tip.classList.toggle('on', n !== null);
    if (n !== null) tip.style.setProperty('--at', String(n - 0.5));
  };
  const group = el('div', { class: 'rate-stars', role: 'radiogroup', 'aria-label': W.rateQ }, ...stars, tip);
  group.addEventListener('pointerleave', () => peek(null));
  group.addEventListener('focusout', () => peek(null));
  // The arrows only look: each answer is sent, so Enter or Space picks.
  group.addEventListener('keydown', (e) => {
    const i = stars.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, Home: 0, End: 4 }[e.key];
    if (i < 0 || to === undefined || !stars[to]) return;
    e.preventDefault();
    stars.forEach((b, k) => (b.tabIndex = k === to ? 0 : -1));
    stars[to].focus();
    peek(to + 1);
  });
  peek(null);
  // Answered: only the stars are left.
  return el('div', { class: 'rate' },
    value === null ? el('span', { class: 'small muted rate-word' }, W.rateQ) : null,
    group,
    value === null ? iconButton('close', W.rateClose, () => send({ type: 'rate', submissionId, value: 0 })) : null,
  );
}
