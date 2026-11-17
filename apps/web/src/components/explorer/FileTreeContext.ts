import { createContext } from 'react';
import type { NodeApi } from 'react-arborist';
import type { FSNode } from '../../types/fileSystem';

export interface FileTreeContextValue {
  onContextMenu: (e: React.MouseEvent, node: NodeApi<FSNode>) => void;
  onSubmitTemp?: (value: string) => void;
  onCancelTemp?: () => void;
}

export const FileTreeContext = createContext<FileTreeContextValue>({
  onContextMenu: () => {},
});
