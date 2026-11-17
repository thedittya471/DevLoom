import React, { useEffect, useState } from 'react';
import { GitCommit as GitCommitIcon, RotateCw, Copy, Check, Calendar, User } from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';

function formatDate(timestamp: number): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const now = Date.now();
  const diffSec = Math.floor((now - date.getTime()) / 1000);

  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export const CommitHistory: React.FC = () => {
  const { log, isLoading, fetchLog } = useGitStore();
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  useEffect(() => {
    fetchLog();
  }, [fetchLog]);

  const handleCopyHash = (hash: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 1500);
  };

  if (log.length === 0 && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center text-xs text-vscode-textMuted">
        <GitCommitIcon size={32} className="mb-2 opacity-40" />
        <p>No commits found in this repository.</p>
        <button
          onClick={() => fetchLog()}
          className="mt-3 px-3 py-1 bg-vscode-hover hover:bg-vscode-accent text-white rounded transition-colors"
        >
          Refresh Log
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 text-xs">
      <div className="p-2 border-b border-vscode-border/50 flex items-center justify-between text-vscode-textMuted shrink-0">
        <span className="font-semibold uppercase tracking-wider text-[10px]">
          Commit History ({log.length})
        </span>
        <button
          onClick={() => fetchLog()}
          title="Refresh History"
          className="p-1 hover:bg-vscode-hover hover:text-white rounded transition-colors"
        >
          <RotateCw size={12} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-vscode-border/30">
        {log.map((commit) => {
          const shortHash = commit.shortHash || commit.hash.slice(0, 7);
          const isCopied = copiedHash === commit.hash;

          return (
            <div
              key={commit.hash}
              className="p-2.5 hover:bg-vscode-hover/50 transition-colors group flex flex-col gap-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium text-vscode-text text-xs leading-snug line-clamp-2">
                  {commit.message}
                </span>
                <button
                  onClick={(e) => handleCopyHash(commit.hash, e)}
                  title="Copy Commit Hash"
                  className="px-1.5 py-0.5 bg-vscode-bg border border-vscode-border/60 hover:border-vscode-accent rounded text-[10px] font-mono text-vscode-textMuted hover:text-white shrink-0 flex items-center gap-1 transition-colors"
                >
                  {isCopied ? <Check size={10} className="text-green-400" /> : <Copy size={10} />}
                  <span>{shortHash}</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-vscode-textMuted pt-0.5">
                <div className="flex items-center gap-1 truncate max-w-[150px]">
                  <User size={11} className="shrink-0 opacity-70" />
                  <span className="truncate">{commit.author?.name || 'Unknown'}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0 text-[10px]">
                  <Calendar size={10} className="opacity-70" />
                  <span>{formatDate(commit.timestamp)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
