import React, { useState, useEffect } from 'react';
import {
  X,
  GitPullRequest,
  Loader2,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  ArrowRight,
  GitBranch,
} from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';

export const CreatePullRequestModal: React.FC = () => {
  const {
    isPRModalOpen,
    closePRModal,
    branch,
    branches,
    remotes,
    createPullRequest,
    lastCreatedPR,
    isSyncing,
    error,
  } = useGitStore();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [head, setHead] = useState(branch || 'main');
  const [base, setBase] = useState('main');
  const [localSuccess, setLocalSuccess] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (isPRModalOpen) {
      setHead(branch || 'main');
      const otherBranch = branches.find((b) => b.name === 'main' || b.name === 'master');
      setBase(otherBranch ? otherBranch.name : 'main');
      setLocalSuccess(false);
      setLocalError(null);
    }
  }, [isPRModalOpen, branch, branches]);

  if (!isPRModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setLocalError('Please enter a title for the pull request.');
      return;
    }

    setLocalError(null);

    // Extract repo info from remote URL if available
    const primaryRemote = remotes[0]?.url || '';
    let owner = 'octocat';
    let repo = 'project';

    const match = primaryRemote.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
    if (match) {
      owner = match[1];
      repo = match[2];
    }

    const pr = await createPullRequest({
      title: title.trim(),
      body: body.trim(),
      head,
      base,
      owner,
      repo,
    });

    if (pr) {
      setLocalSuccess(true);
    }
  };

  const handleClose = () => {
    setTitle('');
    setBody('');
    setLocalSuccess(false);
    closePRModal();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="w-full max-w-lg bg-vscode-sidebar border border-vscode-border rounded-lg shadow-2xl overflow-hidden text-vscode-text text-xs flex flex-col animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-vscode-activitybar border-b border-vscode-border/60 flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium text-white text-sm">
            <GitPullRequest size={16} className="text-emerald-400" />
            <span>Create Pull Request</span>
          </div>
          <button
            onClick={handleClose}
            disabled={isSyncing}
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        {localSuccess && lastCreatedPR ? (
          <div className="p-6 flex flex-col items-center justify-center text-center gap-3">
            <CheckCircle2 size={40} className="text-emerald-400 animate-in zoom-in-75 duration-200" />
            <h3 className="text-base font-semibold text-white">Pull Request Created!</h3>
            <p className="text-xs text-vscode-textMuted max-w-xs">
              Pull Request <strong>#{lastCreatedPR.number}</strong> has been successfully opened.
            </p>

            <div className="p-3 bg-vscode-bg border border-vscode-border rounded w-full text-left my-2 font-mono text-xs">
              <div className="font-semibold text-white truncate">{lastCreatedPR.title}</div>
              <div className="text-[11px] text-vscode-textMuted mt-1">
                {lastCreatedPR.head} → {lastCreatedPR.base}
              </div>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <a
                href={lastCreatedPR.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-1.5 rounded bg-vscode-accent text-white flex items-center gap-1.5 font-medium hover:opacity-90 transition-opacity"
              >
                <span>View on GitHub</span>
                <ExternalLink size={13} />
              </a>
              <button
                onClick={handleClose}
                className="px-3 py-1.5 rounded bg-vscode-hover hover:bg-vscode-border text-vscode-text transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3">
            {(localError || error) && (
              <div className="p-2 bg-rose-950/40 border border-rose-800/50 text-rose-300 rounded flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0 text-rose-400" />
                <span className="truncate">{localError || error}</span>
              </div>
            )}

            {/* Branch selector flow: Head -> Base */}
            <div className="p-2.5 bg-vscode-bg border border-vscode-border rounded flex items-center justify-between gap-2">
              <div className="flex-1 min-w-0">
                <label className="block text-[10px] uppercase font-semibold text-vscode-textMuted mb-0.5">
                  Merge From (Head)
                </label>
                <div className="flex items-center gap-1.5 text-white font-mono text-xs">
                  <GitBranch size={12} className="text-emerald-400 shrink-0" />
                  <input
                    type="text"
                    value={head}
                    onChange={(e) => setHead(e.target.value)}
                    className="w-full bg-transparent border-b border-vscode-border/60 focus:border-vscode-accent focus:outline-none"
                  />
                </div>
              </div>

              <ArrowRight size={16} className="text-vscode-textMuted shrink-0 mx-1" />

              <div className="flex-1 min-w-0">
                <label className="block text-[10px] uppercase font-semibold text-vscode-textMuted mb-0.5">
                  Merge Into (Base)
                </label>
                <div className="flex items-center gap-1.5 text-white font-mono text-xs">
                  <GitBranch size={12} className="text-vscode-accent shrink-0" />
                  <input
                    type="text"
                    value={base}
                    onChange={(e) => setBase(e.target.value)}
                    className="w-full bg-transparent border-b border-vscode-border/60 focus:border-vscode-accent focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block font-medium text-vscode-text mb-1">
                Title <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="Title (e.g. feat: add git blame support)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent font-sans text-xs"
              />
            </div>

            <div>
              <label className="block font-medium text-vscode-text mb-1">
                Description <span className="text-vscode-textMuted font-normal">(optional)</span>
              </label>
              <textarea
                rows={4}
                placeholder="Describe your changes and context..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full bg-vscode-bg border border-vscode-border rounded p-2 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent font-sans text-xs resize-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2 mt-2 pt-3 border-t border-vscode-border/40">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSyncing}
                className="px-3 py-1.5 rounded hover:bg-vscode-hover text-vscode-text transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSyncing || !title.trim()}
                className="px-4 py-1.5 rounded bg-vscode-accent text-white font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSyncing ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Creating PR...</span>
                  </>
                ) : (
                  <>
                    <GitPullRequest size={13} />
                    <span>Create Pull Request</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
