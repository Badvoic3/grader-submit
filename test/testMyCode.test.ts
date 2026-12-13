import { describe, expect, it } from 'vitest';
import type { RunSummary } from '../src/runner/types';
import { caseSources, opensTestsAfter, TestMyCode, type CaseSource, type TestMyCodeHost } from '../src/flows/testMyCode';
import type { HeldNotice, LoadResult } from '../src/flows/testcases';

describe('caseSources', () => {
  const problem = { hasTestcase: true };
  it('looks nowhere while the list has cases, or without a problem', () => {
    expect(caseSources({ cases: 2, problem, statementNoPdf: false })).toEqual([]);
    expect(caseSources({ cases: 0, problem: null, statementNoPdf: false })).toEqual([]);
  });
  it("tries the grader's test cases first, then the statement's samples", () => {
    expect(caseSources({ cases: 0, problem, statementNoPdf: false })).toEqual(['grader', 'samples']);
    expect(caseSources({ cases: 0, problem: { hasTestcase: false }, statementNoPdf: false })).toEqual(['samples']);
    expect(caseSources({ cases: 0, problem, statementNoPdf: true })).toEqual(['grader']);
    expect(caseSources({ cases: 0, problem: { hasTestcase: false }, statementNoPdf: true })).toEqual([]);
  });
});

describe('opensTestsAfter', () => {
  it('opens the Test view on a failure or a compile error, not when every case passed or nothing ran', () => {
    expect(opensTestsAfter({ kind: 'done', passed: 3, total: 4 })).toBe(true);
    expect(opensTestsAfter({ kind: 'compile-error' })).toBe(true);
    expect(opensTestsAfter({ kind: 'done', passed: 4, total: 4 })).toBe(false);
    expect(opensTestsAfter(null)).toBe(false);
  });
});

/** A fake session: `loads` says what each source does (and how many cases it adds). */
function fake(o: { cases?: number; hasTestcase?: boolean; noPdf?: boolean; problem?: boolean; loads?: Partial<Record<CaseSource, { result: LoadResult; adds?: number; held?: HeldNotice[] }>>; summary?: RunSummary | null }) {
  let cases = o.cases ?? 0;
  const log: string[] = [];
  const said: HeldNotice[] = [];
  let emits = 0;
  const host: TestMyCodeHost = {
    caseCount: async () => cases,
    problem: () => (o.problem === false ? null : { hasTestcase: o.hasTestcase ?? true }),
    statementNoPdf: () => !!o.noPdf,
    load: async (source) => {
      log.push(`load:${source}`);
      const l = o.loads?.[source] ?? { result: 'nothing' };
      cases += l.adds ?? 0;
      return { result: l.result, held: l.held ?? [] };
    },
    sayAll: async (held) => {
      said.push(...held);
    },
    running: () => false,
    run: async () => {
      log.push('run');
      return o.summary === undefined ? { kind: 'done', passed: cases, total: cases } : o.summary;
    },
    openTests: async () => {
      log.push('open');
    },
    emit: () => {
      emits++;
    },
  };
  return { host, log, said, emits: () => emits };
}

const note = (tone: HeldNotice['tone'], text: string): HeldNotice => ({ tone, text, action: null, err: null });

describe('TestMyCode', () => {
  it('with cases: runs them and opens nothing when every case passed', async () => {
    const f = fake({ cases: 3 });
    const t = new TestMyCode(f.host);
    await t.go();
    expect(f.log).toEqual(['run']);
    expect(t.preparing).toBe(false);
  });

  it('a failed case opens the Test view after the run', async () => {
    const f = fake({ cases: 3, summary: { kind: 'done', passed: 1, total: 3 } });
    await new TestMyCode(f.host).go();
    expect(f.log).toEqual(['run', 'open']);
  });

  it("no cases: loads the grader's, runs them, and leaves out the \"Loaded N cases\" note", async () => {
    const f = fake({ loads: { grader: { result: 'loaded', adds: 4, held: [note('ok', 'Loaded 4 cases')] } } });
    await new TestMyCode(f.host).go();
    expect(f.log).toEqual(['load:grader', 'run']);
    expect(f.said).toEqual([]);
  });

  it("the grader has none to give: the statement's samples next, and what the grader said is still said", async () => {
    const why = note('info', "The grader doesn't let you download the test cases of X.");
    const f = fake({ loads: { grader: { result: 'nothing', held: [why] }, samples: { result: 'loaded', adds: 2, held: [note('ok', 'Loaded 2 samples')] } } });
    await new TestMyCode(f.host).go();
    expect(f.log).toEqual(['load:grader', 'load:samples', 'run']);
    expect(f.said).toEqual([why]);
  });

  it('nothing found anywhere: opens the Test view (to add cases by hand) and says why there, without running', async () => {
    const why = note('warn', 'No sample table found.');
    const f = fake({ loads: { grader: { result: 'nothing' }, samples: { result: 'nothing', held: [why] } } });
    await new TestMyCode(f.host).go();
    expect(f.log).toEqual(['load:grader', 'load:samples', 'open']);
    expect(f.said).toEqual([why]);
  });

  it('a file with no problem and no cases: straight to the Test view', async () => {
    const f = fake({ problem: false });
    await new TestMyCode(f.host).go();
    expect(f.log).toEqual(['open']);
  });

  it('a Load that stopped (cancelled, declined, failed) ends it: no samples, no run, no Test view', async () => {
    const failed = note('warn', 'Couldn’t download the test cases.');
    const f = fake({ loads: { grader: { result: 'stopped', held: [failed] } } });
    const t = new TestMyCode(f.host);
    await t.go();
    expect(f.log).toEqual(['load:grader']);
    expect(f.said).toEqual([failed]);
    expect(t.preparing).toBe(false);
  });

  it('one at a time: a second press while getting cases does nothing', async () => {
    let release!: () => void;
    const f = fake({});
    f.host.load = (source) =>
      new Promise((resolve) => {
        f.log.push(`load:${source}`);
        release = () => resolve({ result: 'nothing', held: [] });
      });
    const t = new TestMyCode(f.host);
    const first = t.go();
    await Promise.resolve();
    await Promise.resolve();
    expect(t.preparing).toBe(true);
    await t.go();
    expect(f.log).toEqual(['load:grader']);
    release();
    await new Promise((r) => setTimeout(r, 0));
    release();
    await first;
    expect(t.preparing).toBe(false);
  });

  it('does nothing while a run is going', async () => {
    const f = fake({ cases: 2 });
    f.host.running = () => true;
    await new TestMyCode(f.host).go();
    expect(f.log).toEqual([]);
  });
});
