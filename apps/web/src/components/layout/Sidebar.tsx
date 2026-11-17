import { useUIStore } from '../../stores/uiStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { MoreHorizontal, RefreshCw } from 'lucide-react';

export function Sidebar() {
  const { sidebarView } = useUIStore();
  const { fileTree, loadTree, isLoading } = useFileSystemStore();

  const titles = {
    explorer: 'EXPLORER',
    search: 'SEARCH',
    git: 'SOURCE CONTROL',
    ai: 'AI ASSISTANT',
  };

  return (
    <div className="h-full w-full bg-vscode-sidebar flex flex-col select-none overflow-hidden text-vscode-text">
      <div className="h-9 px-4 flex items-center justify-between border-b border-vscode-border/50 text-xs font-semibold text-vscode-textMuted tracking-wider">
        <span>{titles[sidebarView]}</span>
        <div className="flex items-center gap-1">
          {sidebarView === 'explorer' && (
            <button
              onClick={() => loadTree()}
              title="Refresh Explorer"
              className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            </button>
          )}
          <button
            title="More Actions..."
            className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
          >
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {sidebarView === 'explorer' && (
          <div className="p-3 text-xs text-vscode-textMuted">
            <div className="font-semibold text-vscode-text mb-2 text-[11px]">WORKSPACE</div>
            {fileTree.length === 0 ? (
              <div className="py-4 text-center">No files in workspace</div>
            ) : (
              <div className="space-y-1">
                {fileTree.map((node) => (
                  <div key={node.id} className="flex items-center gap-2 py-0.5 px-1 hover:bg-vscode-hover rounded cursor-pointer">
                    <span>{node.type === 'directory' ? '📁' : '📄'}</span>
                    <span className="truncate">{node.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {sidebarView === 'search' && (
          <div className="p-3 text-xs text-vscode-textMuted">
            <input
              type="text"
              placeholder="Search across files..."
              className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text focus:outline-none focus:border-vscode-accent"
            />
          </div>
        )}

        {sidebarView === 'git' && (
          <div className="p-3 text-xs text-vscode-textMuted">
            <div>No changes detected</div>
          </div>
        )}

        {sidebarView === 'ai' && (
          <div className="p-3 text-xs text-vscode-textMuted">
            <div>AI Assistant ready. Ask a question or generate code.</div>
          </div>
        )}
      </div>
    </div>
  );
}
