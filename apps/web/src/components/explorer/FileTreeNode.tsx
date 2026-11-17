import React, { useContext, useRef } from 'react';
import type { NodeRendererProps } from 'react-arborist';
import type { FSNode } from '../../types/fileSystem';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { FileIcon } from './FileIcon';
import { FileTreeContext } from './FileTreeContext';
import { useEditorStore } from '../../stores/editorStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { uploadDataTransfer } from '../../services/fileUploadService';

export function FileTreeNode({
  style,
  node,
  dragHandle,
}: NodeRendererProps<FSNode>) {
  const { onContextMenu, onSubmitTemp, onCancelTemp } = useContext(FileTreeContext);
  const { openFile } = useEditorStore();
  const { readFile } = useFileSystemStore();
  const inputRef = useRef<HTMLInputElement>(null);

  const isTemporary = node.data.id === '__creating__';

  const handleDoubleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isTemporary) return;

    if (node.isLeaf) {
      const content = await readFile(node.data.path);
      openFile({
        id: node.data.path,
        path: node.data.path,
        name: node.data.name,
        language: node.data.language,
        content,
      });
    } else {
      node.toggle();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'F2' && !isTemporary) {
      e.preventDefault();
      e.stopPropagation();
      node.edit();
    }
  };

  let rowBg = 'hover:bg-vscode-hover/60 text-vscode-text';
  if (node.isSelected) {
    rowBg = node.isFocused
      ? 'bg-vscode-selected text-white'
      : 'bg-vscode-hover text-vscode-text font-medium';
  }
  if (node.willReceiveDrop) {
    rowBg += ' ring-1 ring-vscode-focus bg-vscode-hover';
  }

  if (isTemporary) {
    return (
      <div
        style={style}
        className="flex items-center gap-1.5 px-2 py-0.5 text-xs select-none"
      >
        <span className="w-3.5 shrink-0" />
        <FileIcon
          name={node.data.type === 'file' ? 'file.txt' : ''}
          isDirectory={node.data.type === 'directory'}
          size={15}
        />
        <input
          ref={inputRef}
          autoFocus
          className="bg-vscode-inputBg text-vscode-text border border-vscode-focus outline-none text-xs px-1 py-0.5 rounded w-full"
          placeholder={node.data.type === 'file' ? 'file name' : 'folder name'}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onSubmitTemp?.(e.currentTarget.value);
            } else if (e.key === 'Escape') {
              onCancelTemp?.();
            }
          }}
          onBlur={(e) => {
            if (e.currentTarget.value.trim()) {
              onSubmitTemp?.(e.currentTarget.value);
            } else {
              onCancelTemp?.();
            }
          }}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    );
  }

  if (node.isEditing) {
    return (
      <div
        style={style}
        className="flex items-center gap-1.5 px-2 py-0.5 text-xs select-none"
      >
        <span className="w-3.5 shrink-0" />
        <FileIcon
          name={node.data.name}
          isDirectory={!node.isLeaf}
          isOpen={node.isOpen}
          size={15}
        />
        <input
          ref={(el) => el && el.focus()}
          defaultValue={node.data.name}
          className="bg-vscode-inputBg text-vscode-text border border-vscode-focus outline-none text-xs px-1 py-0.5 rounded w-full"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              node.submit(e.currentTarget.value);
            } else if (e.key === 'Escape') {
              node.reset();
            }
          }}
          onBlur={(e) => {
            node.submit(e.currentTarget.value);
          }}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    );
  }

  return (
    <div
      ref={dragHandle}
      style={style}
      className={`group flex items-center gap-1 px-1 py-0.5 text-xs rounded-sm cursor-pointer ${rowBg}`}
      onClick={(e) => node.handleClick(e)}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => onContextMenu(e, node)}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files') && !node.isLeaf) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onDrop={async (e) => {
        if (e.dataTransfer.types.includes('Files') && !node.isLeaf) {
          e.preventDefault();
          e.stopPropagation();
          await uploadDataTransfer(e.dataTransfer, node.data.path);
        }
      }}
      tabIndex={-1}
    >
      {!node.isLeaf ? (
        <button
          type="button"
          className="p-0.5 text-vscode-textMuted hover:text-white shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            node.toggle();
          }}
        >
          {node.isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
      ) : (
        <span className="w-[18px] shrink-0" />
      )}

      <FileIcon
        name={node.data.name}
        isDirectory={!node.isLeaf}
        isOpen={node.isOpen}
        size={15}
      />

      <span className="truncate ml-1 font-normal select-none">
        {node.data.name}
      </span>
    </div>
  );
}
