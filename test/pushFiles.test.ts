/** A tutor's push with a starting file: what lands in a new file, and that a student's own code is never replaced without a click. */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Host } from '../src/flows/host';
import { Links } from '../src/flows/links';
import { NetworkError } from '../src/grader/errors';

vi.mock('vscode', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const file = (p: string) => ({ scheme: 'file', fsPath: p, path: p, toString: () => `file://${p}` });
  return {
    Uri: { file, joinPath: (u: { fsPath: string }, ...parts: string[]) => file(path.join(u.fsPath, ...parts)) },
    Range: class { constructor(readonly a: number, readonly b: number) {} },
    WorkspaceEdit: class { uri!: { fsPath: string }; text = ''; replace(uri: { fsPath: string }, _r: unknown, text: string) { this.uri = uri; this.text = text; } },
    workspace: {
      workspaceFolders: [],
      asRelativePath: (u: { fsPath: string }) => u.fsPath,
      openTextDocument: async (u: { fsPath: string }) => ({ getText: () => fs.readFileSync(u.fsPath, 'utf8'), positionAt: (n: number) => n }),
      applyEdit: async (e: { uri: { fsPath: string }; text: string }) => void fs.writeFileSync(e.uri.fsPath, e.text),
    },
    window: { showTextDocument: async () => undefined, showQuickPick: async () => undefined },
    commands: { executeCommand: async () => undefined },
  };
});

const SKELETON = '// SKELETON\nint main() {}\n';
let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), 'push-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));
const settle = () => new Promise((r) => setTimeout(r, 5));

function setup(opts: { answers?: string[]; starter?: () => Promise<{ filename: string; source: string } | null>; existing?: string } = {}) {
  const asked: string[] = [];
  const answers = [...(opts.answers ?? [])];
  let fetched = 0;
  const problem = { id: 1, name: 'twin', permittedLanguageIds: null };
  const languages = [{ id: 1, name: 'C', code: 'c', ext: 'c' }, { id: 2, name: 'C++', code: 'cpp', ext: 'cpp' }, { id: 6, name: 'Python', code: 'python', ext: 'py' }];
  const host = {
    ctx: { globalState: { get: () => 6, update: async () => undefined } }, // the last new file was Python
    cfg: { baseUrl: 'https://g.example', fileNamePattern: { pattern: '{name}.{ext}' }, defaultLanguage: '' },
    client: { starter: () => { fetched++; return (opts.starter ?? (async () => ({ filename: 'twin.cpp', source: SKELETON })))(); } },
    data: { languages: async () => languages, problemList: () => ({ problems: [problem] }) },
    mapping: { set: async () => undefined },
    problemById: () => problem,
    allowedLanguages: () => languages,
    fileUri: null,
    describe: (e: Error) => e.message,
    askInline: async (text: string) => { asked.push(text); return answers.shift(); },
  };
  const links = new Links(host as unknown as Host);
  const path = join(dir, 'twin.cpp');
  if (opts.existing !== undefined) writeFileSync(path, opts.existing);
  const l = links as unknown as Record<string, unknown>;
  l.targetFolder = async () => ({ fsPath: dir });
  l.existingFilesFor = async () => ({ found: opts.existing === undefined ? [] : [{ uri: { fsPath: path, path }, t: 0, how: 'chosen' }], gone: [] });
  return { links, path, asked, fetched: () => fetched, text: () => readFileSync(path, 'utf8') };
}
const yes = async () => true;

describe('openForPush with a starting file', () => {
  it('a new file holds it, in its own language', async () => {
    const s = setup();
    await s.links.openForPush(1, yes, true);
    expect(s.text()).toBe(SKELETON);
    expect(s.asked).toEqual([]);
  });

  it('without one the file is empty, and nothing is asked of the server', async () => {
    const s = setup();
    await s.links.openForPush(1, yes);
    expect(readFileSync(join(dir, 'twin.py'), 'utf8')).toBe('');
    expect(s.fetched()).toBe(0);
  });

  it('not allowed to create files: none is made or fetched', async () => {
    const s = setup();
    await s.links.openForPush(1, async () => false, true);
    expect(existsSync(s.path)).toBe(false);
    expect(s.fetched()).toBe(0);
  });

  it.each([['keep', 'mine\n'], [undefined, 'mine\n'], ['use', SKELETON]])('the student has code: answer %s', async (answer, left) => {
    const s = setup({ existing: 'mine\n', answers: answer ? [answer] : [] });
    await s.links.openForPush(1, yes, true);
    await settle();
    expect(s.asked).toHaveLength(1);
    expect(s.text()).toBe(left);
  });

  it('an empty file gets it; the same text asks nothing', async () => {
    const empty = setup({ existing: ' \n' });
    await empty.links.openForPush(1, yes, true);
    expect(empty.text()).toBe(SKELETON);
    const same = setup({ existing: SKELETON.replace(/\n/g, '\r\n') });
    await same.links.openForPush(1, yes, true);
    await settle();
    expect([...empty.asked, ...same.asked]).toEqual([]);
  });

  it('a file that is there but not known as this problem\'s: never overwritten', async () => {
    const s = setup();
    writeFileSync(s.path, 'other\n');
    await s.links.openForPush(1, yes, true);
    await settle();
    expect(s.text()).toBe('other\n');
    expect(s.asked).toHaveLength(1);
  });

  it('it could not be fetched: try again, or go on with an empty file', async () => {
    let n = 0;
    const flaky = async () => { if (++n === 1) throw new NetworkError('offline', 'offline'); return { filename: 'twin.cpp', source: SKELETON }; };
    const s = setup({ starter: flaky, answers: ['retry'] });
    await s.links.openForPush(1, yes, true);
    expect(s.text()).toBe(SKELETON);
    rmSync(s.path);
    const skip = setup({ starter: async () => { throw new NetworkError('offline', 'offline'); }, answers: ['skip'] });
    await skip.links.openForPush(1, yes, true);
    expect(readFileSync(join(dir, 'twin.py'), 'utf8')).toBe('');
  });
});
