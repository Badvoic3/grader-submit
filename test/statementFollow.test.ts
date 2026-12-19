/**
 * Statement tabs follow the active file's problem (StatementPanels.follow):
 * the following tab switches in place, a tab already showing the problem is
 * revealed instead, no problem closes the tab; view state stays per problem.
 */
import { describe, expect, it, vi } from 'vitest';
import { PLAIN_LOOK } from '../src/shared/look';
import type { Statement, StatementStore } from '../src/data/statementStore';

vi.mock('vscode', () => ({ Uri: { joinPath: (...parts: unknown[]) => ({ path: parts.map(String).join('/') }) } }));
const { StatementPanels } = await import('../src/ui/statementPanel');

type Msg = Record<string, unknown>;
function fakePanel() {
  const recv: ((m: Msg) => void)[] = [];
  const disposed: (() => void)[] = [];
  const viewState: ((e: { webviewPanel: { active: boolean } }) => void)[] = [];
  const panel = {
    title: '',
    visible: true,
    active: false,
    gone: false,
    posted: [] as Msg[],
    iconPath: undefined as unknown,
    reveal: vi.fn(),
    webview: {
      options: {},
      html: '',
      cspSource: 'csp',
      asWebviewUri: (u: unknown) => u,
      postMessage: (m: Msg) => (panel.posted.push(m), Promise.resolve(true)),
      onDidReceiveMessage: (cb: (m: Msg) => void) => recv.push(cb),
    },
    onDidDispose: (cb: () => void) => disposed.push(cb),
    onDidChangeViewState: (cb: (e: { webviewPanel: { active: boolean } }) => void) => viewState.push(cb),
    dispose() {
      panel.gone = true;
      disposed.forEach((f) => f());
    },
    send: (m: Msg) => recv.forEach((f) => f(m)),
    activate: () => viewState.forEach((f) => f({ webviewPanel: { active: true } })),
  };
  return panel;
}

const look = { value: PLAIN_LOOK };

function setup() {
  const gets: number[] = [];
  const store = { get: async (id: number): Promise<Statement> => (gets.push(id), { kind: 'pdf', bytes: new Uint8Array([id]) }) } as unknown as StatementStore;
  const saved: Record<string, unknown> = {};
  const memento = { get: <T>(k: string, f: T) => (saved[k] as T) ?? f, update: (k: string, v: unknown) => ((saved[k] = v), Promise.resolve()) };
  const panels = new StatementPanels({ path: 'ext' } as never, store, { look: () => look.value, memento, besideColumn: () => undefined, beside: () => true, openInBrowser: () => {}, onError: () => 'x' });
  const revive = (id: number) => {
    const p = fakePanel();
    panels.revive(p as never, { problemId: id, name: `P${id}` });
    return p;
  };
  const flush = () => new Promise((r) => setTimeout(r, 0));
  return { panels, revive, gets, saved, flush };
}

describe('statement tab follows the active file', () => {
  it('no open tab: nothing opens', () => {
    const { panels, gets } = setup();
    panels.follow({ problemId: 2, name: 'P2' });
    panels.follow(null);
    expect(gets).toEqual([]);
  });

  it('switches the open tab in place (title, content), and opening that problem reuses it', async () => {
    const { panels, revive, gets, flush } = setup();
    const a = revive(1);
    panels.follow({ problemId: 2, name: 'P2' });
    await flush();
    expect(a.title).toContain('P2');
    expect(gets).toEqual([2]);
    expect(a.posted.map((m) => [m.type, m.problemId])).toEqual([['loading', 2], ['pdf', 2]]);
    await panels.open(2, 'P2');
    expect(a.reveal).toHaveBeenCalled(); // the same tab, no new one
    a.send({ type: 'refresh' });
    await flush();
    expect(gets).toEqual([2, 2]); // the tab now belongs to problem 2
  });

  it('opening another problem switches the one tab, before or after its file is matched', async () => {
    const { panels, revive, gets, flush } = setup();
    const a = revive(1);
    await panels.open(2, 'P2'); // would throw if it made a second tab: the fake vscode has no createWebviewPanel
    await flush();
    expect(a.title).toContain('P2');
    expect(a.reveal).toHaveBeenCalledWith(undefined, true);
    panels.follow({ problemId: 2, name: 'P2' });
    await flush();
    expect(gets).toEqual([2]);
  });

  it('several tabs left by an older version: one is kept', () => {
    const { revive } = setup();
    expect([revive(1), revive(2)].map((p) => p.gone)).toEqual([false, true]);
  });

  it('a hidden tab already showing the problem is revealed without focus', () => {
    const { panels, revive } = setup();
    const a = revive(1);
    a.visible = false;
    panels.follow({ problemId: 1, name: 'P1' });
    expect(a.reveal).toHaveBeenCalledWith(undefined, true);
  });

  it('a source file with no problem closes the tab', () => {
    const { panels, revive } = setup();
    const a = revive(1);
    panels.follow(null);
    expect(a.gone).toBe(true);
  });

  it('view state is stored for the problem the webview names (a late save after a switch)', async () => {
    const { panels, revive, saved, flush } = setup();
    const a = revive(1);
    panels.follow({ problemId: 2, name: 'P2' });
    await flush();
    const view = { page: 3, scale: '1.5', scrollTop: 10, scrollLeft: 0 };
    a.send({ type: 'viewState', state: view, problemId: 1 });
    expect(Object.keys(saved['cedtGrader.statementView'] as object)).toEqual(['1']);
  });

  it('the look reaches a tab when it is ready, and open tabs when the setting changes', async () => {
    const { panels, revive, flush } = setup();
    const p = revive(1);
    p.send({ type: 'ready' });
    await flush();
    expect(p.posted[0]).toEqual({ type: 'look', look: PLAIN_LOOK });
    p.posted.length = 0;
    look.value = { on: true, frost: true, frostOpacity: 70 };
    panels.lookChanged();
    expect(p.posted).toEqual([{ type: 'look', look: look.value }]);
    look.value = PLAIN_LOOK;
  });
});
