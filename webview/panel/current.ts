/** Sidebar webview. The Current problem section: problem picker, header icons, score card, folder roles, Run tests row, Submit. Grader text goes in through textContent / attributes only (see main.ts). */
import '../lang'; // first: the display language is set before any element is built
import { HOW_LINKED, W, W_SOURCE } from '../../src/shared/strings';
import { scoreText } from '../../src/grader/score';
import { appendChildren, el, icon } from '../dom';
import { pillElement } from '../runSummary';
import { matches } from '../filters';
import type { ScoreView, ViewState } from '../../src/shared/messages';
import { fillPrompt, promptNearSubmit } from './bars';
import { problemRow } from './problems';
import { verdictTile } from './verdicts';
import { type MenuEntry, button, fmt, hooks, outOf, scoreClass, section, send, state, titleParts, ui, withContextMenu } from './shared';

export const pickerSearch = el('input', { type: 'search', class: 'picker-search', placeholder: W.searchPlaceholder, 'aria-label': W.searchProblems, spellcheck: 'false' });
export const pickerList = el('div', { class: 'picker-list', role: 'listbox' });
// One persistent container: typing only re-renders the list, never moves the search box.
export const pickerBox = el('div', { class: 'picker' }, pickerSearch, pickerList);
export let pickerOpen = false;
export const setPickerOpen = (v: boolean) => { pickerOpen = v; };

export const sCurrent = section('current', W.sectionCurrent);
export function openPicker(): void {
  pickerOpen = true;
  if (state && !state.problems.loaded && !state.problems.loading) send({ type: 'refreshProblems' });
  ui.collapsed.current = false;
  sCurrent.details.open = true;
  hooks.render();
  pickerSearch.focus();
}

export function closePicker(refocus = false): void {
  pickerOpen = false;
  hooks.render();
  // The search box is gone: the keyboard goes back to the button that opened the list.
  if (refocus) (sCurrent.body.querySelector<HTMLElement>('.combo') ?? sCurrent.body.querySelector<HTMLElement>('button'))?.focus();
}

export function renderPickerList(s: ViewState): void {
  const q = pickerSearch.value.trim().toLowerCase();
  const hits = s.problems.items.filter((p) => matches(p, q));
  pickerList.replaceChildren();
  if (!s.problems.loaded) {
    appendChildren(pickerList, [
      el('div', { class: 'muted pad' }, s.problems.loading ? W.loadingProblems : W.problemListNotLoaded),
      !s.problems.loading && button(W.loadProblems, () => send({ type: 'refreshProblems' })),
    ]);
  } else if (hits.length === 0) {
    pickerList.append(el('div', { class: 'muted pad' }, W.noMatchingProblems));
  } else {
    const top = !q ? (s.matching.ambiguous ?? s.matching.suggestions) : [];
    if (top.length) {
      pickerList.append(el('div', { class: 'picker-group muted small' }, s.matching.ambiguous ? W.matchesForThisFile : W.suggestedForThisFile));
      for (const p of top) pickerList.append(problemRow(p, s, 'picker'));
      pickerList.append(el('div', { class: 'picker-group muted small' }, W.allProblems));
    }
    for (const p of hits) pickerList.append(problemRow(p, s, 'picker'));
  }
}

/**
 * The score block: the counted score as one big number (the editor's font), "Your score" and the tries under it,
 * and the counted submission's verdicts as a strip, all beside a thin rule in the score's colour. Best, latest and
 * where penalties came from are in the number's tooltip.
 */
export function scoreBlock(s: ViewState, sc: ScoreView): HTMLElement {
  const t = scoreText(sc.counted, sc.rawSum);
  const cls = scoreClass(sc.counted, sc.rawSum, outOf(sc));
  const tip = sc.counted === null
    ? W.notAttemptedYet
    : [
        t.tip ?? W.scorePillTip(fmt(sc.counted), outOf(sc) !== null ? fmt(outOf(sc)) : null, sc.penaltyLabel, sc.attempts),
        `${W.best} ${fmt(sc.best)} · ${W.latest} ${fmt(sc.latest)}`,
        sc.rawSum ? W.rawSumScoring : null,
        sc.source === 'problem-list' ? W.penaltiesFromListTip : null,
      ].filter(Boolean).join('\n');
  // "71 / 100": the "/ 100" smaller; a raw-sum score is one number.
  const [main, rest] = sc.counted === null ? [fmt(null), ''] : t.text.split(/(?= \/ )/);
  const counted = s.history.items.find((h) => h.counted && !h.compileError && h.verdicts.length);
  const block = el('div', { class: `score-block ${cls}` },
    el('div', { class: `score ${cls}`, title: tip }, main, rest ? el('small', {}, rest) : null),
    el('div', { class: 'score-under small muted' },
      el('span', {}, W.yourScore),
      el('span', {}, W.tries(sc.attempts)),
      sc.penaltyLabel ? el('span', { class: 'penalty' }, sc.penaltyLabel) : null,
    ),
    counted ? cardStrip(counted.verdicts) : null,
  );
  // Inside the block (4g): it is about this score, so it stays with it.
  if (sc.latestBelowCounted && sc.latest !== null && sc.counted !== null) {
    block.append(el('p', { class: 'score-note small muted' }, W.latestBelowBest(fmt(sc.latest), fmt(sc.counted))));
  }
  return el('div', { class: 'score-box' }, block);
}

