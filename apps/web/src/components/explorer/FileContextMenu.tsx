import React, { useEffect, useRef } from 'react';
import type { NodeApi } from 'react-arborist';
import type { FSNode } from '../../types/fileSystem';
import { FilePlus, FolderPlus, Edit2, Trash2, Copy } from 'lucide-react';

interface FileContextMenuProps {
  x: number;
  y: number;
  node: NodeApi<FSNode> | null;
  onClose: () => void;
  onNewFile: (parentPath: string) => void;
  onNewFolder: (parentPath: string) => void;
  onRename: (node: NodeApi<FSNode>) => void;
  onDelete: (node: NodeApi<FSNode>) => void;
}

export const FileContextMenu: React.FC<FileContextMenuProps> = ({
  x,
  y,
  node,
  onClose,
  onNewFile,
  onNewFolder,
  onRename,
  onDelete,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const getTargetParentPath = () => {
    if (!node) return '/';
    if (!node.isLeaf) return node.data.path;
    const path = node.data.path;
    return path.substring(0, path.lastIndexOf('/')) || '/';
  };

  const handleCopyPath = () => {
    if (!node) return;
    navigator.clipboard.writeText(node.data.path);
    onClose();
  };

  const handleCopyRelativePath = () => {
    if (!node) return;
    const rel = node.data.path.replace(/^\//, '');
    navigator.clipboard.writeText(rel);
    onClose();
  };

  const clampedX = Math.min(x, window.innerWidth - 190);
  const clampedY = Math.min(y, window.innerHeight - 220);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        ref={menuRef}
        style={{ left: clampedX, top: clampedY }}
        onClick={(e) => e.stopPropagation()}
        className="fixed w-48 bg-vscode-menuBg border border-vscode-menuBorder shadow-2xl rounded text-xs text-vscode-text py-1 select-none"
      >
        <button
          className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-vscode-selected hover:text-white text-left transition-colors"
          onClick={() => {
            onNewFile(getTargetParentPath());
            onClose();
          }}
        >
          <FilePlus size={14} className="shrink-0" />
          <span>New File</span>
        </button>

        <button
          className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-vscode-selected hover:text-white text-left transition-colors"
          onClick={() => {
            onNewFolder(getTargetParentPath());
            onClose();
          }}
        >
          <FolderPlus size={14} className="shrink-0" />
          <span>New Folder</span>
        </button>

        {node && (
          <>
            <div className="my-1 border-t border-vscode-border" />

            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-vscode-selected hover:text-white text-left transition-colors"
              onClick={() => {
                onRename(node);
                onClose();
              }}
            >
              <Edit2 size={14} className="shrink-0" />
              <span>Rename</span>
              <span className="ml-auto text-[10px] text-vscode-textMuted">Enter</span>
            </button>

            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-vscode-selected hover:text-white text-left transition-colors"
              onClick={() => {
                onDelete(node);
                onClose();
              }}
            >
              <Trash2 size={14} className="shrink-0" />
              <span>Delete</span>
            </button>

            <div className="my-1 border-t border-vscode-border" />

            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-vscode-selected hover:text-white text-left transition-colors"
              onClick={handleCopyPath}
            >
              <Copy size={14} className="shrink-0" />
              <span>Copy Path</span>
            </button>

            <button
              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-vscode-selected hover:text-white text-left transition-colors"
              onClick={handleCopyRelativePath}
            >
              <Copy size={14} className="shrink-0" />
              <span>Copy Relative Path</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
