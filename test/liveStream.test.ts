/** The tutoring server's live connection: what it asks for, when it reconnects, and when it must not exist. */
import { describe, expect, it } from 'vitest';
import { DataService } from '../src/data/dataService';
import { gradingStep } from '../src/flows/results';
import { LiveStream } from '../src/data/liveStream';
import { GraderClient } from '../src/grader';
import { AuthError, NetworkError } from '../src/grader/errors';
import { eventNames } from '../src/grader/eventStream';
import { STREAM } from '../src/shared/constants';
import { FakeGrader } from './fakeServer';

const LIVE = '/api/v1/tutor/live';
const EVENTS = '/api/v1/tutor/live/events';
const LIST = '/api/v1/problems';
const push = { id: 'a1', kind: 'problem', problem_id: 201, title: 'p_ai', message: 'Now', expires_at: '2099-01-01T00:00:00Z' };

const settle = async () => {
  for (let i = 0; i < 25; i++) await new Promise((r) => setTimeout(r, 0));
};

function clock() {
  const t = { now: Date.parse('2026-12-20T12:00:00Z'), timers: [] as { fn: () => void; at: number; ms: number; off: boolean }[] };
  return {
    t,
    now: () => t.now,
    setTimer: (fn: () => void, ms: number) => {
      const h = { fn, at: t.now + ms, ms, off: false };
      t.timers.push(h);
      return h;
    },
    clearTimer: (h: unknown) => void ((h as { off: boolean }).off = true),
    waiting: () => t.timers.filter((x) => !x.off).map((x) => x.ms),
    advance: async (ms: number) => {
      t.now += ms;
      for (const h of [...t.timers]) if (!h.off && h.at <= t.now) { h.off = true; h.fn(); }
      await settle();
    },
  };
}

async function setup(opts: { live?: unknown; stream?: FakeGrader['stream'] } = {}) {
  const server = new FakeGrader();
  server.live = 'live' in opts ? opts.live : null;
  server.stream = opts.stream ?? 'open';
  const c = clock();
  const client = new GraderClient({
    baseUrl: 'https://grader.test',
    getStoredCredentials: async () => ({ username: 'student', password: 'pw' }),
    fetch: server.fetch,
    now: () => new Date(c.now()),
    sleep: async () => {},
  });
  await client.login({ username: 'student', password: 'pw' });
  const errors: unknown[] = [];
  const data = new DataService({ client: () => client, canFetch: () => true, now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer });
  data.onError = (e) => void errors.push(e);
  let matched = 0;
  data.onProblemsLoaded = () => void matched++;
  data.setVisible(true);
  await data.loadProblems();
  await settle();
  server.requests = [];
  matched = 0;
  return { server, data, c, errors, api: (p: string) => server.count('GET', p), matched: () => matched, open: () => server.streams.filter((s) => !s.closed) };
}

describe('gradingStep', () => {
  it('says only what the status says', () => {
    expect(['submitted', 'compilation_success', 'evaluating', 'grading', 'rejudge'].map(gradingStep)).toEqual(['queued', 'compiled', 'tests', 'tests', 'working']);
  });
});

describe('eventNames', () => {
  const read = (...chunks: string[]) => {
    const got: string[] = [];
    const feed = eventNames((n) => got.push(n));
    for (const c of chunks) feed(c);
    return got;
  };
  it('names only, however the pieces are cut and whatever the line ends', () => {
    expect(read(': ok\n\n', 'event: push\ndata: {}\n\n')).toEqual(['push']);
    expect(read('event: pu', 'sh\r', '\ndata: {}\r\n\r', '\nevent:problems\n\n')).toEqual(['push', 'problems']);
    expect(read('retry: 4000\n\nid: 3\n\ndata: x\n\n')).toEqual(['message']);
    expect(read('event: push\ndata: {}\n')).toEqual([]); // not finished
  });
  it('an endless line is not kept', () => {
    expect(read('data: ' + 'x'.repeat(100_000), '\n\nevent: push\n\n')).toEqual(['message', 'push']);
  });
});