/** The counted submission's tests across the width (up to 12 stretch; more wrap at the tile size). */
function cardStrip(verdicts: ScoreStripVerdict[]): HTMLElement {
  const strip = el('div', { class: `card-strip${verdicts.length > 12 ? ' many' : ''}`, role: 'img', 'aria-label': W.countedTests(verdicts.filter((v) => v.ok).length, verdicts.length) },
    ...verdicts.map((v) => verdictTile(v)));
  strip.style.setProperty('--n', String(Math.min(verdicts.length, 12)));
  return strip;
}
type ScoreStripVerdict = ViewState['history']['items'][number]['verdicts'][number];

/** "On your computer · 4 / 4 passed" and one bar per case; a click opens or closes the Test view. */
function localTests(r: NonNullable<ViewState['runTests']>): HTMLElement {
  return el('button', { class: 'tested-line', type: 'button', title: r.testsOpen ? W.closeTests : W.openTestsTip, 'aria-expanded': String(r.testsOpen), onclick: () => send({ type: 'openTests' }) },
    el('span', { class: 'tested-head small' }, el('span', { class: 'muted' }, W.onYourComputer), pillElement(r.summary)),
    r.marks.length ? el('span', { class: 'bars', 'aria-hidden': 'true' }, ...r.marks.map((m) => el('i', { class: `v-${m}` }))) : null,
  );
}

/**
 * Read problem / Test my code side by side, the test summary under them (a click opens or closes the Test view),
 * then Submit across the width (added by the caller).
 */
export function loopButtons(s: ViewState): HTMLElement {
  const p = s.problem;
  const r = s.runTests;
  const grid = el('div', { class: 'loop' });
  if (p) grid.append(button([icon('file-pdf'), ` ${W.readProblem}`], () => send({ type: 'openStatement', problemId: p.id }), { title: W.openStatement }));
  if (r) {
    grid.append(
      r.running
        ? button([icon('debug-stop'), ` ${W.stopTests}`], () => send({ type: 'stopTests' }), { title: W.stopTestsTip })
        : r.preparing
          ? button([icon('loading', 'codicon-modifier-spin'), ` ${W.gettingCases}`], () => undefined, { disabled: true, title: W.gettingCases })
          : button([icon('play', 'run-icon'), ` ${W.testMyCode}`], () => send({ type: 'testMyCode' }), { title: W.testMyCodeTip }),
    );
  }
  grid.classList.toggle('single', grid.querySelectorAll(':scope > .btn').length === 1);
  return grid;
}

/** The language: a dropdown only when it is needed (nothing chosen yet, or opened from the ⋯ menu). */
export let languageOpen = false;
export const setLanguageOpen = (v: boolean) => { languageOpen = v; };
export function languageNeeded(s: ViewState): boolean {
  const L = s.languages;
  return !!s.problem && !L.loading && L.items.length > 1 && (L.selectedId === null || languageOpen);
}
function languagePicker(s: ViewState): HTMLElement {
  const L = s.languages;
  const select = el('select', {
    id: 'lang',
    title: W.languageTip,
    onchange: (e: Event) => {
      languageOpen = false;
      send({ type: 'selectLanguage', languageId: Number((e.target as HTMLSelectElement).value) });
    },
  });
  if (L.selectedId === null) select.append(el('option', { value: '', selected: true, disabled: true }, W.chooseLanguage));
  for (const l of L.items) select.append(el('option', { value: l.id, selected: l.id === L.selectedId }, l.name));
  return el('div', { class: 'field' }, el('label', { class: 'field-label', for: 'lang' }, W.language), select);
}

