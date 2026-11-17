import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Tree, type TreeApi, type NodeApi } from 'react-arborist';
import type { FSNode } from '../../types/fileSystem';
import { FilePlus, FolderPlus, RefreshCw, ChevronsDownUp, Download, Upload } from 'lucide-react';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { useEditorStore } from '../../stores/editorStore';
import { getLanguageFromExt, joinPaths } from '@web-code-editor/shared';
import { FileTreeNode } from './FileTreeNode';
import { FileContextMenu } from './FileContextMenu';
import { FileTreeContext } from './FileTreeContext';
import { exportProject, importProject } from '../../services/zipService';

function injectCreatingNode(
  nodes: FSNode[],
  creating: { parentPath: string; type: 'file' | 'directory' } | null
): FSNode[] {
  if (!creating) return nodes;

  const tempNode: FSNode = {
    id: '__creating__',
    name: '',
    type: creating.type,
    path: joinPaths(creating.parentPath, '__creating__'),
    parentId: creating.parentPath === '/' ? null : creating.parentPath,
    children: creating.type === 'directory' ? [] : undefined,
  };

  if (creating.parentPath === '/' || !creating.parentPath) {
    return [tempNode, ...nodes];
  }

  function insert(list: FSNode[]): FSNode[] {
    return list.map((item) => {
      if (item.path === creating!.parentPath && item.type === 'directory') {
        return {
          ...item,
          children: [tempNode, ...(item.children || [])],
        };
      }
      if (item.children && item.children.length > 0) {
        return {
          ...item,
          children: insert(item.children),
        };
      }
      return item;
    });
  }

  return insert(nodes);
}

