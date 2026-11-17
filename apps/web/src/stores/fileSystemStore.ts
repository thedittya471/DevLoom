import { create } from 'zustand';
import type { FSNode } from '../types/fileSystem';
import { generateId, getBasename, getLanguageFromExt, joinPaths } from '@web-code-editor/shared';

export interface FileSystemAdapter {
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, content: string) => Promise<void>;
  createFile: (path: string, content?: string) => Promise<void>;
  createFolder: (path: string) => Promise<void>;
  deleteNode: (path: string) => Promise<void>;
  renameNode: (oldPath: string, newPath: string) => Promise<void>;
  loadTree: () => Promise<FSNode[]>;
}

interface FileSystemState {
  fileTree: FSNode[];
  selectedNodeId: string | null;
  expandedNodeIds: string[];
  isLoading: boolean;
  adapter: FileSystemAdapter | null;
  setAdapter: (adapter: FileSystemAdapter) => void;
  setFileTree: (tree: FSNode[]) => void;
  selectNode: (id: string | null) => void;
  toggleExpand: (id: string) => void;
  createFile: (parentPath: string, name: string, content?: string) => Promise<FSNode | null>;
  createFolder: (parentPath: string, name: string) => Promise<FSNode | null>;
  deleteNode: (path: string) => Promise<void>;
  renameNode: (path: string, newName: string) => Promise<void>;
  moveNode: (oldPath: string, targetDirPath: string) => Promise<void>;
  readFile: (path: string) => Promise<string>;
  writeFile: (path: string, content: string) => Promise<void>;
  loadTree: () => Promise<void>;
}

export const useFileSystemStore = create<FileSystemState>((set, get) => ({
  fileTree: [],
  selectedNodeId: null,
  expandedNodeIds: [],
  isLoading: false,
  adapter: null,

  setAdapter: (adapter: FileSystemAdapter) => {
    set({ adapter });
  },

  setFileTree: (fileTree: FSNode[]) => {
    set({ fileTree });
  },

  selectNode: (id: string | null) => {
    set({ selectedNodeId: id });
  },

  toggleExpand: (id: string) => {
    set((state) => ({
      expandedNodeIds: state.expandedNodeIds.includes(id)
        ? state.expandedNodeIds.filter((nodeId) => nodeId !== id)
        : [...state.expandedNodeIds, id],
    }));
  },

  createFile: async (parentPath: string, name: string, content: string = '') => {
    const fullPath = joinPaths(parentPath, name);
    const { adapter, loadTree } = get();

    if (adapter) {
      await adapter.createFile(fullPath, content);
      await loadTree();
    } else {
      const newNode: FSNode = {
        id: generateId('file'),
        name,
        type: 'file',
        path: fullPath,
        parentId: parentPath === '/' ? null : parentPath,
        content,
        language: getLanguageFromExt(name),
        size: content.length,
        lastModified: Date.now(),
      };
      set((state) => ({ fileTree: [...state.fileTree, newNode] }));
    }

    const { fileTree } = get();
    return fileTree.find((n) => n.path === fullPath) || null;
  },

  createFolder: async (parentPath: string, name: string) => {
    const fullPath = joinPaths(parentPath, name);
    const { adapter, loadTree } = get();

    if (adapter) {
      await adapter.createFolder(fullPath);
      await loadTree();
    } else {
      const newNode: FSNode = {
        id: generateId('dir'),
        name,
        type: 'directory',
        path: fullPath,
        parentId: parentPath === '/' ? null : parentPath,
        children: [],
        lastModified: Date.now(),
      };
      set((state) => ({ fileTree: [...state.fileTree, newNode] }));
    }

    const { fileTree } = get();
    return fileTree.find((n) => n.path === fullPath) || null;
  },

  deleteNode: async (path: string) => {
    const { adapter, loadTree } = get();
    if (adapter) {
      await adapter.deleteNode(path);
      await loadTree();
    } else {
      set((state) => ({
        fileTree: state.fileTree.filter(
          (node) => node.path !== path && !node.path.startsWith(`${path}/`)
        ),
      }));
    }
  },

  renameNode: async (oldPath: string, newName: string) => {
    const dir = oldPath.substring(0, oldPath.lastIndexOf('/')) || '/';
    const newPath = joinPaths(dir, newName);
    const { adapter, loadTree } = get();

    if (adapter) {
      await adapter.renameNode(oldPath, newPath);
      await loadTree();
    } else {
      set((state) => ({
        fileTree: state.fileTree.map((node) => {
          if (node.path === oldPath) {
            return {
              ...node,
              name: newName,
              path: newPath,
              language: node.type === 'file' ? getLanguageFromExt(newName) : undefined,
            };
          }
          if (node.path.startsWith(`${oldPath}/`)) {
            return {
              ...node,
              path: node.path.replace(oldPath, newPath),
            };
          }
          return node;
        }),
      }));
    }
  },

  moveNode: async (oldPath: string, targetDirPath: string) => {
    const name = getBasename(oldPath);
    const newPath = joinPaths(targetDirPath, name);
    if (oldPath === newPath) return;
    const { adapter, loadTree } = get();

    if (adapter) {
      await adapter.renameNode(oldPath, newPath);
      await loadTree();
    } else {
      set((state) => ({
        fileTree: state.fileTree.map((node) => {
          if (node.path === oldPath) {
            return {
              ...node,
              path: newPath,
              parentId: targetDirPath === '/' ? null : targetDirPath,
            };
          }
          if (node.path.startsWith(`${oldPath}/`)) {
            return {
              ...node,
              path: node.path.replace(oldPath, newPath),
            };
          }
          return node;
        }),
      }));
    }
  },

  readFile: async (path: string) => {
    const { adapter, fileTree } = get();
    if (adapter) {
      return adapter.readFile(path);
    }
    const node = fileTree.find((n) => n.path === path);
    return node?.content ?? '';
  },

  writeFile: async (path: string, content: string) => {
    const { adapter } = get();
    if (adapter) {
      await adapter.writeFile(path, content);
    } else {
      set((state) => ({
        fileTree: state.fileTree.map((node) =>
          node.path === path
            ? { ...node, content, size: content.length, lastModified: Date.now() }
            : node
        ),
      }));
    }
  },

  loadTree: async () => {
    const { adapter } = get();
    if (!adapter) return;
    set({ isLoading: true });
    try {
      const tree = await adapter.loadTree();
      set({ fileTree: tree });
    } finally {
      set({ isLoading: false });
    }
  },
}));