/** Folder mode on one line: "Sends student.h · runs it with main.cpp · Change"; Change shows the two dropdowns. */
export let rolesOpen = false;
function folderRoles(F: NonNullable<ViewState['folder']>): HTMLElement {
  const sends = F.submitFile ?? W.submitFileAsk;
  const box = el('div', { class: 'folder-roles' },
    el('div', { class: 'row small folder-line' },
      icon('folder'),
      el('span', { class: 'grow' }, F.runFile ? W.sendsRunsWith(sends, F.runFile) : W.sends(sends)),
      el('button', { class: 'link small', type: 'button', 'aria-expanded': String(rolesOpen), title: W.submitFileTip, onclick: () => { rolesOpen = !rolesOpen; hooks.forceRender(); } }, rolesOpen ? W.hide : W.change),
    ),
  );
  if (rolesOpen) {
    box.append(
      rolePicker('submit-file', W.submits, 'submit', F.submitFile, F.submitChosen, F.submitAuto, F.submitWhy, F.candidates, W.submitFileAsk, W.submitFileTip),
      rolePicker('run-file', W.runs, 'run', F.runFile, F.runChosen, F.runAuto, F.runWhy, F.runCandidates, W.runFileAsk, W.runFileTip),
      el('p', { class: 'small muted' }, W.submitFileTip),
    );
  }
  return box;
}

/** The picker's tooltip: how to change it, and how this file got its problem (the line that said so is gone). */
function comboTip(s: ViewState): string {
  const p = s.problem;
  if (!p) return W.chooseProblem;
  const how = s.folder && !s.folder.matched ? W.folderLinked(s.folder.path) : (SOURCE_TEXT[p.source] ?? p.source);
  return `${W.changeProblemTip(p.name, p.id)}\n${how}`;
}

export function renderCurrent(s: ViewState): void {
  const b = sCurrent.body;
  sCurrent.details.open = true; // layout A: the card has no header to fold it with
  b.replaceChildren();
  if (!s.file) {
    b.append(el('p', { class: 'muted' }, icon('file'), ' ', W.openFileToSubmit));
    return;
  }
  const p = s.problem;
  const guess = p?.source === 'suggested';
  const linkedFolder = s.folder && !s.folder.matched ? s.folder.path : null;
  const what = linkedFolder ?? s.file.name;
  const fileTip = `${s.file.path} · ${s.file.languageGuess ?? W.unknownType}`;
  // "<file> is for", "<file> looks like", or "Which problem is <file> for?"
  const head = !p
    ? el('div', { class: 'is-for', title: fileTip }, W.whichProblemFor(what))
    : el('div', { class: 'is-for ellipsis', title: fileTip },
        el('strong', { class: 'code' }, what), ' ',
        el('span', { class: 'muted' }, guess ? W.looksLike : W.isFor),
      );

  const combo = el(
    'button',
    {
      class: `combo${guess ? ' guess' : ''}`,
      type: 'button',
      'aria-expanded': String(pickerOpen),
      title: comboTip(s),
      onclick: () => (pickerOpen ? closePicker() : openPicker()),
    },
    p
      ? el('span', { class: 'grow combo-text' },
          el('span', { class: 'ellipsis' }, el('strong', {}, p.name), el('span', { class: 'muted' }, ` #${p.id}`)),
          titleParts(p).subtitle ? el('span', { class: 'ellipsis muted small' }, titleParts(p).subtitle!) : null,
        )
      : el('span', { class: 'grow muted' }, W.chooseProblemEllipsis),
    icon(pickerOpen ? 'chevron-up' : 'chevron-down'),
  );
  b.append(
    withContextMenu(el('div', { class: 'field problem-field' },
      head,
      combo,
      pickerOpen ? (renderPickerList(s), pickerBox) : null,
      guess
        ? el('div', { class: 'row gap guess-actions' },
            button(W.yesThatOne, () => send({ type: 'confirmProblem', problemId: p!.id }), { kind: 'primary', title: W.useThisTip(p!.name, p!.id) }),
            button(W.chooseAnother, () => openPicker()),
          )
        : null,
      !p ? el('div', { class: 'row gap' }, button([icon('sparkle'), ` ${W.findItForMe}`], () => send({ type: 'autoDetect' }), { title: W.autoDetectAgainTip })) : null,
      p?.unavailable
        ? el('div', { class: 'notice warn', role: 'alert' },
            el('div', { class: 'row' }, icon('warning'), el('span', { class: 'grow' }, W.problemUnavailableMsg)),
            el('div', { class: 'row gap' },
              button(W.changeProblem, () => openPicker(), { title: W.changeProblemTitle }),
              button(W.removeLink, () => send({ type: 'unmapProblem' }), { title: W.removeLinkTip }),
            ),
          )
        : null,
      s.matching.note ? el('p', { class: 'hint' }, icon('info'), ' ', s.matching.note) : null,
      s.linkedFiles.length > 1 && (s.linkedNotice || linkedOpen) ? linkedFilesNotice(s) : null,
    ), () => headerMenuItems(p)),
  );

  if (p) {
    if (s.folder) b.append(folderRoles(s.folder));
    b.append(scoreBlock(s, p.score));
    if (languageNeeded(s)) b.append(languagePicker(s));
  }

  const mm = p ? s.languages.mismatch : null;
  if (mm) {
    b.append(
      el('div', { class: 'notice warn', role: 'status' },
        el('div', { class: 'row' },
          icon('warning'),
          el('span', { class: 'grow' }, W.languageNotAccepted(mm.wanted)),
          button(W.change, () => openPicker()),
        ),
        el('p', { class: 'small muted' }, W.acceptedLanguages(mm.allowed.join(', '))),
      ),
    );
  }

  if (s.runTests && s.runTests.summary.kind !== 'no-cases') b.append(localTests(s.runTests));
  b.append(loopButtons(s));

  // A question about submitting sits right above Submit (layout A: under Read problem / Test my code).
  if (promptNearSubmit(s) && s.prompt) {
    const box = el('div', { id: 'submit-prompt', role: 'status' });
    fillPrompt(box, s.prompt);
    b.append(box);
    sCurrent.details.open = true;
  }

  const sub = s.submit;
  const lang = s.languages.items.find((l) => l.id === s.languages.selectedId)?.name ?? null;
  b.append(
    el('button', { class: 'btn big', type: 'button', id: 'submit-btn', disabled: !sub.enabled, title: sub.reason ?? (lang ? W.submitAs(lang) : undefined), onclick: () => send({ type: 'submit' }), 'aria-describedby': sub.reason ? 'submit-reason' : undefined },
      sub.busy ? icon('loading', 'codicon-modifier-spin') : icon('cloud-upload'),
      ` ${sub.busy ? W.grading : sub.label}`,
    ),
  );
  if (s.gradingElsewhere) b.append(el('p', { class: 'hint' }, icon('loading', 'codicon-modifier-spin'), ' ', W.gradingOtherFile(s.gradingElsewhere)));
  // One message: the mismatch notice already explains a disabled Submit.
  if (sub.reason && !mm) b.append(el('p', { class: 'hint', id: 'submit-reason' }, icon('info'), ' ', sub.reason));
}

