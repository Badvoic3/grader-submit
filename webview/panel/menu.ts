/** Sidebar webview. The panel's ⋯ menu (on the account line): every action that isn't a visible button, with its words. */
import '../lang'; // first: the display language is set before any element is built
import { W } from '../../src/shared/strings';
import type { ViewState } from '../../src/shared/messages';
import { headerMenuItems } from './current';
import { type MenuEntry, menuButton, send, state } from './shared';

/** What the ⋯ menu holds now: the problem's actions, the Test view, then the panel and the account. */
export function panelMenuItems(s: ViewState): MenuEntry[] {
  const host = hostOf(s.baseUrl);
  return [
    ...(s.file ? headerMenuItems(s.problem) : []),
    'sep',
    ...(s.runTests ? [{ icon: 'beaker', label: s.runTests.testsOpen ? W.closeTests : W.openTests, onclick: () => send({ type: 'openTests' }) }] : []),
    'sep',
    { icon: 'refresh', label: W.refreshProblems, onclick: () => send({ type: 'refreshProblems' }) },
    { icon: 'globe', label: W.graderWebsite, tip: W.websiteTip(host), onclick: () => send({ type: 'openGraderWebsite' }) },
    { icon: 'settings-gear', label: W.settings, onclick: () => send({ type: 'openSettings' }) },
    'sep',
    { icon: 'book', label: W.howToUse, tip: W.howToUseTip, onclick: () => send({ type: 'openUserGuide' }) },
    { icon: 'question', label: W.troubleshooting, tip: W.troubleshootingTip, onclick: () => send({ type: 'openTroubleshooting' }) },
    'sep',
    { icon: 'sign-out', label: W.logOut, tip: W.logOutTip, onclick: () => send({ type: 'logout' }) },
  ];
}

export function hostOf(baseUrl: string): string {
  try {
    return new URL(baseUrl).host;
  } catch {
    return baseUrl;
  }
}

/** The ⋯ button; reads the state when it opens, so it is never out of date. */
export const moreButton = (): HTMLButtonElement => menuButton('ellipsis', W.moreActions, () => (state ? panelMenuItems(state) : []), 'more');
