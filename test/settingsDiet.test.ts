import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** v2 "simple by default": few everyday settings up front, rarely used commands out of the Command Palette. */
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));
const sections: { title: string; order: number; properties: Record<string, { order?: number }> }[] = pkg.contributes.configuration;
const palette: { command: string; when?: string }[] = pkg.contributes.menus.commandPalette;

const EVERYDAY = ['username', 'baseUrl', 'displayLanguage', 'defaultLanguage', 'confirmBeforeSubmit', 'saveBeforeSubmit', 'attachments.saveTo', 'fun.enabled'].map((k) => `cedtGrader.${k}`);

describe('settings', () => {
  it('come in two groups: the everyday ones first, the rest under Advanced', () => {
    expect(sections.map((s) => [s.title, s.order])).toEqual([['%config.title%', 1], ['%config.advancedTitle%', 2]]);
    expect(Object.keys(sections[0].properties)).toEqual(EVERYDAY);
  });

  it('are each listed once and keep a fixed order inside their group', () => {
    const keys = sections.flatMap((s) => Object.keys(s.properties));
    expect(new Set(keys).size).toBe(keys.length);
    for (const s of sections) expect(Object.values(s.properties).map((p) => p.order)).toEqual(Object.keys(s.properties).map((_, i) => i + 1));
  });

  it('keep every name older versions wrote (a setting is never renamed)', () => {
    const keys = sections.flatMap((s) => Object.keys(s.properties));
    for (const k of ['cedtGrader.panel.sections', 'cedtGrader.panel.compact', 'cedtGrader.panel.look', 'cedtGrader.panel.topicClickOrder', 'cedtGrader.pollIntervalSeconds',
      'cedtGrader.revealResultAfterSubmit', 'cedtGrader.statementBeside', 'cedtGrader.explorer.colors', 'cedtGrader.cacheMaxMB', 'cedtGrader.debugRequests', 'cedtGrader.fun.breakScene']) {
      expect(keys).toContain(k);
    }
  });
});

describe('Command Palette', () => {
  const when = (command: string) => palette.find((p) => p.command === command)?.when;

  it('leaves out the per-scene break commands and Play Celebration (Take a Break uses the scene setting)', () => {
    for (const s of ['sand', 'donut3d', 'donut2d', 'breathe', 'swarm']) expect(when(`cedtGrader.takeBreak.${s}`)).toBe('cedtGrader.devMode');
    expect(when('cedtGrader.playCelebration')).toBe('cedtGrader.devMode');
    expect(when('cedtGrader.takeBreak')).toBeUndefined();
  });

  it('offers Test My Code in place of Run Tests and the two Load commands (the Test view keeps its own buttons)', () => {
    expect(palette.some((p) => p.command === 'cedtGrader.testMyCode')).toBe(false);
    for (const c of ['runTests', 'loadTestcases', 'loadSampleCases']) expect(when(`cedtGrader.${c}`)).toBe('cedtGrader.devMode');
    expect(when('cedtGrader.openTests')).toBeUndefined();
  });

  it('lists Show Request Log only while request logging is on, and the crash test only in development', () => {
    expect(when('cedtGrader.showRequestLog')).toBe('config.cedtGrader.debugRequests || cedtGrader.devMode');
    expect(when('cedtGrader.testCrashReport')).toBe('cedtGrader.devMode');
  });

  it('every hidden command still exists (keybindings and the panel can run it)', () => {
    const ids = new Set(pkg.contributes.commands.map((c: { command: string }) => c.command));
    for (const p of palette) expect(ids.has(p.command), p.command).toBe(true);
  });
});