/** The problem's actions: the right-click menu on the problem field, and the top of the panel's ⋯ menu. */
export function headerMenuItems(p: ViewState['problem']): MenuEntry[] {
  return [
    ...(p
      ? [
          { icon: 'file-pdf', label: W.openStatement, onclick: () => send({ type: 'openStatement', problemId: p.id }) },
          { icon: 'copy', label: W.copyProblemName, onclick: () => send({ type: 'copyName', problemId: p.id }) },
          { icon: 'globe', label: W.openOnTheGraderWebsite, onclick: () => send({ type: 'openProblemInBrowser', problemId: p.id }) },
        ]
      : []),
    ...(p?.hasAttachment
      ? [{ icon: 'cloud-download', label: W.downloadAttachment, onclick: () => send({ type: 'downloadAttachment', problemId: p.id }), disabledReason: state?.attachment.busy === p.id ? W.downloading : null }]
      : []),
    'sep',
    ...(state?.file ? [{ icon: 'list-selection', label: p ? W.changeProblemEllipsis : W.chooseProblemEllipsis, onclick: () => openPicker() }] : []),
    ...(p && state && state.languages.items.length > 1 ? [{ icon: 'code', label: W.changeLanguageEllipsis, onclick: () => { languageOpen = true; hooks.forceRender(); } }] : []),
    ...(state && state.linkedFiles.length > 1 ? [{ icon: 'files', label: W.otherFilesForProblem(state.linkedFiles.length - 1), onclick: () => { linkedOpen = true; hooks.forceRender(); } }] : []),
    ...(state?.folderMode
      ? [{
          icon: state.folderMode.on ? 'file' : 'folder',
          label: state.folderMode.on ? W.linkOnlyFile : W.linkFolder,
          tip: state.folderMode.on ? undefined : W.linkFolderTip,
          onclick: () => send({ type: 'toggleFolderMode' }),
          disabledReason: state.folderMode.disabledReason,
        }]
      : []),
    { icon: 'sparkle', label: W.autoDetectTip, onclick: () => send({ type: 'autoDetect' }) },
    ...(p && state?.file?.renameTo ? [{ icon: 'edit', label: W.renameToProblem, tip: W.renameToProblemTip(state.file.name, state.file.renameTo), onclick: () => send({ type: 'renameFileToProblem' }) }] : []),
    ...(p && state
      ? [{ icon: 'close', label: unlinkLabel(p, state), tip: W.autoDetectWontRelink, onclick: () => send({ type: 'unmapProblem' }) }]
      : []),
  ];
}

