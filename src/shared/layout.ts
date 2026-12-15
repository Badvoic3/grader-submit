/**
 * Panel layout (settings `cedtGrader.panel.sections`: which sections to hide; `cedtGrader.panel.compact`).
 * No `vscode` import: the host validates the setting, the webview applies it.
 */
export const SECTION_IDS = ['account', 'current', 'result', 'history', 'trophies', 'problems'] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** Sections to show, in order: known ids only, no duplicates; an empty list means all (default order). */
export function normalizeSections(raw: unknown): SectionId[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: SectionId[] = [];
  for (const x of list) if ((SECTION_IDS as readonly string[]).includes(x) && !out.includes(x as SectionId)) out.push(x as SectionId);
  return out.length ? out : [...SECTION_IDS];
}

/** Shown whatever the setting says: Account (the login form, then the ⋯ menu) and the current-problem card. */
const ALWAYS: readonly SectionId[] = ['account', 'current'];

/**
 * What the panel shows, in the fixed v2 order (layout A): the setting only hides sections.
 * An order from an older version is read but no longer moves them.
 */
export function visibleSections(sections: readonly SectionId[]): SectionId[] {
  const chosen = normalizeSections(sections);
  return SECTION_IDS.filter((id) => ALWAYS.includes(id) || chosen.includes(id));
}
