import React, { useState, useEffect } from 'react';
import { X, Globe, Plus, Trash2, RefreshCw, Loader2, AlertCircle, Link } from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';

export const RemoteManagerModal: React.FC = () => {
  const {
    isRemoteModalOpen,
    closeRemoteModal,
    remotes,
    fetchRemotes,
    addRemote,
    removeRemote,
    fetchRemote,
    isLoading,
    isSyncing,
    error,
  } = useGitStore();

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (isRemoteModalOpen) {
      fetchRemotes();
    }
  }, [isRemoteModalOpen, fetchRemotes]);

  if (!isRemoteModalOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      setLocalError('Both remote name and URL are required.');
      return;
    }
    setLocalError(null);
    setIsSubmitting(true);
    try {
      const ok = await addRemote(name.trim(), url.trim());
      if (ok) {
        setName('');
        setUrl('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (remoteName: string) => {
    if (window.confirm(`Are you sure you want to remove remote "${remoteName}"?`)) {
      await removeRemote(remoteName);
    }
  };

  const handleFetch = async (remoteName: string) => {
    await fetchRemote(remoteName);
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
            <Globe size={16} className="text-vscode-accent" />
            <span>Manage Git Remotes</span>
          </div>
          <button
            onClick={closeRemoteModal}
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col gap-4 max-h-[70vh] overflow-y-auto">
          {(localError || error) && (
            <div className="p-2 bg-rose-950/40 border border-rose-800/50 text-rose-300 rounded flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0 text-rose-400" />
              <span className="truncate">{localError || error}</span>
            </div>
          )}

          {/* Existing Remotes */}
          <div>
            <div className="flex items-center justify-between text-vscode-textMuted font-semibold text-[10px] uppercase tracking-wider mb-2">
              <span>Configured Remotes ({remotes.length})</span>
              <button
                onClick={() => fetchRemotes()}
                title="Refresh Remotes"
                className="hover:text-white transition-colors"
              >
                <RefreshCw size={11} className={isLoading ? 'animate-spin' : ''} />
              </button>
            </div>

            {remotes.length === 0 ? (
              <div className="p-4 rounded border border-dashed border-vscode-border/60 text-center text-vscode-textMuted text-xs">
                No remotes configured yet. Add one below to push or pull changes.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {remotes.map((r) => (
                  <div
                    key={r.name}
                    className="p-3 bg-vscode-bg border border-vscode-border/60 rounded flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-xs">{r.name}</span>
                      </div>
                      <div className="text-[11px] text-vscode-textMuted font-mono truncate mt-0.5 flex items-center gap-1">
                        <Link size={10} className="shrink-0 opacity-70" />
                        <span className="truncate">{r.url || r.fetchUrl}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleFetch(r.name)}
                        disabled={isSyncing}
                        title={`Fetch from ${r.name}`}
                        className="p-1.5 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
                      >
                        <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
                      </button>
                      <button
                        onClick={() => handleRemove(r.name)}
                        title={`Remove ${r.name}`}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-vscode-textMuted hover:text-rose-400 transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Remote Form */}
          <form onSubmit={handleAdd} className="border-t border-vscode-border/40 pt-3 flex flex-col gap-2.5">
            <span className="text-vscode-textMuted font-semibold text-[10px] uppercase tracking-wider">
              Add New Remote
            </span>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <input
                  type="text"
                  placeholder="Remote name (e.g. origin)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent text-xs font-mono"
                />
              </div>

              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Git URL (e.g. https://github.com/...)"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text placeholder-vscode-textMuted focus:outline-none focus:border-vscode-accent text-xs font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !url.trim()}
              className="self-end px-3 py-1.5 rounded bg-vscode-accent text-white font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 disabled:opacity-50 text-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <Plus size={12} />
                  <span>Add Remote</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-vscode-activitybar/60 border-t border-vscode-border/40 flex justify-end">
          <button
            onClick={closeRemoteModal}
            className="px-3 py-1 rounded bg-vscode-hover text-white text-xs hover:bg-vscode-border transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
