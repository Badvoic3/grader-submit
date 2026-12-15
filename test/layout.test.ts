import { describe, expect, it } from 'vitest';
import { normalizeSections, SECTION_IDS, visibleSections } from '../src/shared/layout';

describe('panel sections setting', () => {
  it('keeps known ids in the given order, drops unknown and duplicate ones; empty or invalid → all', () => {
    expect(normalizeSections(['problems', 'current', 'bogus', 'current'])).toEqual(['problems', 'current']);
    expect(normalizeSections([])).toEqual([...SECTION_IDS]);
    expect(normalizeSections('current')).toEqual([...SECTION_IDS]);
    expect(normalizeSections(undefined)).toEqual([...SECTION_IDS]);
  });

  it('Account and the current-problem card are always shown; never twice', () => {
    expect(visibleSections(['current', 'problems'])).toEqual(['account', 'current', 'problems']);
    expect(visibleSections(['current', 'account'])).toEqual(['account', 'current']);
    expect(visibleSections(['problems'])).toEqual(['account', 'current', 'problems']);
    expect(visibleSections([])).toEqual([...SECTION_IDS]);
  });

  it('the order is fixed (layout A): an older reordered list only hides sections', () => {
    expect(visibleSections(['problems', 'history', 'result', 'current', 'account'])).toEqual(['account', 'current', 'result', 'history', 'problems']);
    expect(visibleSections(['trophies', 'result'])).toEqual(['account', 'current', 'result', 'trophies']);
  });
});
