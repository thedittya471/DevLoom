import type { EditorTab, EditorPosition, EditorRange, EditorSelection, EditorSettings } from '@web-code-editor/shared';

export type { EditorTab, EditorPosition, EditorRange, EditorSelection, EditorSettings };

export interface OpenFilePayload {
  id: string;
  path: string;
  name: string;
  content?: string;
  language?: string;
}