export const FileTree: React.FC = () => {
  const treeRef = useRef<TreeApi<FSNode>>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dimensions, setDimensions] = useState({ width: 240, height: 400 });
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);

  const {
    fileTree,
    loadTree,
    createFile,
    createFolder,
    deleteNode,
    renameNode,
    moveNode,
    readFile,
    isLoading,
  } = useFileSystemStore();

  const { openTabs, closeTab, openFile } = useEditorStore();

  const [creating, setCreating] = useState<{
    parentPath: string;
    type: 'file' | 'directory';
  } | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: NodeApi<FSNode> | null;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width, height });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const displayTree = useMemo(
    () => injectCreatingNode(fileTree, creating),
    [fileTree, creating]
  );

  const handleStartCreate = useCallback(
    (type: 'file' | 'directory', targetPath?: string) => {
      let resolvedPath = targetPath;
      if (!resolvedPath) {
        const selected = treeRef.current?.selectedNodes[0];
        if (selected) {
          resolvedPath = !selected.isLeaf
            ? selected.data.path
            : selected.data.path.substring(0, selected.data.path.lastIndexOf('/')) || '/';
        } else {
          resolvedPath = '/';
        }
      }

      if (resolvedPath !== '/') {
        treeRef.current?.open(resolvedPath);
      }
      setCreating({ parentPath: resolvedPath, type });
    },
    []
  );

  const handleSubmitCreating = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed || !creating) {
        setCreating(null);
        return;
      }

      const { parentPath, type } = creating;
      setCreating(null);

      if (type === 'file') {
        const node = await createFile(parentPath, trimmed);
        if (node) {
          const content = await readFile(node.path);
          openFile({
            id: node.path,
            path: node.path,
            name: node.name,
            language: node.language || getLanguageFromExt(node.name),
            content,
          });
        }
      } else {
        await createFolder(parentPath, trimmed);
      }
    },
    [creating, createFile, createFolder, readFile, openFile]
  );

  const handleCancelCreating = useCallback(() => {
    setCreating(null);
  }, []);

  const handleRename = useCallback(
    async ({
      name,
      node,
    }: {
      id: string;
      name: string;
      node: NodeApi<FSNode>;
    }) => {
      const trimmed = name.trim();
      if (!trimmed || trimmed === node.data.name) return;

      const oldPath = node.data.path;
      await renameNode(oldPath, trimmed);

      const dir = oldPath.substring(0, oldPath.lastIndexOf('/')) || '/';
      const newPath = joinPaths(dir, trimmed);

      const openTab = openTabs.find((tab) => tab.path === oldPath);
      if (openTab) {
        closeTab(openTab.id);
        const content = await readFile(newPath);
        openFile({
          id: newPath,
          path: newPath,
          name: trimmed,
          language: getLanguageFromExt(trimmed),
          content,
        });
      }
    },
    [renameNode, openTabs, closeTab, readFile, openFile]
  );

  const handleDelete = useCallback(
    async ({ nodes }: { nodes: NodeApi<FSNode>[] }) => {
      if (nodes.length === 0) return;
      const names = nodes.map((n) => n.data.name).join(', ');
      if (!window.confirm(`Are you sure you want to delete ${names}?`)) return;

      for (const node of nodes) {
        const targetPath = node.data.path;
        await deleteNode(targetPath);
        const tabsToClose = openTabs.filter(
          (tab) => tab.path === targetPath || tab.path.startsWith(`${targetPath}/`)
        );
        tabsToClose.forEach((tab) => closeTab(tab.id));
      }
    },
    [deleteNode, openTabs, closeTab]
  );

  const handleContextMenuDelete = useCallback(
    async (node: NodeApi<FSNode>) => {
      if (!window.confirm(`Are you sure you want to delete '${node.data.name}'?`)) return;
      const targetPath = node.data.path;
      await deleteNode(targetPath);
      const tabsToClose = openTabs.filter(
        (tab) => tab.path === targetPath || tab.path.startsWith(`${targetPath}/`)
      );
      tabsToClose.forEach((tab) => closeTab(tab.id));
    },
    [deleteNode, openTabs, closeTab]
  );

  const handleMove = useCallback(
    async ({
      dragNodes,
      parentNode,
    }: {
      dragNodes: NodeApi<FSNode>[];
      parentNode: NodeApi<FSNode> | null;
    }) => {
      let targetDir = '/';
      if (parentNode) {
        if (!parentNode.isLeaf) {
          targetDir = parentNode.data.path;
        } else {
          const p = parentNode.data.path;
          targetDir = p.substring(0, p.lastIndexOf('/')) || '/';
        }
      }

      for (const node of dragNodes) {
        await moveNode(node.data.path, targetDir);
      }
    },
    [moveNode]
  );

  const handleNodeContextMenu = useCallback(
    (e: React.MouseEvent, node: NodeApi<FSNode>) => {
      e.preventDefault();
      e.stopPropagation();
      node.select();
      setContextMenu({ x: e.clientX, y: e.clientY, node });
    },
    []
  );

  const handleContainerContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, node: null });
  }, []);

  const handleExportZip = useCallback(async () => {
    await exportProject('workspace.zip');
  }, []);

  const handleFileInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        await importProject(file);
        e.target.value = '';
      }
    },
    []
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      e.stopPropagation();
      setIsDraggingOver(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.zip')) {
        e.preventDefault();
        e.stopPropagation();
        setIsDraggingOver(false);
        await importProject(file);
        return;
      }
    }
    setIsDraggingOver(false);
  }, []);

  const contextValue = useMemo(
    () => ({
      onContextMenu: handleNodeContextMenu,
      onSubmitTemp: handleSubmitCreating,
      onCancelTemp: handleCancelCreating,
    }),
    [handleNodeContextMenu, handleSubmitCreating, handleCancelCreating]
  );

  return (
    <FileTreeContext.Provider value={contextValue}>
      <div className="h-full w-full flex flex-col select-none overflow-hidden text-vscode-text">
        <div className="group h-7 px-3 flex items-center justify-between text-[11px] font-semibold text-vscode-textMuted tracking-wider border-b border-vscode-border/30">
          <span className="truncate">WORKSPACE</span>
          <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => handleStartCreate('file')}
              title="New File"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <FilePlus size={13} />
            </button>
            <button
              onClick={() => handleStartCreate('directory')}
              title="New Folder"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <FolderPlus size={13} />
            </button>
            <button
              onClick={() => loadTree()}
              title="Refresh Explorer"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => treeRef.current?.closeAll()}
              title="Collapse Folders in Explorer"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <ChevronsDownUp size={13} />
            </button>
            <button
              onClick={handleExportZip}
              title="Export Workspace as ZIP"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <Download size={13} />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Import ZIP into Workspace"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <Upload size={13} />
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".zip"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <div
          ref={containerRef}
          className={`flex-1 w-full h-full min-h-0 overflow-hidden relative ${
            isDraggingOver ? 'ring-2 ring-vscode-focus ring-inset' : ''
          }`}
          onContextMenu={handleContainerContextMenu}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isDraggingOver && (
            <div className="absolute inset-0 bg-vscode-focus/15 border-2 border-dashed border-vscode-focus flex items-center justify-center pointer-events-none z-20">
              <span className="bg-vscode-sidebar px-2.5 py-1 rounded text-xs text-white shadow font-medium">
                Drop ZIP to import
              </span>
            </div>
          )}
          {fileTree.length === 0 && !creating ? (
            <div className="flex flex-col items-center justify-center p-6 text-center text-vscode-textMuted text-xs">
              <p className="mb-2">No files in workspace</p>
              <button
                onClick={() => handleStartCreate('file', '/')}
                className="px-2.5 py-1 bg-vscode-badge text-white rounded text-xs hover:opacity-90 transition-opacity"
              >
                Create File
              </button>
            </div>
          ) : (
            dimensions.height > 0 && (
              <Tree<FSNode>
                ref={treeRef}
                data={displayTree}
                width={dimensions.width}
                height={dimensions.height}
                indent={14}
                rowHeight={24}
                idAccessor="id"
                childrenAccessor="children"
                openByDefault={false}
                onMove={handleMove}
                onRename={handleRename}
                onDelete={handleDelete}
                className="outline-none"
              >
                {FileTreeNode}
              </Tree>
            )
          )}
        </div>

        {contextMenu && (
          <FileContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            node={contextMenu.node}
            onClose={() => setContextMenu(null)}
            onNewFile={(parentPath) => handleStartCreate('file', parentPath)}
            onNewFolder={(parentPath) => handleStartCreate('directory', parentPath)}
            onRename={(node) => node.edit()}
            onDelete={handleContextMenuDelete}
          />
        )}
      </div>
    </FileTreeContext.Provider>
  );
};
