import { describe, expect, it } from 'vitest';
import { parseTutorPush } from '../src/grader/types';

const BASE = 'https://tutor.example';
const now = Date.parse('2026-12-15T12:00:00Z');
const base = { id: 'a1', kind: 'problem', problem_id: 7, title: 'p1 · First', message: 'Do this one now', expires_at: '2026-12-15T13:00:00Z' };

describe('parseTutorPush', () => {
  it('a problem push: plain fields, text trimmed and capped', () => {
    expect(parseTutorPush({ ...base, title: '  p1\n·  First ', message: 'x'.repeat(400) }, BASE, now)).toEqual({ id: 'a1', kind: 'problem', problemId: 7, title: 'p1 · First', message: 'x'.repeat(300), url: null });
  });

  it('a link only on the grader\'s own origin (a path is resolved against it)', () => {
    expect(parseTutorPush({ ...base, kind: 'link', url: '/feedback' }, BASE, now)?.url).toBe('https://tutor.example/feedback');
    expect(parseTutorPush({ ...base, kind: 'link', url: 'https://tutor.example/x?y=1' }, BASE, now)?.url).toBe('https://tutor.example/x?y=1');
    for (const url of ['https://evil.example/x', 'http://tutor.example/x', 'javascript:alert(1)', '//evil.example/x', undefined]) {
      expect(parseTutorPush({ ...base, kind: 'link', url }, BASE, now), String(url)).toBeNull();
    }
  });

  it('nothing for missing, malformed or expired pushes', () => {
    for (const raw of [null, 'x', { ...base, id: '../../x' }, { ...base, id: '' }, { ...base, kind: 'other' }, { ...base, problem_id: 'x' }, { ...base, problem_id: -1 }, { ...base, expires_at: '2026-12-15T11:59:59Z' }]) {
      expect(parseTutorPush(raw, BASE, now), JSON.stringify(raw)).toBeNull();
    }
  });
});
