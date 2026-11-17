import React from 'react';
import { ChevronRight, Folder, GitCommit, GitPullRequest } from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { useGitStore } from '../../stores/gitStore';
import { FileIcon } from '../explorer/FileIcon';

export const Breadcrumbs: React.FC = () => {
  const { openTabs, activeTabId } = useEditorStore();
  const { showBlame, toggleBlame, openPRModal } = useGitStore();
  const activeTab = openTabs.find((t) => t.id === activeTabId);

  if (!activeTab) return null;

  const segments = activeTab.path.split('/').filter(Boolean);

  return (
    <div className="h-6 bg-vscode-editor border-b border-vscode-border/30 px-3 flex items-center justify-between text-xs text-vscode-textMuted select-none shrink-0 overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-1.5 min-w-0">
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;

          return (
            <React.Fragment key={`${index}-${segment}`}>
              {index > 0 && (
                <ChevronRight size={12} className="text-vscode-textMuted/60 shrink-0" />
              )}
              <div
                className={`flex items-center gap-1.5 px-1 py-0.5 rounded transition-colors ${
                  isLast
                    ? 'text-vscode-text font-normal'
                    : 'text-vscode-textMuted hover:text-vscode-text hover:bg-vscode-hover cursor-pointer'
                }`}
              >
                {isLast ? (
                  <FileIcon name={segment} size={13} />
                ) : (
                  <Folder size={12} className="text-[#dcb67a] shrink-0" />
                )}
                <span className="truncate">{segment}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div className="flex items-center gap-1 shrink-0 ml-2">
        <button
          onClick={() => toggleBlame(activeTab.path)}
          title={`Toggle Git Blame Annotations (${showBlame ? 'ON' : 'OFF'})`}
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] transition-colors ${
            showBlame
              ? 'bg-vscode-accent/20 text-vscode-accent font-medium'
              : 'hover:bg-vscode-hover hover:text-vscode-text text-vscode-textMuted'
          }`}
        >
          <GitCommit size={12} />
          <span>Blame</span>
        </button>

        <button
          onClick={openPRModal}
          title="Create Pull Request"
          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] hover:bg-vscode-hover hover:text-vscode-text text-vscode-textMuted transition-colors"
        >
          <GitPullRequest size={12} />
          <span className="hidden sm:inline">PR</span>
        </button>
      </div>
    </div>
  );
};
