import React from 'react';
import { Plus, X, Terminal as TerminalIcon } from 'lucide-react';
import { useTerminalStore } from '../../stores/terminalStore';

export const TerminalTabs: React.FC = () => {
  const {
    terminals,
    activeTerminalId,
    setActiveTerminal,
    createTerminal,
    closeTerminal,
  } = useTerminalStore();

  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 px-2 select-none">
      {terminals.map((session) => {
        const isActive = session.id === activeTerminalId;

        return (
          <div
            key={session.id}
            onClick={() => setActiveTerminal(session.id)}
            className={`group flex items-center gap-1.5 px-2 py-0.5 rounded text-xs cursor-pointer transition-colors ${
              isActive
                ? 'bg-vscode-hover text-vscode-activeText font-medium'
                : 'text-vscode-textMuted hover:text-vscode-text hover:bg-vscode-hover/50'
            }`}
          >
            <TerminalIcon size={12} className="shrink-0 text-vscode-accent" />
            <span className="truncate max-w-[120px]">{session.name}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                closeTerminal(session.id);
              }}
              title="Kill Terminal"
              className="p-0.5 rounded hover:bg-vscode-border text-vscode-textMuted hover:text-vscode-activeText opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={11} />
            </button>
          </div>
        );
      })}

      <button
        onClick={() => createTerminal()}
        title="New Terminal (Ctrl+Shift+`)"
        className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-vscode-activeText transition-colors shrink-0"
      >
        <Plus size={13} />
      </button>
    </div>
  );
};
