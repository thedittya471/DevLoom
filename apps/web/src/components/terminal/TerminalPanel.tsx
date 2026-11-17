import React, { useEffect } from 'react';
import { TerminalTabs } from './TerminalTabs';
import { TerminalInstance } from './TerminalInstance';
import { useTerminalStore } from '../../stores/terminalStore';
import { Trash2, Plus, Ban } from 'lucide-react';

export const TerminalPanel: React.FC = () => {
  const { terminals, activeTerminalId, createTerminal, closeTerminal } =
    useTerminalStore();

  useEffect(() => {
    if (terminals.length === 0) {
      createTerminal('zsh 1', undefined, 'zsh');
    }
  }, [terminals.length, createTerminal]);

  if (terminals.length === 0) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-4 text-xs text-vscode-textMuted select-none">
        <p className="mb-2">No active terminal sessions.</p>
        <button
          onClick={() => createTerminal('zsh 1', undefined, 'zsh')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-vscode-accent text-white hover:bg-vscode-accentHover transition-colors"
        >
          <Plus size={14} />
          <span>New Terminal</span>
        </button>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-vscode-panel">
      <div className="h-7 px-2 border-b border-vscode-border/40 flex items-center justify-between shrink-0 bg-vscode-sidebar/50">
        <TerminalTabs />

        <div className="flex items-center gap-1 shrink-0 text-vscode-textMuted">
          {activeTerminalId && (
            <>
              <button
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('terminal:clear', {
                      detail: { sessionId: activeTerminalId },
                    })
                  );
                }}
                title="Clear Terminal (Ctrl+L)"
                className="p-1 hover:bg-vscode-hover rounded hover:text-vscode-activeText transition-colors"
              >
                <Ban size={13} />
              </button>
              <button
                onClick={() => closeTerminal(activeTerminalId)}
                title="Kill Terminal Session"
                className="p-1 hover:bg-vscode-hover rounded hover:text-vscode-activeText transition-colors"
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 relative overflow-hidden bg-vscode-panel">
        {terminals.map((session) => (
          <TerminalInstance
            key={session.id}
            session={session}
            isActive={session.id === activeTerminalId}
          />
        ))}
      </div>
    </div>
  );
};
