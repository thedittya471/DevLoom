import React, { useState } from 'react';
import { X, GitFork, Loader2, Globe, FolderGit2, AlertCircle } from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';

export const CloneModal: React.FC = () => {
  const { isCloneModalOpen, closeCloneModal, cloneRepository, isSyncing, syncMessage, error } =
    useGitStore();

  const [url, setUrl] = useState('');
  const [branch, setBranch] = useState('');
  const [depth, setDepth] = useState('1');
  const [mode, setMode] = useState<'browser' | 'server'>('browser');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isCloneModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = url.trim();
    if (!cleanUrl) {
      setLocalError('Please enter a valid Git repository URL.');
      return;
    }

    setLocalError(null);
    const parsedDepth = parseInt(depth, 10);
    const success = await cloneRepository(cleanUrl, {
      branch: branch.trim() || undefined,
      depth: isNaN(parsedDepth) ? 1 : parsedDepth,
      mode,
    });

    if (success) {
      setUrl('');
      setBranch('');
      closeCloneModal();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-md bg-vscode-sidebar border border-vscode-border rounded-lg shadow-2xl overflow-hidden text-vscode-text text-xs flex flex-col animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-vscode-activitybar border-b border-vscode-border/60 flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium text-white text-sm">
            <GitFork size={16} className="text-vscode-accent" />
            <span>Clone Repository</span>
          </div>
          <button
            onClick={closeCloneModal}
            disabled={isSyncing}
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3">
          {(localError || error) && (
            <div className="p-2 bg-rose-950/40 border border-rose-800/50 text-rose-300 rounded flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0 text-rose-400" />
              <span className="truncate">{localError || error}</span>
            </div>
          )}

          <div>
            <label className="block font-medium text-vscode-text mb-1">
              Repository URL <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/username/repository.git"
              className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-vscode-text mb-1">
                Branch / Tag <span className="text-vscode-textMuted font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent font-mono text-xs"
              />
            </div>

            <div>
              <label className="block font-medium text-vscode-text mb-1">
                Depth <span className="text-vscode-textMuted font-normal">(shallow)</span>
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={depth}
                onChange={(e) => setDepth(e.target.value)}
                className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-vscode-text mb-1">Clone Target</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('browser')}
                className={`px-3 py-2 rounded border flex items-center gap-2 transition-colors text-left ${
                  mode === 'browser'
                    ? 'border-vscode-accent bg-vscode-accent/15 text-white'
                    : 'border-vscode-border bg-vscode-bg text-vscode-textMuted hover:text-white'
                }`}
              >
                <Globe size={14} className={mode === 'browser' ? 'text-vscode-accent' : ''} />
                <div className="min-w-0">
                  <div className="font-medium text-[11px]">Browser FS</div>
                  <div className="text-[10px] text-vscode-textMuted truncate">In-memory / OPFS</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('server')}
                className={`px-3 py-2 rounded border flex items-center gap-2 transition-colors text-left ${
                  mode === 'server'
                    ? 'border-vscode-accent bg-vscode-accent/15 text-white'
                    : 'border-vscode-border bg-vscode-bg text-vscode-textMuted hover:text-white'
                }`}
              >
                <FolderGit2 size={14} className={mode === 'server' ? 'text-vscode-accent' : ''} />
                <div className="min-w-0">
                  <div className="font-medium text-[11px]">Server Workspace</div>
                  <div className="text-[10px] text-vscode-textMuted truncate">Simple-git backend</div>
                </div>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 mt-2 pt-3 border-t border-vscode-border/40">
            <button
              type="button"
              onClick={closeCloneModal}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded hover:bg-vscode-hover text-vscode-text transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSyncing || !url.trim()}
              className="px-4 py-1.5 rounded bg-vscode-accent text-white font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSyncing ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>{syncMessage || 'Cloning...'}</span>
                </>
              ) : (
                <>
                  <GitFork size={13} />
                  <span>Clone</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