describe('live connection: pushes and released problems', () => {
  it('a push shows when the server says so, without waiting for any other event', async () => {
    const { server, data, api } = await setup();
    expect(data.livePushes()).toEqual([]);
    server.live = push;
    server.streams[0].send('event: push\ndata: {}\n\n');
    await settle();
    expect(data.livePushes()).toMatchObject([{ id: 'a1' }]);
    expect(api(LIVE)).toBe(1);
    expect(api(LIST)).toBe(0); // it is in the list already
    server.live = null; // taken back
    server.streams[0].send('event: push\ndata: {}\n\n');
    await settle();
    expect(data.livePushes()).toEqual([]);
  });

  it('a push during the answer to the last one is asked for again, and a burst is not asked one by one', async () => {
    const { server, data, api } = await setup();
    for (let i = 0; i < 6; i++) server.streams[0].send('event: push\n\n');
    server.live = push;
    await settle();
    expect(data.livePushes()).toMatchObject([{ id: 'a1' }]);
    expect(api(LIVE)).toBeLessThanOrEqual(2);
  });

  it('Open or ✕ is final: a late answer does not bring the push back', async () => {
    const { server, data } = await setup({ live: push });
    await data.markLiveSeen('a1');
    server.streams[0].send('event: push\n\n'); // the fake server still answers with it
    await settle();
    expect(data.livePushes()).toEqual([]);
  });

  it('Dismiss all: each one told once, then one request however many events the server sends; one that arrives meanwhile stays', async () => {
    const many = ['d', 'c', 'b', 'a'].map((id) => ({ ...push, id }));
    const { server, data, api } = await setup({ live: many });
    expect(data.livePushes().map((p) => p.id)).toEqual(['d', 'c', 'b', 'a']);
    const done = data.markLiveSeen('d', 'c', 'b', 'a', 'unknown');
    expect(data.livePushes()).toEqual([]);
    server.live = [{ ...push, id: 'e' }, ...many];
    for (let i = 0; i < 4; i++) server.streams[0].send('event: push\n\n');
    await done;
    await settle();
    expect(server.liveSeen).toEqual(['d', 'c', 'b', 'a']);
    expect(api(LIVE)).toBe(1);
    expect(data.livePushes().map((p) => p.id)).toEqual(['e']);
  });

  it('Dismiss all stops when the account changes: nothing goes to the next one', async () => {
    const { server, data } = await setup({ live: ['b', 'a'].map((id) => ({ ...push, id })) });
    const done = data.markLiveSeen('b', 'a');
    data.clear();
    await done;
    expect(server.liveSeen).toEqual(['b']);
  });

  it('problems released in a burst reload the list once, and the open file is matched again only if it changed', async () => {
    const { server, api, c, matched } = await setup();
    for (let i = 0; i < 10; i++) server.streams[0].send('event: problems\n\n');
    await settle();
    expect(api(LIST)).toBe(0);
    await c.advance(STREAM.problemsDebounceMs);
    expect(api(LIST)).toBe(1);
    expect(matched()).toBe(0);
    server.problems.push({ ...server.problems[1], id: 300, name: 'new_one' });
    server.streams[0].send('event: problems\n\n');
    await settle();
    await c.advance(STREAM.problemsDebounceMs);
    expect(api(LIST)).toBe(1); // not twice within 5 s
    await c.advance(STREAM.problemsEveryMs);
    expect(api(LIST)).toBe(2);
    expect(matched()).toBe(1);
    expect(server.count('GET', '/main/list')).toBe(0);
  });

  it('a push for a problem that is not in the list loads the list once', async () => {
    const { server, data, api } = await setup();
    server.live = { ...push, problem_id: 999 };
    for (let i = 0; i < 3; i++) {
      server.streams[0].send('event: push\n\n');
      await settle();
    }
    expect(data.livePushes()).toMatchObject([{ problemId: 999 }]);
    expect(api(LIST)).toBe(1);
  });

  it('unknown events are ignored', async () => {
    const { server } = await setup();
    server.streams[0].send('event: later\ndata: 1\n\ndata: x\n\n');
    await settle();
    expect(server.requests).toEqual([]);
  });
});

