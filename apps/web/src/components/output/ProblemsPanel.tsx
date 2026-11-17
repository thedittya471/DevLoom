import React from 'react';
import { AlertCircle, AlertTriangle, Info, Trash2, FileText } from 'lucide-react';
import { useDiagnosticsStore } from '../../stores/diagnosticsStore';
import { useEditorStore } from '../../stores/editorStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { getLanguageFromExt } from '@web-code-editor/shared';

export const ProblemsPanel: React.FC = () => {
  const { problems, clearProblems } = useDiagnosticsStore();
  const { openFile } = useEditorStore();
  const { readFile } = useFileSystemStore();

  const handleSelectProblem = async (file: string) => {
    try {
      const normalized = file.startsWith('/') ? file : `/${file}`;
      const content = await readFile(normalized);
      openFile({
        id: normalized,
        path: normalized,
        name: normalized.split('/').pop() || file,
        language: getLanguageFromExt(file),
        content,
      });
    } catch {
      // File not found in LightningFS
    }
  };

  if (problems.length === 0) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center p-6 text-xs text-vscode-textMuted select-none">
        <p>No problems have been detected in the workspace.</p>
      </div>
    );
  }

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;

  return (
    <div className="h-full w-full flex flex-col overflow-hidden text-xs text-vscode-text">
      <div className="h-7 px-3 border-b border-vscode-border/40 flex items-center justify-between shrink-0 bg-vscode-sidebar/40">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-rose-400 font-medium">
            <AlertCircle size={12} /> {errorCount} {errorCount === 1 ? 'Error' : 'Errors'}
          </span>
          <span className="flex items-center gap-1 text-amber-400 font-medium">
            <AlertTriangle size={12} /> {warningCount} {warningCount === 1 ? 'Warning' : 'Warnings'}
          </span>
        </div>

        <button
          onClick={clearProblems}
          title="Clear Problems"
          className="p-1 hover:bg-vscode-hover rounded text-vscode-textMuted hover:text-vscode-activeText transition-colors"
        >
          <Trash2 size={13} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-vscode-border/30">
        {problems.map((p) => {
          const Icon =
            p.severity === 'error'
              ? AlertCircle
              : p.severity === 'warning'
              ? AlertTriangle
              : Info;

          const color =
            p.severity === 'error'
              ? 'text-rose-400'
              : p.severity === 'warning'
              ? 'text-amber-400'
              : 'text-sky-400';

          return (
            <div
              key={p.id}
              onClick={() => handleSelectProblem(p.file)}
              className="px-3 py-1.5 flex items-start gap-2 hover:bg-vscode-hover/50 cursor-pointer transition-colors"
            >
              <Icon size={14} className={`${color} shrink-0 mt-0.5`} />
              <div className="flex-1 min-w-0">
                <div className="text-vscode-activeText font-medium truncate">
                  {p.message}
                  {p.code && (
                    <span className="ml-1.5 text-[10px] text-vscode-textMuted font-mono">
                      [{p.code}]
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-vscode-textMuted flex items-center gap-1 font-mono">
                  <FileText size={11} />
                  <span>{p.file}</span>
                  <span>[{p.line}, {p.col}]</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
