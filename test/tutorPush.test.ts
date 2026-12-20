import { describe, expect, it } from 'vitest';
import { otherHost, parseTutorPush, parseTutorPushes } from '../src/grader/types';

const BASE = 'https://tutor.example';
const now = Date.parse('2026-12-15T12:00:00Z');
const base = { id: 'a1', kind: 'problem', problem_id: 7, title: 'p1 · First', message: 'Do this one now', expires_at: '2026-12-15T13:00:00Z' };

describe('parseTutorPush', () => {
  it('a problem push: plain fields, text trimmed and capped', () => {
    expect(parseTutorPush({ ...base, title: '  p1\n·  First ', message: 'x'.repeat(400) }, BASE, now)).toEqual({ id: 'a1', kind: 'problem', problemId: 7, title: 'p1 · First', message: 'x'.repeat(300), url: null, starter: null, link: null });
  });

  it('a link on the grader\'s own origin, or https anywhere (a path is resolved against the grader)', () => {
    expect(parseTutorPush({ ...base, kind: 'link', url: '/feedback' }, BASE, now)?.url).toBe('https://tutor.example/feedback');
    expect(parseTutorPush({ ...base, kind: 'link', url: 'https://tutor.example/x?y=1' }, BASE, now)?.url).toBe('https://tutor.example/x?y=1');
    expect(parseTutorPush({ ...base, kind: 'link', url: 'https://video.example/watch?v=1' }, BASE, now)?.url).toBe('https://video.example/watch?v=1');
    for (const url of ['http://evil.example/x', 'http://tutor.example/x', 'javascript:alert(1)', 'vscode://Badvoic3.x/y', 'file:///etc/passwd', 'data:text/html,x', 'command:x', 'https://tutor.example@evil.example/', `https://x.example/${'a'.repeat(2000)}`, '', 7, undefined]) {
      expect(parseTutorPush({ ...base, kind: 'link', url }, BASE, now), String(url)).toBeNull();
    }
  });

  it('a second link is dropped when it may not be opened; the push itself stays', () => {
    expect(parseTutorPush({ ...base, link: { url: '/today', title: "Today's page" } }, BASE, now)?.link).toEqual({ url: 'https://tutor.example/today', title: "Today's page" });
    for (const link of [{ url: 'http://evil.example' }, { url: 'javascript:1', title: 'x' }, 'https://x.example', 7, null, {}]) {
      expect(parseTutorPush({ ...base, link }, BASE, now), JSON.stringify(link)).toMatchObject({ id: 'a1', link: null });
    }
  });

  it('a starting file only for a problem, and only the two kinds', () => {
    expect(parseTutorPush({ ...base, starter: 'skeleton' }, BASE, now)?.starter).toBe('skeleton');
    expect(parseTutorPush({ ...base, starter: 'blank' }, BASE, now)?.starter).toBe('blank');
    expect(parseTutorPush({ ...base, starter: 'rm -rf' }, BASE, now)?.starter).toBeNull();
    expect(parseTutorPush({ ...base, kind: 'link', url: '/x', starter: 'skeleton' }, BASE, now)?.starter).toBeNull();
  });

  it('a note has nothing to open, even though an address comes with it', () => {
    expect(parseTutorPush({ ...base, kind: 'link', url: '/home', note: true, title: 'x'.repeat(250) }, BASE, now)).toEqual({ id: 'a1', kind: 'note', problemId: null, title: 'x'.repeat(250), message: 'Do this one now', url: null, starter: null, link: null });
  });

  it('only another site is named', () => {
    expect(otherHost('https://tutor.example/x', BASE)).toBeNull();
    expect(otherHost('https://video.example:8443/x', BASE)).toBe('video.example:8443');
  });

  it('nothing for missing, malformed or expired pushes', () => {
    for (const raw of [null, 'x', { ...base, id: '../../x' }, { ...base, id: '' }, { ...base, kind: 'other' }, { ...base, problem_id: 'x' }, { ...base, problem_id: -1 }, { ...base, expires_at: '2026-12-15T11:59:59Z' }]) {
      expect(parseTutorPush(raw, BASE, now), JSON.stringify(raw)).toBeNull();
    }
  });
});

describe('parseTutorPushes', () => {
  const ids = (raw: { push?: unknown; pushes?: unknown }) => parseTutorPushes(raw, BASE, now).map((p) => p.id);
  it('the whole list in its order; a bad one, an expired one and a repeat are left out', () => {
    expect(ids({ push: base, pushes: [{ ...base, id: 'c' }, { ...base, id: 'b', kind: 'x' }, 7, { ...base, id: 'z', expires_at: '2026-12-15T11:00:00Z' }, base, { ...base, id: 'c' }] })).toEqual(['c', 'a1']);
    expect(ids({ push: null, pushes: [] })).toEqual([]);
    expect(ids({ pushes: Array.from({ length: 50 }, (_, i) => ({ ...base, id: `p${i}` })) })).toHaveLength(20);
  });
  it('a server without the list: its newest push', () => {
    expect(ids({ push: base })).toEqual(['a1']);
    expect(ids({ push: null })).toEqual([]);
    expect(ids({})).toEqual([]);
  });
});
