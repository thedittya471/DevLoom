import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCw,
  Plus,
  Minus,
  Check,
  ChevronDown,
  ChevronRight,
  GitCommit as GitCommitIcon,
  Clock,
  Layers,
  FileCode,
  AlertCircle,
  Loader2,
  CloudDownload,
  CloudUpload,
  GitFork,
  Globe,
  GitMerge,
  GitPullRequest,
} from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';
import { CommitHistory } from './CommitHistory';
import { CloneModal } from './CloneModal';
import { RemoteManagerModal } from './RemoteManagerModal';
import { CreatePullRequestModal } from './CreatePullRequestModal';
import { FileIcon } from '../explorer/FileIcon';
import type { GitFileStatus } from '@web-code-editor/shared';

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'modified':
      return <span className="text-amber-400 font-bold text-[10px] w-4 text-center">M</span>;
    case 'added':
      return <span className="text-emerald-400 font-bold text-[10px] w-4 text-center">A</span>;
    case 'deleted':
      return <span className="text-rose-400 font-bold text-[10px] w-4 text-center">D</span>;
    case 'untracked':
      return <span className="text-emerald-400 font-bold text-[10px] w-4 text-center">U</span>;
    case 'conflict':
      return <span className="text-red-500 font-bold text-[10px] w-4 text-center">!</span>;
    default:
      return <span className="text-vscode-textMuted font-bold text-[10px] w-4 text-center">•</span>;
  }
};

