import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('vscode', () => {
  class EventEmitter<T> {
    private ls: ((e: T) => void)[] = [];
    event = (l: (e: T) => void) => (this.ls.push(l), { dispose() {} });
    fire(e: T) {
      for (const l of this.ls) l(e);
    }
    dispose() {}
  }
  class Range {
    constructor(public sl: number, public sc: number, public el: number, public ec: number) {}
  }
  class CodeLens {
    constructor(public range: Range, public command: unknown) {}
  }
  return { EventEmitter, Range, CodeLens };
});

import type * as vscode from 'vscode';
import { lensItems, lensKey } from '../src/flows/codeLens';
import { GraderCodeLens } from '../src/ui/codeLens';

const on = { enabled: true, loggedIn: true, isOpenFile: true, hasProblem: true, grading: false };

describe('lenses above the code (step 5b)', () => {
  it('Test my code · Submit · Read problem, running the panel\'s own commands', () => {
    expect(lensItems(on).map((l) => [l.title, l.command])).toEqual([
      ['$(play) Test my code', 'cedtGrader.testMyCode'],
      ['$(cloud-upload) Submit', 'cedtGrader.submit'],
      ['$(file-pdf) Read problem', 'cedtGrader.openStatement'],
    ]);
    for (const l of lensItems(on)) expect(l.tooltip.length).toBeGreaterThan(10);
  });

  it('none when off (the default), logged out, on another file, or without a problem', () => {
    for (const k of ['enabled', 'loggedIn', 'isOpenFile', 'hasProblem'] as const) expect(lensItems({ ...on, [k]: false }), k).toEqual([]);
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));
    const p = pkg.contributes.configuration[1].properties['cedtGrader.editor.codeLens'];
    expect(p).toMatchObject({ type: 'boolean', default: false });
  });

  it('while grading, Submit says so and shows the result instead of sending again', () => {
    expect(lensItems({ ...on, grading: true })[1]).toMatchObject({ title: '$(loading~spin) Grading…', command: 'cedtGrader.showLastResult' });
  });

  it('the key changes only with what decides the lenses', () => {
    const k = { enabled: true, loggedIn: true, file: '/a.cpp', hasProblem: true, grading: false };
    expect(lensKey(k)).toBe(lensKey({ ...k }));
    expect(lensKey(k)).not.toBe(lensKey({ ...k, grading: true }));
    expect(lensKey(k)).not.toBe(lensKey({ ...k, file: '/b.cpp' }));
  });

  it('the provider puts the lenses on line 1 and tells VS Code when to ask again', () => {
    const items = vi.fn(() => lensItems(on));
    const p = new GraderCodeLens(items);
    const lenses = p.provideCodeLenses({ uri: { fsPath: '/a.cpp' } } as unknown as vscode.TextDocument) as unknown as { range: { sl: number }; command: { command: string } }[];
    expect(lenses.map((l) => [l.range.sl, l.command.command])).toEqual([[0, 'cedtGrader.testMyCode'], [0, 'cedtGrader.submit'], [0, 'cedtGrader.openStatement']]);
    let fired = 0;
    p.onDidChangeCodeLenses(() => fired++);
    p.refresh();
    expect(fired).toBe(1);
  });
});
