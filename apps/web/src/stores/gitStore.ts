import { create } from 'zustand';
import type {
  GitBranch,
  GitCommit,
  GitFileStatus,
  GitRemote,
  GitState,
  GitBlameLine,
  CreatePullRequestOptions,
  PullRequestResult,
} from '@web-code-editor/shared';
import { gitService } from '../services/gitService';
import { useFileSystemStore } from './fileSystemStore';

export interface GitStoreState {
  initialized: boolean;
  branch: string;
  branches: GitBranch[];
  remotes: GitRemote[];
  ahead: number;
  behind: number;
  status: GitFileStatus[];
  stagedFiles: GitFileStatus[];
  unstagedFiles: GitFileStatus[];
  log: GitCommit[];
  isClean: boolean;
  isLoading: boolean;
  isSyncing: boolean;
  syncMessage: string | null;
  error: string | null;
  commitMessage: string;
  activeSubView: 'changes' | 'history';

  // Modals state
  isCloneModalOpen: boolean;
  isRemoteModalOpen: boolean;
  isPRModalOpen: boolean;
  lastCreatedPR: PullRequestResult | null;

  // Blame state
  showBlame: boolean;
  activeFileBlame: GitBlameLine[];

  // Diff viewer state
  isDiffOpen: boolean;
  selectedDiffFile: GitFileStatus | null;
  diffOriginal: string;
  diffModified: string;
  diffRaw: string;

  // Conflict resolver state
  isConflictResolverOpen: boolean;
  conflictFile: GitFileStatus | null;
  conflictContent: string;

  // Actions
  setCommitMessage: (message: string) => void;
  setActiveSubView: (view: 'changes' | 'history') => void;
  fetchStatus: (path?: string) => Promise<void>;
  fetchBranches: (path?: string) => Promise<void>;
  fetchRemotes: (path?: string) => Promise<void>;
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

  // Conflict resolver actions
  openConflictResolver: (file: GitFileStatus, path?: string) => Promise<void>;
  closeConflictResolver: () => void;
  resolveConflict: (filePath: string, resolvedContent: string, path?: string) => Promise<boolean>;

  // Remote & Sync actions
  push: (remote?: string, branch?: string, path?: string) => Promise<boolean>;
  pull: (remote?: string, branch?: string, path?: string) => Promise<boolean>;
  fetchRemote: (remote?: string, path?: string) => Promise<boolean>;
  sync: (remote?: string, branch?: string, path?: string) => Promise<boolean>;
  addRemote: (name: string, url: string, path?: string) => Promise<boolean>;
  removeRemote: (name: string, path?: string) => Promise<boolean>;
  cloneRepository: (
    url: string,
    options?: { branch?: string; depth?: number; mode?: 'browser' | 'server'; targetPath?: string }
  ) => Promise<boolean>;
  openCloneModal: () => void;
  closeCloneModal: () => void;
  openRemoteModal: () => void;
  closeRemoteModal: () => void;
  openPRModal: () => void;
  closePRModal: () => void;
  toggleBlame: (filePath?: string) => Promise<void>;
  fetchBlame: (filePath: string) => Promise<void>;
  createPullRequest: (options: CreatePullRequestOptions) => Promise<PullRequestResult | null>;
}