/** The menu's last problem item: "Unlink this file / folder" for a link, "Don't match this file / folder" for a match. */
export function unlinkLabel(p: NonNullable<ViewState['problem']>, s: ViewState): string {
  if (s.folder && !s.folder.matched) return W.unlinkThisFolder;
  if (p.source === 'folder') return W.dontMatchThisFolder;
  if (p.source === 'saved') return W.unlinkThisFile;
  return W.dontMatchThisFile;
}

export let linkedOpen = false;
export const HOW_TEXT: Record<string, string> = HOW_LINKED;
export function linkedFilesNotice(s: ViewState): HTMLElement {
  const box = el('div', { class: 'notice linked' });
  box.append(
    el('div', { class: 'row' },
      icon('files'),
      el('span', { class: 'grow small' }, s.linkedNotice ?? W.nFilesLinked(s.linkedFiles.length)),
      el('button', { class: 'link small', type: 'button', 'aria-expanded': String(linkedOpen), title: linkedOpen ? W.hideTheList : W.showTheFiles, onclick: () => { linkedOpen = !linkedOpen; hooks.forceRender(); } }, linkedOpen ? W.hide : W.show),
      el('button', { class: 'link small', type: 'button', title: W.dismissNoticeTip, onclick: () => send({ type: 'dismissLinkedNotice' }) }, W.dismiss),
    ),
  );
  if (linkedOpen) {
    box.append(
      el('div', { class: 'linked-list' },
        // Rows keep their order and height; only the "this file" mark moves.
        ...s.linkedFiles.map((f, i) => {
          const hide = (b: HTMLElement) => {
            if (f.current) {
              b.classList.add('invisible');
              b.setAttribute('aria-hidden', 'true');
              b.tabIndex = -1;
            }
            return b;
          };
          return el('div', { class: `linked-row${f.current ? ' current' : ''}`, 'aria-current': f.current ? 'true' : undefined },
            el('div', { class: 'row' },
              icon(f.current ? 'circle-filled' : f.path.endsWith('/') ? 'folder' : 'file'),
              el('span', { class: 'grow ellipsis', title: f.path }, f.path),
            ),
            el('div', { class: 'row gap small' },
              el('span', { class: 'muted grow' }, f.current ? W.thisFile(HOW_TEXT[f.how]) : HOW_TEXT[f.how]),
              hide(button(W.open, () => send({ type: 'openLinkedFile', index: i }), { title: W.openPath(f.path) })),
              hide(
                f.how === 'chosen'
                  ? button(W.unlink, () => send({ type: 'unlinkLinkedFile', index: i }), { title: W.unlinkFileTip(f.path) })
                  : button(W.dontMatchThisFile, () => send({ type: 'unlinkLinkedFile', index: i }), { title: W.dontMatchFileTip(f.path) }),
              ),
            ),
          );
        }),
      ),
      el('div', { class: 'row gap' }, button(W.unlinkTheOtherFiles, () => send({ type: 'keepOnlyThisFile' }), { title: W.unlinkOthersTip })),
    );
  }
  return box;
}

export const SOURCE_TEXT: Record<string, string> = W_SOURCE;

/**
 * Folder mode: one role's dropdown ("Submits" / "Runs"). The first option is
 * "Automatic: <detected file>" (or "asked when needed"), also while a file is chosen; picking a file is
 * remembered for the folder; picking Automatic again forgets the choice.
 */
export function rolePicker(id: string, label: string, role: 'submit' | 'run', file: string | null, chosen: boolean, auto: string | null, why: string | null, files: string[], askText: string, tip: string): HTMLElement {
  // With a saved choice the option still names what Automatic would pick (it used to read "Asked on the first submit").
  const detected = chosen ? auto : file;
  const pick = el('select', {
    id,
    disabled: !files.length,
    title: why && !chosen ? `${tip}${/[.!?]$/.test(tip) ? '' : '.'} ${W.whyTip(why)}` : tip,
    onchange: (e: Event) => send({ type: 'setFolderRole', role, file: (e.target as HTMLSelectElement).value }),
  });
  pick.append(el('option', { value: '', selected: !chosen }, detected ? W.automatic(detected) : askText));
  for (const f of files) pick.append(el('option', { value: f, selected: chosen && f === file }, f));
  return el('div', { class: 'field' }, el('label', { class: 'field-label', for: id }, label), pick);
}

