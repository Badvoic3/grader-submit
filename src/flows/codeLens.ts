/**
 * Optional Test · Submit · Read problem above the code (v2.0.0 step 5b, setting `cedtGrader.editor.codeLens`, off by
 * default). The lenses mirror the panel's card: shown only on the open file while its problem is known and the
 * account is logged in, and they run the same commands. No `vscode` import; nothing here makes a request.
 */
import { S } from '../shared/strings';

export interface LensInput {
  enabled: boolean;
  loggedIn: boolean;
  /** The document asked about is the open file the panel shows. */
  isOpenFile: boolean;
  hasProblem: boolean;
  /** A submission is being graded (Submit would only say so). */
  grading: boolean;
}

export interface LensItem {
  title: string;
  command: string;
  tooltip: string;
}

export function lensItems(i: LensInput): LensItem[] {
  if (!i.enabled || !i.loggedIn || !i.isOpenFile || !i.hasProblem) return [];
  return [
    { title: `$(play) ${S.lens.test}`, command: 'cedtGrader.testMyCode', tooltip: S.lens.testTip },
    i.grading
      ? { title: `$(loading~spin) ${S.lens.grading}`, command: 'cedtGrader.showLastResult', tooltip: S.lens.gradingTip }
      : { title: `$(cloud-upload) ${S.lens.submit}`, command: 'cedtGrader.submit', tooltip: S.lens.submitTip },
    { title: `$(file-pdf) ${S.lens.read}`, command: 'cedtGrader.openStatement', tooltip: S.lens.readTip },
  ];
}

/** What decides the lenses for the open file: refresh VS Code's lenses only when this changes. */
export function lensKey(i: Omit<LensInput, 'isOpenFile'> & { file: string | null }): string {
  return JSON.stringify([i.enabled, i.loggedIn, i.file, i.hasProblem, i.grading]);
}
