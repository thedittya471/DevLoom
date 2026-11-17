import { AlertCircle, AlertTriangle, Bell, RefreshCw, Sparkles } from 'lucide-react';
import { useEditorStore } from '../../stores/editorStore';
import { useGitStore } from '../../stores/gitStore';
import { useAIStore } from '../../stores/aiStore';
import { BranchSelector } from '../git/BranchSelector';

export function Statusbar() {
  const { openTabs, activeTabId } = useEditorStore();
  const { ahead, behind, isSyncing, sync } = useGitStore();
  const { isSuggesting } = useAIStore();
  const activeTab = openTabs.find((t) => t.id === activeTabId);

  return (
    <footer className="h-6 bg-vscode-statusbar text-white px-3 flex items-center justify-between text-[11px] select-none shrink-0 font-sans">
      <div className="flex items-center gap-3">
        <BranchSelector />

        <button
          onClick={() => sync()}
          disabled={isSyncing}
          title={`Synchronize Changes (ahead ${ahead}, behind ${behind})`}
          className="flex items-center gap-1 hover:bg-black/10 px-1 py-0.5 rounded transition-colors text-white"
        >
          <RefreshCw size={11} className={isSyncing ? 'animate-spin' : ''} />
          <span>{behind}↓ {ahead}↑</span>
        </button>

        <button className="flex items-center gap-2 hover:bg-black/10 px-1 py-0.5 rounded transition-colors text-white/90">
          <span className="flex items-center gap-0.5">
            <AlertCircle size={11} /> 0
          </span>
          <span className="flex items-center gap-0.5">
            <AlertTriangle size={11} /> 0
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3 text-white/90">
        <div
          className="flex items-center gap-1.5 hover:bg-black/10 px-1 py-0.5 rounded transition-colors cursor-default"
          title="AI Inline Ghost Suggestions"
        >
          <Sparkles size={11} className={isSuggesting ? 'animate-spin text-amber-300' : 'text-white/80'} />
          <span>{isSuggesting ? 'AI Thinking...' : 'AI Ready'}</span>
        </div>
        <span>Ln 1, Col 1</span>
        <span>Spaces: 2</span>
        <span>UTF-8</span>
        <span className="capitalize">{activeTab?.language || 'Plain Text'}</span>
        <button title="Notifications" className="hover:bg-black/10 p-0.5 rounded transition-colors">
          <Bell size={12} />
        </button>
      </div>
    </footer>
  );
}
