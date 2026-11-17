import React from 'react';
import type { EditorTab as EditorTabType } from '../../types/editor';
import { X } from 'lucide-react';
import { FileIcon } from '../explorer/FileIcon';
import { useEditorStore } from '../../stores/editorStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { useGitStore } from '../../stores/gitStore';
import { cn } from '../../lib/utils';

interface EditorTabProps {
  tab: EditorTabType;
  isActive: boolean;
}

export const EditorTab: React.FC<EditorTabProps> = ({ tab, isActive }) => {
  const { setActiveTab, closeTab } = useEditorStore();
  const { writeFile } = useFileSystemStore();

  const handleClose = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (tab.isModified) {
      const saveFirst = window.confirm(
        `'${tab.name}' has unsaved changes. Do you want to save before closing? Click OK to save, Cancel to discard changes.`
      );
      if (saveFirst && tab.content !== undefined) {
        await writeFile(tab.path, tab.content);
      }
    }
    closeTab(tab.id);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
      handleClose(e);
    }
  };

  return (
    <div
      onClick={() => {
        useGitStore.getState().closeDiff();
        useGitStore.getState().closeConflictResolver();
        setActiveTab(tab.id);
      }}
      onMouseDown={handleMouseDown}
      className={cn(
        'group h-full px-3 flex items-center gap-2 border-r border-vscode-border/40 text-xs cursor-pointer min-w-[120px] max-w-[200px] select-none transition-colors shrink-0',
        isActive
          ? 'bg-vscode-editor text-vscode-text border-t-2 border-t-vscode-accent'
          : 'bg-vscode-tabInactive text-vscode-textMuted hover:bg-vscode-tabHover hover:text-vscode-text'
      )}
    >
      <FileIcon name={tab.name} size={14} />
      <span className="truncate flex-1">{tab.name}</span>

      {tab.isModified ? (
        <span
          title="Unsaved changes"
          className="w-2 h-2 rounded-full bg-vscode-accent group-hover:hidden shrink-0"
        />
      ) : null}

      <button
        type="button"
        onClick={handleClose}
        title="Close (Ctrl/Cmd+W)"
        className={cn(
          'p-0.5 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-vscode-activeText shrink-0 transition-opacity',
          tab.isModified
            ? 'hidden group-hover:flex items-center justify-center'
            : 'opacity-0 group-hover:opacity-100 flex items-center justify-center'
        )}
      >
        <X size={12} />
      </button>
    </div>
  );
};
