import { useEditorStore } from '../../stores/editorStore';
import { X, Code2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export function EditorArea() {
  const { openTabs, activeTabId, setActiveTab, closeTab } = useEditorStore();
  const activeTab = openTabs.find((t) => t.id === activeTabId);

  return (
    <div className="h-full w-full bg-vscode-editor flex flex-col select-none overflow-hidden">
      <div className="h-9 bg-vscode-tabInactive flex items-center overflow-x-auto border-b border-vscode-border/50 shrink-0">
        {openTabs.map((tab) => {
          const isActive = tab.id === activeTabId;

          return (
            <div
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'group h-full px-3 flex items-center gap-2 border-r border-vscode-border/40 text-xs cursor-pointer min-w-[120px] max-w-[200px] transition-colors',
                isActive
                  ? 'bg-vscode-editor text-vscode-text border-t-2 border-t-vscode-accent'
                  : 'text-vscode-textMuted hover:bg-vscode-tabHover hover:text-vscode-text'
              )}
            >
              <span className="truncate flex-1">{tab.name}</span>
              {tab.isModified && (
                <span className="w-2 h-2 rounded-full bg-white group-hover:hidden shrink-0" />
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className={cn(
                  'p-0.5 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white shrink-0',
                  tab.isModified ? 'hidden group-hover:block' : 'opacity-0 group-hover:opacity-100'
                )}
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex-1 relative flex flex-col overflow-hidden">
        {activeTab ? (
          <div className="flex-1 p-6 font-mono text-sm overflow-auto text-vscode-text">
            <div className="text-vscode-textMuted text-xs mb-4">
              Viewing: {activeTab.path} ({activeTab.language})
            </div>
            <pre className="whitespace-pre-wrap leading-relaxed">
              <code>{activeTab.path}</code>
            </pre>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-vscode-textMuted">
            <Code2 size={48} strokeWidth={1} className="mb-4 text-vscode-textMuted/40" />
            <h2 className="text-lg font-semibold text-vscode-text mb-1">WebCodeEditor</h2>
            <p className="text-xs text-vscode-textMuted max-w-sm mb-4">
              Open a file from the explorer or create a new file to start coding.
            </p>
            <div className="text-xs space-y-1.5 text-vscode-textMuted/80">
              <div><kbd className="bg-vscode-tabInactive px-1.5 py-0.5 rounded border border-vscode-border">Ctrl+Shift+P</kbd> Command Palette</div>
              <div><kbd className="bg-vscode-tabInactive px-1.5 py-0.5 rounded border border-vscode-border">Ctrl+`</kbd> Toggle Terminal</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
