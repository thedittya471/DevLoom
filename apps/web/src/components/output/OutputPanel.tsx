import React, { useEffect } from 'react';
import { useDiagnosticsStore } from '../../stores/diagnosticsStore';
import { RotateCw, Trash2 } from 'lucide-react';

export const OutputPanel: React.FC = () => {
  const {
    outputLogs,
    activeChannel,
    setActiveChannel,
    fetchServerLogs,
  } = useDiagnosticsStore();

  useEffect(() => {
    fetchServerLogs();
  }, [fetchServerLogs]);

  const channels = ['Server', 'Tasks', 'Git'];
  const filtered = outputLogs.filter((log) => log.channel === activeChannel);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden text-xs text-vscode-text">
      <div className="h-7 px-3 border-b border-vscode-border/40 flex items-center justify-between shrink-0 bg-vscode-sidebar/40">
        <div className="flex items-center gap-2">
          <span className="text-vscode-textMuted text-[11px] font-medium">CHANNEL:</span>
          <select
            value={activeChannel}
            onChange={(e) => setActiveChannel(e.target.value)}
            className="bg-vscode-inputBg border border-vscode-border rounded px-2 py-0.5 text-xs text-vscode-activeText outline-none cursor-pointer"
          >
            {channels.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => fetchServerLogs()}
            title="Refresh Server Logs"
            className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-vscode-activeText transition-colors"
          >
            <RotateCw size={12} />
          </button>
        </div>
      </div>

      <div className="flex-1 p-3 font-mono text-xs overflow-y-auto space-y-1 select-text">
        {filtered.length === 0 ? (
          <div className="text-vscode-textMuted">No output logs for {activeChannel}.</div>
        ) : (
          filtered.map((log, idx) => (
            <div key={idx} className="flex items-start gap-2 leading-relaxed">
              <span className="text-vscode-textMuted shrink-0 select-none">
                [{log.timestamp}]
              </span>
              <span className="text-vscode-text break-all">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