export const useGitStore = create<GitStoreState>((set, get) => ({
  initialized: false,
  branch: 'main',
  branches: [],
  remotes: [],
  ahead: 0,
  behind: 0,
  status: [],
  stagedFiles: [],
  unstagedFiles: [],
  log: [],
  isClean: true,
  isLoading: false,
  isSyncing: false,
  syncMessage: null,
  error: null,
  commitMessage: '',
  activeSubView: 'changes',

  isCloneModalOpen: false,
  isRemoteModalOpen: false,
  isPRModalOpen: false,
  lastCreatedPR: null,

  showBlame: false,
  activeFileBlame: [],

  isDiffOpen: false,
  selectedDiffFile: null,
  diffOriginal: '',
  diffModified: '',
  diffRaw: '',

  isConflictResolverOpen: false,
  conflictFile: null,
  conflictContent: '',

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
        remotes: state.remotes || [],
        ahead: state.ahead || 0,
        behind: state.behind || 0,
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

  fetchRemotes: async (path?: string) => {
    try {
      const remotes = await gitService.getRemotes(path);
      set({ remotes });
    } catch (err: any) {
      set({ error: err.message || 'Failed to fetch remotes' });
    }
  },

  refresh: async (path?: string) => {
    await Promise.allSettled([
      get().fetchStatus(path),
      get().fetchBranches(path),
      get().fetchRemotes(path),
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

  openConflictResolver: async (file, path) => {
    try {
      set({ isLoading: true, conflictFile: file });
      let content = '';
      try {
        const fsStore = useFileSystemStore.getState();
        const normalized = file.path.startsWith('/') ? file.path : `/${file.path}`;
        content = await fsStore.readFile(normalized);
      } catch {
        try {
          content = await gitService.show(file.path, 'WORKTREE', path);
        } catch {
          content = '';
        }
      }

      set({
        conflictFile: file,
        conflictContent: content,
        isConflictResolverOpen: true,
        isDiffOpen: false,
        isLoading: false,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to open conflict resolver' });
    }
  },

  closeConflictResolver: () => {
    set({
      isConflictResolverOpen: false,
      conflictFile: null,
      conflictContent: '',
    });
  },

  resolveConflict: async (filePath, resolvedContent, path) => {
    try {
      set({ isLoading: true, error: null });
      const fsStore = useFileSystemStore.getState();
      const normalized = filePath.startsWith('/') ? filePath : `/${filePath}`;
      await fsStore.writeFile(normalized, resolvedContent);
      await gitService.add(filePath, path);
      await get().refresh(path);

      if (get().conflictFile?.path === filePath) {
        get().closeConflictResolver();
      }

      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to resolve conflict' });
      return false;
    }
  },

  openCloneModal: () => set({ isCloneModalOpen: true }),
  closeCloneModal: () => set({ isCloneModalOpen: false }),
  openRemoteModal: () => set({ isRemoteModalOpen: true }),
  closeRemoteModal: () => set({ isRemoteModalOpen: false }),

  push: async (remote = 'origin', branch, path) => {
    try {
      set({ isSyncing: true, syncMessage: `Pushing to ${remote}...`, error: null });
      await gitService.push(remote, branch || get().branch, path);
      await get().refresh(path);
      set({ isSyncing: false, syncMessage: null });
      return true;
    } catch (err: any) {
      set({ isSyncing: false, syncMessage: null, error: err.message || 'Push failed' });
      return false;
    }
  },

  pull: async (remote = 'origin', branch, path) => {
    try {
      set({ isSyncing: true, syncMessage: `Pulling from ${remote}...`, error: null });
      await gitService.pull(remote, branch || get().branch, path);
      await useFileSystemStore.getState().loadTree();
      await get().refresh(path);
      set({ isSyncing: false, syncMessage: null });
      return true;
    } catch (err: any) {
      set({ isSyncing: false, syncMessage: null, error: err.message || 'Pull failed' });
      return false;
    }
  },

  fetchRemote: async (remote = 'origin', path) => {
    try {
      set({ isSyncing: true, syncMessage: `Fetching from ${remote}...`, error: null });
      await gitService.fetchRemote(remote, path);
      await get().refresh(path);
      set({ isSyncing: false, syncMessage: null });
      return true;
    } catch (err: any) {
      set({ isSyncing: false, syncMessage: null, error: err.message || 'Fetch failed' });
      return false;
    }
  },

  sync: async (remote = 'origin', branch, path) => {
    const pulled = await get().pull(remote, branch, path);
    if (!pulled) return false;
    return await get().push(remote, branch, path);
  },

  addRemote: async (name, url, path) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.addRemote(name, url, path);
      await get().fetchRemotes(path);
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to add remote' });
      return false;
    }
  },

  removeRemote: async (name, path) => {
    try {
      set({ isLoading: true, error: null });
      await gitService.removeRemote(name, path);
      await get().fetchRemotes(path);
      set({ isLoading: false });
      return true;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Failed to remove remote' });
      return false;
    }
  },

  cloneRepository: async (url, options) => {
    try {
      set({ isSyncing: true, syncMessage: 'Cloning repository...', error: null });
      if (options?.mode === 'server') {
        await gitService.clone(url, options.targetPath || '.', {
          branch: options.branch,
          depth: options.depth,
        });
      } else {
        await gitService.cloneToFS(url, {
          branch: options?.branch,
          depth: options?.depth,
        });
      }
      await useFileSystemStore.getState().loadTree();
      await get().refresh();
      set({ isSyncing: false, syncMessage: null, isCloneModalOpen: false });
      return true;
    } catch (err: any) {
      set({ isSyncing: false, syncMessage: null, error: err.message || 'Clone failed' });
      return false;
    }
  },

  openPRModal: () => set({ isPRModalOpen: true }),
  closePRModal: () => set({ isPRModalOpen: false }),

  fetchBlame: async (filePath: string) => {
    try {
      const cleanPath = filePath.startsWith('/') ? filePath.slice(1) : filePath;
      const blame = await gitService.blame(cleanPath);
      set({ activeFileBlame: blame });
    } catch {
      set({ activeFileBlame: [] });
    }
  },

  toggleBlame: async (filePath?: string) => {
    const next = !get().showBlame;
    set({ showBlame: next });
    if (next && filePath) {
      await get().fetchBlame(filePath);
    } else if (!next) {
      set({ activeFileBlame: [] });
    }
  },

  createPullRequest: async (options) => {
    try {
      set({ isSyncing: true, syncMessage: 'Creating pull request...', error: null });
      const result = await gitService.createPullRequest(options);
      set({ isSyncing: false, syncMessage: null, lastCreatedPR: result });
      return result;
    } catch (err: any) {
      set({ isSyncing: false, syncMessage: null, error: err.message || 'Failed to create PR' });
      return null;
    }
  },
}));
