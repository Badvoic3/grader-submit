/**
 * Sidebar webview. The Result section (layout A): the latest submission for the active file as a sentence: when,
 * the score and how many tests passed, the first failing tests by name, and Details (the tiles, the legend, the
 * attempt and its page on the grader). No section header; nothing shows until there is a result. Grader text goes in
 * through textContent / attributes only (see main.ts).
 */
import '../lang'; // first: the display language is set before any element is built
import { G, W } from '../../src/shared/strings';
import { scoreText } from '../../src/grader/score';
import { resultWord } from '../../src/grader/verdictWords';
import { el, icon } from '../dom';
import type { ResultView, ViewState } from '../../src/shared/messages';
import { celebrateOn, celebrationFor } from './celebrate';
import { sCurrent } from './current';
import { activeRawSum, button, exact, hooks, relative, scoreClass, section, send } from './shared';
import { legend, legendButton, legendOpen, plainComment, verdictStrip } from './verdicts';

export const sResult = section('result', W.sectionResult);
/** The failing tests named under the score; the rest are in Details. */
export const FAILS_SHOWN = 3;
export let resultDetailsOpen = false;

/** When the shown submission was made (from the history; null while unknown). */
function submittedAt(s: ViewState, r: ResultView): string | null {
  return s.history.items.find((h) => h.submissionId === r.submissionId)?.submittedAt ?? null;
}
/** A failing test's word: ours for the kinds we know, else the grader's own label without "Test n of m: ". */
function failWord(v: ResultView['verdicts'][number]): string {
  return W.plainVerdict[v.kind] ?? (G.verdict[v.kind] ? resultWord(v.kind) : v.label.replace(/^[^:]*:\s*/, ''));
}
export const resultKey = (s: ViewState): unknown => (s.result ? submittedAt(s, s.result) : null);

export function renderResult(s: ViewState): void {
  const b = sResult.body;
  b.replaceChildren();
  sResult.details.open = true; // no header to fold it with
  const r = s.result;
  sResult.details.classList.toggle('empty', !r || (!!s.submit.call && s.submit.call.endedAt === null && !sCurrent.details.hidden));
  if (!r) return;

  const waiting = r.phase === 'submitting' || r.phase === 'grading';
  // The Submit button says it, while it is on screen.
  if (waiting && s.submit.call && !sCurrent.details.hidden) return;
  const at = submittedAt(s, r);
  b.append(el('div', { class: 'small muted result-when', title: at ? exact(at) : undefined }, at ? W.lastSubmitAgo(relative(at)) : W.lastSubmit));
  if (waiting) {
    b.append(el('div', { class: 'row status' }, icon('loading', 'codicon-modifier-spin'), ' ', r.message ?? W.grading));
  }
  if (r.phase === 'done' || ((r.phase === 'timeout' || r.phase === 'error') && r.verdicts.length)) {
    const st = scoreText(r.points, activeRawSum());
    const passed = r.verdicts.filter((v) => v.ok).length;
    const headline = el('div', { class: 'result-headline' },
      el('span', { class: `score code ${r.compileError ? 'score-zero' : scoreClass(r.points, activeRawSum())}`, title: r.compileError ? undefined : (st.tip ?? undefined) },
        r.compileError ? W.compilationError : r.points !== null ? st.text : (r.message ?? W.graded)),
      !r.compileError && r.verdicts.length ? el('span', { class: 'small' }, W.testsPassed(passed, r.verdicts.length)) : null,
    );
    b.append(headline);
    const party = celebrationFor(s, r);
    if (party) celebrateOn(headline, b, party);
    if (r.improvement) b.append(el('p', { class: 'improvement small' }, icon('arrow-up'), ' ', r.improvement));
    const failed = r.verdicts.filter((v) => !v.ok);
    if (failed.length) {
      b.append(el('ul', { class: 'why' },
        ...failed.slice(0, FAILS_SHOWN).map((v) => el('li', { class: `v-text-${v.kind}`, title: v.label },
          el('span', { class: 'n code' }, String(v.index)),
          el('span', {}, failWord(v)),
        )),
        failed.length > FAILS_SHOWN ? el('li', { class: 'muted' }, el('span', { class: 'n' }), el('span', {}, W.andMore(failed.length - FAILS_SHOWN))) : null,
      ));
    } else if (!r.verdicts.length && r.comment && !r.compileError) b.append(plainComment(r.comment));
  }
  if (r.compileError) {
    b.append(
      el('details', { class: 'compiler', open: true },
        el('summary', {}, W.compilerMessage),
        el('pre', {}, r.compilerMessage || W.empty),
        el('div', { class: 'row gap' },
          r.errorLine ? button([icon('go-to-file'), ' ', W.goToLine(r.errorLine)], () => send({ type: 'goToCompileError' })) : null,
          button([icon('go-to-file'), ' ', W.openInEditor], () => send({ type: 'showCompilerMessage' })),
        ),
      ),
    );
  }
  if (r.phase === 'timeout' || r.phase === 'error') {
    b.append(el('div', { class: r.phase === 'error' ? 'error' : 'notice' }, icon(r.phase === 'error' ? 'error' : 'clock'), ' ', r.message ?? ''));
  }
  // Details: every test as a tile (with the legend), the attempt number and the submission's page.
  if (r.verdicts.length || r.submissionId) {
    b.append(el('button', {
      class: 'disclosure link small', type: 'button', 'aria-expanded': String(resultDetailsOpen),
      onclick: () => { resultDetailsOpen = !resultDetailsOpen; hooks.forceRender(); },
    }, icon(resultDetailsOpen ? 'chevron-down' : 'chevron-right'), W.details));
  }
  if (resultDetailsOpen) {
    const box = el('div', { class: 'result-details' },
      el('div', { class: 'row result-head small' },
        r.number !== null ? el('span', { class: 'muted' }, W.attempt(r.number)) : null,
        r.submissionId
          ? el('button', { class: 'link', type: 'button', title: W.openOnTheGraderWebsite, onclick: () => send({ type: 'openSubmission', submissionId: r.submissionId! }) }, `#${r.submissionId}`, icon('link-external'))
          : null,
        el('span', { class: 'grow' }),
        r.verdicts.length ? legendButton('result') : null,
      ),
    );
    if (legendOpen === 'result' && r.verdicts.length) box.append(legend());
    if (r.verdicts.length) box.append(verdictStrip(r.verdicts));
    b.append(box);
  }
}
