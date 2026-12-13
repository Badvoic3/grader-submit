import { allPassed } from '../runner/state';
import type { RunSummary } from '../runner/types';
import type { HeldNotice, LoadResult } from './testcases';

/**
 * "Test my code": one button for what used to be four (Load test cases, Load samples, Run tests, Open tests).
 * With no cases yet it gets them (the grader's first, then the statement's samples), then runs them,
 * and opens the Test view only when there is something to look at: a failure, or no cases to run.
 */

export type CaseSource = 'grader' | 'samples';

/** Where to look for cases, in order: none while the list has some, or without a problem. */
export function caseSources(s: { cases: number; problem: { hasTestcase: boolean } | null; statementNoPdf: boolean }): CaseSource[] {
  if (s.cases > 0 || !s.problem) return [];
  return [...(s.problem.hasTestcase ? (['grader'] as const) : []), ...(s.statementNoPdf ? [] : (['samples'] as const))];
}

/** After a run: the Test view opens unless every case passed (a run that didn't start opens nothing). */
export function opensTestsAfter(summary: RunSummary | null): boolean {
  return !!summary && !allPassed(summary);
}

/** What the flow uses of the session (the controller provides it; tests pass a fake). */
export interface TestMyCodeHost {
  /** The number of cases in the active file's list (read from the store, not the panel's copy). */
  caseCount(): Promise<number>;
  problem(): { hasTestcase: boolean } | null;
  statementNoPdf(): boolean;
  load(source: CaseSource): Promise<{ result: LoadResult; held: HeldNotice[] }>;
  sayAll(held: readonly HeldNotice[]): Promise<void>;
  running(): boolean;
  run(): Promise<RunSummary | null>;
  openTests(): Promise<void>;
  emit(): void;
}

export class TestMyCode {
  /** Getting cases before the run (the run itself shows as the runner's own state). */
  preparing = false;

  constructor(private readonly host: TestMyCodeHost) {}

  async go(): Promise<void> {
    const h = this.host;
    if (this.preparing || h.running()) return;
    this.preparing = true;
    h.emit();
    let started = false;
    try {
      const held: HeldNotice[] = [];
      for (const source of caseSources({ cases: await h.caseCount(), problem: h.problem(), statementNoPdf: h.statementNoPdf() })) {
        const r = await h.load(source);
        held.push(...r.held);
        if (r.result === 'stopped') {
          await h.sayAll(held);
          return;
        }
        if (r.result === 'loaded') break;
      }
      if (!(await h.caseCount())) {
        // Nothing to run: the Test view says why and is where cases are added by hand.
        await h.openTests();
        await h.sayAll(held);
        return;
      }
      // Loaded cases need no "Loaded N cases" note: the run's result says more.
      await h.sayAll(held.filter((n) => n.tone !== 'ok'));
      this.preparing = false;
      h.emit();
      started = true;
      const summary = await h.run();
      if (opensTestsAfter(summary)) await h.openTests();
    } finally {
      if (!started) {
        this.preparing = false;
        h.emit();
      }
    }
  }
}