export const GitPanel: React.FC = () => {
  const {
    branch,
    stagedFiles,
    unstagedFiles,
    status,
    isLoading,
    isSyncing,
    syncMessage,
    error,
    commitMessage,
    activeSubView,
    ahead,
    behind,
    setCommitMessage,
    setActiveSubView,
    fetchStatus,
    refresh,
    stageFile,
    unstageFile,
    stageAll,
    unstageAll,
    commit,
    openDiff,
    selectedDiffFile,
    push,
    pull,
    fetchRemote,
    openCloneModal,
    openRemoteModal,
    openPRModal,
    openConflictResolver,
    conflictFile,
  } = useGitStore();

  const [conflictsExpanded, setConflictsExpanded] = useState(true);
  const [stagedExpanded, setStagedExpanded] = useState(true);
  const [unstagedExpanded, setUnstagedExpanded] = useState(true);
  const [isCommitting, setIsCommitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetchStatus().catch(() => {});
  }, [fetchStatus]);

  const handleCommit = async () => {
    if (!commitMessage.trim() || isCommitting) return;

    // If no staged files but unstaged files exist, stage all before commit (like VS Code prompt)
    if (stagedFiles.length === 0 && unstagedFiles.length > 0) {
      await stageAll();
    }

    setIsCommitting(true);
    try {
      await commit();
    } finally {
      setIsCommitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modifier = isMac ? e.metaKey : e.ctrlKey;
    if (modifier && e.key === 'Enter') {
      e.preventDefault();
      handleCommit();
    }
  };

  const totalChanges = stagedFiles.length + unstagedFiles.length;
  const conflictFiles = status.filter((f) => f.status === 'conflict');
  const canCommit = commitMessage.trim().length > 0 && (stagedFiles.length > 0 || unstagedFiles.length > 0) && conflictFiles.length === 0;

  return (
    <div className="h-full w-full flex flex-col bg-vscode-sidebar text-vscode-text select-none overflow-hidden font-sans">
      {/* Sub-view Navigation Tabs */}
      <div className="h-8 px-2 flex items-center justify-between border-b border-vscode-border/50 bg-vscode-activitybar/40 text-[11px] shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveSubView('changes')}
            className={`px-2 py-1 rounded flex items-center gap-1.5 transition-colors ${
              activeSubView === 'changes'
                ? 'bg-vscode-hover text-white font-medium'
                : 'text-vscode-textMuted hover:text-vscode-text'
            }`}
          >
            <Layers size={13} />
            <span>Changes</span>
            {totalChanges > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-vscode-accent/30 text-vscode-accent text-[9px] font-mono">
                {totalChanges}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubView('history')}
            className={`px-2 py-1 rounded flex items-center gap-1.5 transition-colors ${
              activeSubView === 'history'
                ? 'bg-vscode-hover text-white font-medium'
                : 'text-vscode-textMuted hover:text-vscode-text'
            }`}
          >
            <Clock size={13} />
            <span>History</span>
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            onClick={() => pull()}
            disabled={isSyncing}
            title="Pull changes from remote"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <CloudDownload size={13} />
          </button>

          <button
            onClick={() => push()}
            disabled={isSyncing}
            title="Push commits to remote"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <CloudUpload size={13} />
          </button>

          <button
            onClick={openCloneModal}
            title="Clone repository from GitHub"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <GitFork size={13} />
          </button>

          <button
            onClick={openRemoteModal}
            title="Manage remotes"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <Globe size={13} />
          </button>

          <button
            onClick={openPRModal}
            title="Create Pull Request"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <GitPullRequest size={13} />
          </button>

          <button
            onClick={() => refresh()}
            disabled={isLoading || isSyncing}
            title="Refresh All Git Status"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <RotateCw size={13} className={isLoading || isSyncing ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Syncing banner */}
      {isSyncing && (
        <div className="px-3 py-1.5 bg-vscode-accent/15 border-b border-vscode-accent/30 text-vscode-accent text-xs flex items-center gap-2 shrink-0 animate-pulse">
          <Loader2 size={13} className="animate-spin shrink-0" />
          <span className="truncate">{syncMessage || 'Syncing repository...'}</span>
        </div>
      )}

      {/* Error alert if any */}
      {error && (
        <div className="px-3 py-1.5 bg-rose-950/40 border-b border-rose-800/40 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle size={13} className="shrink-0 text-rose-400" />
          <span className="truncate flex-1">{error}</span>
        </div>
      )}

      {/* Main Content Area */}
      {activeSubView === 'history' ? (
        <CommitHistory />
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
          {/* Commit Message Box */}
          <div className="p-3 border-b border-vscode-border/40 flex flex-col gap-2 shrink-0 bg-vscode-sidebar/80">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message (Ctrl+Enter / ⌘Enter to commit)"
                rows={3}
                className="w-full bg-vscode-bg border border-vscode-border rounded p-2 text-xs text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent resize-none font-mono"
              />
            </div>

            <button
              onClick={handleCommit}
              disabled={!canCommit || isCommitting}
              className={`w-full py-1.5 px-3 rounded text-xs font-medium flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                canCommit && !isCommitting
                  ? 'bg-vscode-accent text-white hover:opacity-90 active:scale-[0.99]'
                  : 'bg-vscode-hover text-vscode-textMuted cursor-not-allowed opacity-60'
              }`}
            >
              {isCommitting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Committing...</span>
                </>
              ) : (
                <>
                  <Check size={13} />
                  <span>
                    Commit to <strong>{branch || 'main'}</strong>
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Empty State */}
          {totalChanges === 0 && !isLoading && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-vscode-textMuted text-xs">
              <GitCommitIcon size={32} className="opacity-30 mb-2" />
              <p className="font-medium text-white">Working tree clean</p>
              <p className="text-[11px] mt-1 opacity-70">No staged or unstaged changes</p>
              <div className="flex flex-col gap-2 mt-4 w-full max-w-[200px]">
                <button
                  onClick={openCloneModal}
                  className="px-3 py-1.5 rounded bg-vscode-accent text-white flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                >
                  <GitFork size={13} />
                  <span>Clone from GitHub</span>
                </button>
                <button
                  onClick={() => pull()}
                  disabled={isSyncing}
                  className="px-3 py-1.5 rounded bg-vscode-hover hover:bg-vscode-border text-vscode-text flex items-center justify-center gap-1.5 transition-colors"
                >
                  <CloudDownload size={13} />
                  <span>Pull Latest</span>
                </button>
              </div>
            </div>
          )}

          {/* Merge Conflicts Section */}
          {conflictFiles.length > 0 && (
            <div className="border-b border-rose-800/40 bg-rose-950/20">
              <div
                onClick={() => setConflictsExpanded((prev) => !prev)}
                className="px-2 py-1.5 flex items-center justify-between text-xs font-semibold text-rose-300 hover:bg-rose-900/30 cursor-pointer group"
              >
                <div className="flex items-center gap-1.5">
                  {conflictsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <GitMerge size={13} className="text-amber-400" />
                  <span className="uppercase text-[10px] tracking-wider font-bold">Merge Conflicts</span>
                  <span className="text-[10px] bg-rose-900/60 text-white px-1.5 py-0.2 rounded-full font-mono">
                    {conflictFiles.length}
                  </span>
                </div>
              </div>

              {conflictsExpanded && (
                <div className="py-0.5">
                  {conflictFiles.map((file) => {
                    const isSelected = conflictFile?.path === file.path;
                    const fileName = file.path.split('/').pop() || file.path;
                    const dirPath = file.path.includes('/')
                      ? file.path.substring(0, file.path.lastIndexOf('/'))
                      : '';

                    return (
                      <div
                        key={`conflict-${file.path}`}
                        onClick={() => openConflictResolver(file)}
                        className={`group px-3 py-1.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-rose-900/40 text-white font-medium'
                            : 'hover:bg-rose-950/40 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate min-w-0">
                          <FileIcon name={fileName} size={14} />
                          <span className="truncate">{fileName}</span>
                          {dirPath && (
                            <span className="text-[10px] text-vscode-textMuted truncate">
                              {dirPath}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] px-1.5 py-0.5 bg-amber-400/20 text-amber-300 rounded font-bold">
                            Resolve
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Staged Changes Section */}
          {stagedFiles.length > 0 && (
            <div className="border-b border-vscode-border/30">
              <div
                onClick={() => setStagedExpanded((prev) => !prev)}
                className="px-2 py-1.5 flex items-center justify-between text-xs font-semibold text-vscode-textMuted hover:bg-vscode-hover/50 cursor-pointer group"
              >
                <div className="flex items-center gap-1">
                  {stagedExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span className="uppercase text-[10px] tracking-wider">Staged Changes</span>
                  <span className="text-[10px] bg-vscode-hover px-1.5 py-0.2 rounded-full font-mono">
                    {stagedFiles.length}
                  </span>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => unstageAll()}
                    title="Unstage All Changes"
                    className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
                  >
                    <Minus size={13} />
                  </button>
                </div>
              </div>

              {stagedExpanded && (
                <div className="py-0.5">
                  {stagedFiles.map((file) => {
                    const isSelected = selectedDiffFile?.path === file.path;
                    const fileName = file.path.split('/').pop() || file.path;
                    const dirPath = file.path.includes('/')
                      ? file.path.substring(0, file.path.lastIndexOf('/'))
                      : '';

                    return (
                      <div
                        key={`staged-${file.path}`}
                        onClick={() =>
                          file.status === 'conflict'
                            ? openConflictResolver(file)
                            : openDiff(file)
                        }
                        className={`group px-3 py-1 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-vscode-activeText/10 text-white'
                            : 'hover:bg-vscode-hover text-vscode-text'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate min-w-0">
                          <FileIcon name={fileName} size={14} />
                          <span className="truncate">{fileName}</span>
                          {dirPath && (
                            <span className="text-[10px] text-vscode-textMuted truncate">
                              {dirPath}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {getStatusBadge(file.status)}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              unstageFile(file.path);
                            }}
                            title="Unstage Changes"
                            className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-vscode-activeText/20 text-vscode-textMuted hover:text-white transition-all"
                          >
                            <Minus size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Unstaged Changes Section */}
          {unstagedFiles.length > 0 && (
            <div>
              <div
                onClick={() => setUnstagedExpanded((prev) => !prev)}
                className="px-2 py-1.5 flex items-center justify-between text-xs font-semibold text-vscode-textMuted hover:bg-vscode-hover/50 cursor-pointer group"
              >
                <div className="flex items-center gap-1">
                  {unstagedExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span className="uppercase text-[10px] tracking-wider">Changes</span>
                  <span className="text-[10px] bg-vscode-hover px-1.5 py-0.2 rounded-full font-mono">
                    {unstagedFiles.length}
                  </span>
                </div>

                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => stageAll()}
                    title="Stage All Changes"
                    className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              {unstagedExpanded && (
                <div className="py-0.5">
                  {unstagedFiles.map((file) => {
                    const isSelected = selectedDiffFile?.path === file.path;
                    const fileName = file.path.split('/').pop() || file.path;
                    const dirPath = file.path.includes('/')
                      ? file.path.substring(0, file.path.lastIndexOf('/'))
                      : '';

                    return (
                      <div
                        key={`unstaged-${file.path}`}
                        onClick={() =>
                          file.status === 'conflict'
                            ? openConflictResolver(file)
                            : openDiff(file)
                        }
                        className={`group px-3 py-1 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-vscode-activeText/10 text-white'
                            : 'hover:bg-vscode-hover text-vscode-text'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate min-w-0">
                          <FileIcon name={fileName} size={14} />
                          <span className="truncate">{fileName}</span>
                          {dirPath && (
                            <span className="text-[10px] text-vscode-textMuted truncate">
                              {dirPath}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {getStatusBadge(file.status)}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              stageFile(file.path);
                            }}
                            title="Stage Changes"
                            className="p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-vscode-activeText/20 text-vscode-textMuted hover:text-white transition-all"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CloneModal />
      <RemoteManagerModal />
      <CreatePullRequestModal />
    </div>
  );
};
