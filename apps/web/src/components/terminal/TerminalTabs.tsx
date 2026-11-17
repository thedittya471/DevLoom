import React, { useState, useRef, useEffect } from 'react';
import { Plus, X, Terminal as TerminalIcon, ChevronDown, Code2 } from 'lucide-react';
import { useTerminalStore } from '../../stores/terminalStore';

export const TerminalTabs: React.FC = () => {
  const {
    terminals,
    activeTerminalId,
    setActiveTerminal,
    createTerminal,
    closeTerminal,
  } = useTerminalStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      window.addEventListener('mousedown', handleClickOutside);
    }
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 px-2 select-none relative">
      {terminals.map((session) => {
        const isActive = session.id === activeTerminalId;
        const isNode = session.shell === 'node';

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
            {isNode ? (
              <Code2 size={12} className="shrink-0 text-emerald-400" />
            ) : (
              <TerminalIcon size={12} className="shrink-0 text-vscode-accent" />
            )}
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

      <div ref={menuRef} className="relative flex items-center shrink-0">
        <button
          onClick={() => createTerminal(undefined, undefined, 'zsh')}
          title="New Terminal (zsh)"
          className="p-1 rounded-l hover:bg-vscode-hover text-vscode-textMuted hover:text-vscode-activeText transition-colors flex items-center"
        >
          <Plus size={13} />
        </button>
        <button
          onClick={() => setMenuOpen((prev) => !prev)}
          title="Select Profile..."
          className="p-1 rounded-r hover:bg-vscode-hover text-vscode-textMuted hover:text-vscode-activeText transition-colors border-l border-vscode-border/30"
        >
          <ChevronDown size={11} />
        </button>

        {menuOpen && (
          <div className="absolute top-full left-0 mt-1 w-44 bg-vscode-sidebar border border-vscode-border rounded shadow-xl py-1 z-50 text-xs text-vscode-text font-sans">
            <button
              onClick={() => {
                createTerminal(undefined, undefined, 'zsh');
                setMenuOpen(false);
              }}
              className="w-full px-2.5 py-1.5 flex items-center gap-2 hover:bg-vscode-hover hover:text-white text-left transition-colors"
            >
              <TerminalIcon size={13} className="text-vscode-accent" />
              <span>zsh (Default Shell)</span>
            </button>
            <button
              onClick={() => {
                createTerminal(undefined, undefined, 'bash');
                setMenuOpen(false);
              }}
              className="w-full px-2.5 py-1.5 flex items-center gap-2 hover:bg-vscode-hover hover:text-white text-left transition-colors"
            >
              <TerminalIcon size={13} className="text-vscode-textMuted" />
              <span>bash</span>
            </button>
            <button
              onClick={() => {
                createTerminal('node REPL', undefined, 'node');
                setMenuOpen(false);
              }}
              className="w-full px-2.5 py-1.5 flex items-center gap-2 hover:bg-vscode-hover hover:text-white text-left transition-colors border-t border-vscode-border/40"
            >
              <Code2 size={13} className="text-emerald-400" />
              <span>Node.js REPL</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
