import type { FSNode, FSEntryType, FileStat, FSOperationResult } from '@web-code-editor/shared';

export type { FSNode, FSEntryType, FileStat, FSOperationResult };

export interface FileTreeContextAction {
  type: 'new-file' | 'new-folder' | 'rename' | 'delete' | 'copy-path';
  targetNode?: FSNode;
}
