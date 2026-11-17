import React, { useState, useRef, useEffect } from 'react';
import { GitBranch, Check, Plus, Search, Loader2 } from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';

export const BranchSelector: React.FC = () => {
  const { branch, branches, isClean, isLoading, switchBranch, createBranch, fetchBranches } =
    useGitStore();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchBranches();
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen, fetchBranches]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }
  }, [isOpen]);

  const filteredBranches = branches.filter((b) =>
    b.name.toLowerCase().includes(query.toLowerCase())
  );

  const exactMatch = branches.some((b) => b.name.toLowerCase() === query.trim().toLowerCase());
  const canCreate = query.trim().length > 0 && !exactMatch;

  const handleSelect = async (branchName: string) => {
    if (branchName === branch) {
      setIsOpen(false);
      return;
    }
    setIsSubmitting(true);
    try {
      await switchBranch(branchName);
      setIsOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreate = async () => {
    if (!canCreate) return;
    setIsSubmitting(true);
    try {
      await createBranch(query.trim());
      setIsOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative inline-block font-sans" ref={containerRef}>
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        title={`Current Branch: ${branch}${!isClean ? ' (modified)' : ''} - Click to switch/create`}
        className="flex items-center gap-1.5 hover:bg-black/20 px-1.5 py-0.5 rounded transition-colors text-white text-[11px]"
      >
        <GitBranch size={12} className="text-white shrink-0" />
        <span className="font-medium truncate max-w-[140px]">
          {branch || 'main'}
          {!isClean ? '*' : ''}
        </span>
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 mb-1 w-64 bg-vscode-sidebar border border-vscode-border rounded shadow-2xl z-50 overflow-hidden text-xs text-vscode-text animate-in fade-in zoom-in-95 duration-100">
          <div className="p-2 border-b border-vscode-border/60 bg-vscode-activitybar flex items-center gap-1.5">
            <Search size={13} className="text-vscode-textMuted shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search or create branch..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (exactMatch) {
                    handleSelect(query.trim());
                  } else if (canCreate) {
                    handleCreate();
                  }
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              className="w-full bg-transparent text-vscode-text focus:outline-none placeholder-vscode-textMuted text-xs"
            />
            {isSubmitting && <Loader2 size={13} className="animate-spin text-vscode-textMuted shrink-0" />}
          </div>

          <div className="max-h-56 overflow-y-auto py-1">
            {canCreate && (
              <button
                onClick={handleCreate}
                disabled={isSubmitting}
                className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-vscode-hover text-vscode-accent text-left transition-colors border-b border-vscode-border/30"
              >
                <Plus size={13} />
                <span className="truncate">Create branch <strong>"{query.trim()}"</strong></span>
              </button>
            )}

            {filteredBranches.length === 0 && !canCreate && (
              <div className="px-3 py-2 text-vscode-textMuted text-center">No branches found</div>
            )}

            {filteredBranches.map((b) => {
              const isCurrent = b.name === branch;
              return (
                <button
                  key={b.name}
                  onClick={() => handleSelect(b.name)}
                  disabled={isSubmitting}
                  className={`w-full px-3 py-1.5 flex items-center justify-between hover:bg-vscode-hover text-left transition-colors ${
                    isCurrent ? 'bg-vscode-activeText/10 text-white font-medium' : 'text-vscode-text'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <GitBranch size={12} className={isCurrent ? 'text-vscode-accent' : 'text-vscode-textMuted'} />
                    <span className="truncate">{b.name}</span>
                  </div>
                  {isCurrent && <Check size={13} className="text-vscode-accent shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
