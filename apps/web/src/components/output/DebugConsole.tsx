import React, { useState } from 'react';
import { Terminal, ChevronRight } from 'lucide-react';

export const DebugConsole: React.FC = () => {
  const [history, setHistory] = useState<Array<{ input: string; output: string }>>([
    {
      input: 'process.version',
      output: '"v22.13.0"',
    },
  ]);
  const [input, setInput] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && input.trim()) {
      let result = '';
      try {
        // Safe math or evaluation
        result = String(Function(`"use strict"; return (${input})`)());
      } catch (err) {
        result = `Error: ${String(err)}`;
      }
      setHistory((prev) => [...prev, { input, output: result }]);
      setInput('');
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden text-xs text-vscode-text font-mono">
      <div className="flex-1 p-3 overflow-y-auto space-y-2 select-text">
        <div className="text-vscode-textMuted text-[11px]">
          Debug Console — Type JavaScript expressions to evaluate in runtime context.
        </div>
        {history.map((item, idx) => (
          <div key={idx} className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-vscode-text">
              <ChevronRight size={12} className="text-vscode-accent shrink-0" />
              <span>{item.input}</span>
            </div>
            <div className="pl-4 text-emerald-400 select-text">{item.output}</div>
          </div>
        ))}
      </div>

      <div className="h-8 px-3 border-t border-vscode-border/40 flex items-center gap-2 shrink-0 bg-vscode-sidebar/30">
        <ChevronRight size={13} className="text-vscode-accent shrink-0" />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Evaluate expression..."
          className="flex-1 bg-transparent outline-none text-xs text-vscode-activeText placeholder:text-vscode-textMuted"
        />
      </div>
    </div>
  );
};
