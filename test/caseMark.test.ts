import { describe, expect, it } from 'vitest';
import { caseMark } from '../src/runner/state';
import type { CaseRun } from '../src/runner/types';

const done = (verdict: CaseRun['verdict']): CaseRun => ({ caseId: 'c', state: 'done', verdict });

describe('caseMark: one local case as the panel\'s bar, in the grader\'s verdict names', () => {
  it('names each verdict like the grader\'s tiles', () => {
    expect(caseMark(done('AC'))).toBe('correct');
    expect(caseMark(done('WA'))).toBe('wrong');
    expect(caseMark(done('OLE'))).toBe('wrong');
    expect(caseMark(done('TLE'))).toBe('time_limit');
    expect(caseMark(done('MLE'))).toBe('memory_limit');
    expect(caseMark(done('RE'))).toBe('crash');
  });

  it('a case not run, running, stopped or without a verdict is waiting', () => {
    expect(caseMark(undefined)).toBe('waiting');
    expect(caseMark({ caseId: 'c', state: 'running' })).toBe('waiting');
    expect(caseMark({ caseId: 'c', state: 'stopped' })).toBe('waiting');
    expect(caseMark({ caseId: 'c', state: 'done' })).toBe('waiting');
  });
});
