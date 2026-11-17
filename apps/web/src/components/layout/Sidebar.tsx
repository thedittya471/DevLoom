import { useUIStore } from '../../stores/uiStore';
import { MoreHorizontal } from 'lucide-react';
import { FileTree } from '../explorer/FileTree';

export function Sidebar() {
  const { sidebarView } = useUIStore();

  const titles = {
    explorer: 'EXPLORER',
    search: 'SEARCH',
    git: 'SOURCE CONTROL',
    ai: 'AI ASSISTANT',
  };

  return (
    <div className="h-full w-full bg-vscode-sidebar flex flex-col select-none overflow-hidden text-vscode-text">
      <div className="h-9 px-4 flex items-center justify-between border-b border-vscode-border/50 text-xs font-semibold text-vscode-textMuted tracking-wider shrink-0">
        <span>{titles[sidebarView]}</span>
        <div className="flex items-center gap-1">
          <button
            title="More Actions..."
            className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-white transition-colors"
          >
            <MoreHorizontal size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {sidebarView === 'explorer' && <FileTree />}

        {sidebarView === 'search' && (
          <div className="p-3 text-xs text-vscode-textMuted overflow-y-auto">
            <input
              type="text"
              placeholder="Search across files..."
              className="w-full bg-vscode-bg border border-vscode-border rounded px-2.5 py-1.5 text-vscode-text focus:outline-none focus:border-vscode-accent"
            />
          </div>
        )}

        {sidebarView === 'git' && (
          <div className="p-3 text-xs text-vscode-textMuted overflow-y-auto">
            <div>No changes detected</div>
          </div>
        )}

        {sidebarView === 'ai' && (
          <div className="p-3 text-xs text-vscode-textMuted overflow-y-auto">
            <div>AI Assistant ready. Ask a question or generate code.</div>
          </div>
        )}
      </div>
    </div>
  );
}
