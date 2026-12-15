import * as vscode from 'vscode';
import { type LensItem } from '../flows/codeLens';

/** VS Code's side of the optional lenses above the code (`src/flows/codeLens.ts` decides them). */
export class GraderCodeLens implements vscode.CodeLensProvider {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.changed.event;

  constructor(private readonly itemsFor: (uri: vscode.Uri) => LensItem[]) {}

  refresh(): void {
    this.changed.fire();
  }

  provideCodeLenses(doc: vscode.TextDocument): vscode.CodeLens[] {
    const top = new vscode.Range(0, 0, 0, 0);
    return this.itemsFor(doc.uri).map((l) => new vscode.CodeLens(top, { title: l.title, command: l.command, tooltip: l.tooltip }));
  }

  dispose(): void {
    this.changed.dispose();
  }
}
