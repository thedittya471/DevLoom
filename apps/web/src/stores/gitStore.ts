import { create } from 'zustand';
import type { GitBranch, GitCommit, GitFileStatus, GitState } from '@web-code-editor/shared';
import { gitService } from '../services/gitService';
import { useFileSystemStore } from './fileSystemStore';

export interface GitStoreState {
  initialized: boolean;
  branch: string;
  branches: GitBranch[];
  status: GitFileStatus[];
  stagedFiles: GitFileStatus[];
  unstagedFiles: GitFileStatus[];
  log: GitCommit[];
  isClean: boolean;
  isLoading: boolean;
  error: string | null;
  commitMessage: string;
  activeSubView: 'changes' | 'history';

  // Diff viewer state
  isDiffOpen: boolean;
  selectedDiffFile: GitFileStatus | null;
  diffOriginal: string;
  diffModified: string;
  diffRaw: string;

  // Actions
  setCommitMessage: (message: string) => void;
  setActiveSubView: (view: 'changes' | 'history') => void;
  fetchStatus: (path?: string) => Promise<void>;
  fetchBranches: (path?: string) => Promise<void>;
  fetchLog: (maxCount?: number, path?: string) => Promise<void>;
  refresh: (path?: string) => Promise<void>;
  stageFile: (filePath: string, path?: string) => Promise<void>;
  unstageFile: (filePath: string, path?: string) => Promise<void>;
  stageAll: (path?: string) => Promise<void>;
  unstageAll: (path?: string) => Promise<void>;
  commit: (message?: string, path?: string) => Promise<boolean>;
  switchBranch: (branchName: string, path?: string) => Promise<void>;
  createBranch: (branchName: string, startPoint?: string, path?: string) => Promise<void>;
  openDiff: (file: GitFileStatus, path?: string) => Promise<void>;
  closeDiff: () => void;
}

export const useGitStore = create<GitStoreState>((set, get) => ({
  initialized: false,
  branch: 'main',
  branches: [],
  status: [],
  stagedFiles: [],
  unstagedFiles: [],
  log: [],
  isClean: true,
  isLoading: false,
  error: null,
  commitMessage: '',
  activeSubView: 'changes',

  isDiffOpen: false,
  selectedDiffFile: null,
  diffOriginal: '',
  diffModified: '',
  diffRaw: '',

  setCommitMessage: (message: string) => {
    set({ commitMessage: message });
  },

  setActiveSubView: (view: 'changes' | 'history') => {
    set({ activeSubView: view });
    if (view === 'history' && get().log.length === 0) {
      get().fetchLog();
    }
  },

  fetchStatus: async (path?: string) => {
    try {
      set({ isLoading: true, error: null });
      const state = await gitService.getStatus(path);
      const staged = state.status.filter((f) => f.staged);
      const unstaged = state.status.filter((f) => !f.staged);

      set({
        initialized: state.initialized,
        branch: state.branch || 'main',
        branches: state.branches || [],
        status: state.status,
        stagedFiles: staged,
        unstagedFiles: unstaged,
        log: state.log || [],
        isClean: state.isClean,
        isLoading: false,
      });
    } catch (err: any) {
      set({
        isLoading: false,
        error: err.message || 'Failed to fetch git status',
      });
    }
  },

  fetchBranches: async (path?: string) => {
    try {
      const branches = await gitService.getBranches(path);
      set({ branches });
    } catch (err: any) {
      set({ error: err.message || 'Failed to fetch branches' });
    }
  },

  fetchLog: async (maxCount = 50, path?: string) => {
    try {
      const log = await gitService.log(maxCount, path);
      set({ log });
    } catch (err: any) {
      set({ error: err.message || 'Failed to fetch git log' });
    }
  },

  refresh: async (path?: string) => {
    await Promise.allSettled([
      get().fetchStatus(path),
      get().fetchBranches(path),
      get().fetchLog(50, path),
    ]);
  },

  stageFile: async (filePath: string, path?: string) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.add(filePath, path);
      await get().fetchStatus(path);
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to stage file' });
    }
  },

  unstageFile: async (filePath: string, path?: string) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.reset(filePath, path);
      await get().fetchStatus(path);
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to unstage file' });
    }
  },

  stageAll: async (path?: string) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.add('.', path);
      await get().fetchStatus(path);
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to stage all files' });
    }
  },

  unstageAll: async (path?: string) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.reset('.', path);
      await get().fetchStatus(path);
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to unstage all files' });
    }
  },

  commit: async (message?: string, path?: string) => {
    const msg = message ?? get().commitMessage;
    if (!msg.trim()) {
      set({ error: 'Commit message cannot be empty' });
      return false;
    }

    try {
      set({ isLoading: true, error: null });
      await gitService.commit(msg.trim(), undefined, path);
      set({ commitMessage: '' });
      await get().refresh(path);
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to commit' });
      return false;
    }
  },

  switchBranch: async (branchName: string, path?: string) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.checkoutBranch(branchName, false, path);
      await get().refresh(path);
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to switch branch' });
    }
  },

  createBranch: async (branchName: string, startPoint?: string, path?: string) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.createBranch(branchName, startPoint, path);
      await gitService.checkoutBranch(branchName, false, path);
      await get().refresh(path);
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to create branch' });
    }
  },

  openDiff: async (file: GitFileStatus, path?: string) => {
    try {
      set({ isLoading: true, selectedDiffFile: file });

      // 1. Fetch original content (HEAD)
      let original = '';
      if (file.status !== 'added' && file.status !== 'untracked') {
        try {
          original = await gitService.show(file.path, 'HEAD', path);
        } catch {
          original = '';
        }
      }

      // 2. Fetch modified content
      let modified = '';
      if (file.status === 'deleted') {
        modified = '';
      } else if (file.staged) {
        try {
          modified = await gitService.show(file.path, ':', path);
        } catch {
          modified = '';
        }
      }

      if (!modified && file.status !== 'deleted') {
        try {
          const fsStore = useFileSystemStore.getState();
          const normalizedPath = file.path.startsWith('/') ? file.path : `/${file.path}`;
          modified = await fsStore.readFile(normalizedPath);
        } catch {
          try {
            modified = await gitService.show(file.path, 'WORKTREE', path);
          } catch {
            modified = original;
          }
        }
      }

      // 3. Optional raw diff
      let diffRaw = '';
      try {
        diffRaw = await gitService.diff({ file: file.path, staged: file.staged, path });
      } catch {
        diffRaw = '';
      }

      set({
        isDiffOpen: true,
        diffOriginal: original,
        diffModified: modified,
        diffRaw,
        isLoading: false,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to open diff' });
    }
  },

  closeDiff: () => {
    set({
      isDiffOpen: false,
      selectedDiffFile: null,
      diffOriginal: '',
      diffModified: '',
      diffRaw: '',
    });
  },
}));