describe('live connection: when it exists', () => {
  it('never on a regular grader, and once on a tutoring server without it', async () => {
    const regular = await setup({ live: 404 });
    expect(regular.server.streams).toHaveLength(0);
    regular.data.setVisible(false);
    regular.data.setVisible(true);
    await settle();
    expect(regular.api(EVENTS)).toBe(0);
    for (const status of [404, 204]) {
      const old = await setup({ stream: status });
      old.data.setVisible(false);
      old.data.setVisible(true);
      await old.data.lookForTutor();
      await settle();
      expect(old.api(EVENTS), String(status)).toBe(0); // asked once, before the count started
      expect(old.c.waiting()).toEqual([]);
    }
  });

  it('closed while the panel is hidden; open again, with one look, when it is shown', async () => {
    const { server, data, open, api, c } = await setup();
    expect(open()).toHaveLength(1);
    data.setVisible(false);
    await settle();
    expect(open()).toHaveLength(0);
    expect(c.waiting()).toEqual([]);
    expect(server.requests).toEqual([]);
    server.live = push;
    data.setVisible(true);
    await settle();
    expect(open()).toHaveLength(1);
    expect(api(EVENTS)).toBe(1);
    expect(data.livePushes()).toMatchObject([{ id: 'a1' }]);
    expect(api(LIST)).toBe(0); // younger than a minute
  });

  it('back after more than a minute: the list is loaded again, once (tutoring server only)', async () => {
    const { data, api, c } = await setup();
    data.setVisible(false);
    await c.advance(STREAM.problemsOldMs + 1);
    data.setVisible(true);
    await settle();
    expect(api(LIST)).toBe(1);
    await data.lookForTutor();
    expect(api(LIST)).toBe(1);
    const regular = await setup({ live: 404 });
    await regular.c.advance(STREAM.problemsOldMs * 10);
    await regular.data.lookForTutor();
    await settle();
    expect(regular.server.requests).toEqual([]);
  });

  it('another account: the old connection is closed', async () => {
    const { data, open } = await setup();
    data.clear();
    await settle();
    expect(open()).toHaveLength(0);
  });

  it('dispose closes it', async () => {
    const { data, open } = await setup();
    data.dispose();
    await settle();
    expect(open()).toHaveLength(0);
  });

  it('an expired token logs in again once; a refused password is reported and not tried in a loop', async () => {
    const { server, data, c, errors, open } = await setup();
    server.validTokens.clear();
    server.streams[0].end();
    await settle();
    await c.advance(STREAM.retryMaxMs);
    expect(open()).toHaveLength(1);
    expect(server.count('POST', '/api/v1/auth/login')).toBe(1);
    server.validTokens.clear();
    server.password = 'changed';
    server.requests = [];
    server.streams.at(-1)!.end();
    await settle();
    for (let i = 0; i < 10; i++) await c.advance(STREAM.retryMaxMs * 2);
    expect(server.count('POST', '/api/v1/auth/login')).toBe(1);
    expect(errors).toHaveLength(1);
    expect(data.livePushes()).toEqual([]);
  });
});

describe('LiveStream: trying again', () => {
  function stream(connect: (n: number) => Promise<'ended' | 'unsupported'>, opened = false) {
    const c = clock();
    let n = 0;
    const s = new LiveStream({
      connect: (onEvent) => {
        if (opened) onEvent('open');
        return connect(++n);
      },
      onEvent: () => {}, now: c.now, setTimer: c.setTimer, clearTimer: c.clearTimer, random: () => 0.5,
    });
    return { s, c, n: () => n };
  }
  const down = async () => { throw new NetworkError('x', 'unreachable'); };

  it('waits 4 s, doubling to 60 s, then gives up until another request succeeds', async () => {
    const { s, c, n } = stream(down);
    s.start();
    await settle();
    const waits: number[] = [];
    while (c.waiting().length) {
      waits.push(c.waiting()[0]);
      await c.advance(c.waiting()[0]);
    }
    expect(waits).toEqual([4, 8, 16, 32, 60, 60, 60, 60].map((x) => x * 1000));
    expect(n()).toBe(9);
    await c.advance(3_600_000);
    expect(n()).toBe(9);
    s.resume();
    await settle();
    expect(n()).toBe(10);
  });

  it('a server that hangs up at once is not hammered', async () => {
    const { s, c } = stream(async () => 'ended', true);
    s.start();
    await settle();
    await c.advance(4000);
    expect(c.waiting()).toEqual([8000]);
  });

  it('a login problem stops it at once, and resume() does not restart it', async () => {
    const { s, c, n } = stream(async () => { throw new AuthError('no', 'wrong-password'); });
    s.start();
    await settle();
    s.resume();
    await settle();
    expect(n()).toBe(1);
    expect(c.waiting()).toEqual([]);
  });

  it('stop cancels the wait; resume() after stop does nothing', async () => {
    const { s, c, n } = stream(down);
    s.start();
    await settle();
    s.stop();
    s.resume();
    await c.advance(600_000);
    expect(n()).toBe(1);
  });
});
