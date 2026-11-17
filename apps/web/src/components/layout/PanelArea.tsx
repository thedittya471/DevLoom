import { useUIStore, type PanelTab } from '../../stores/uiStore';
import { useDiagnosticsStore } from '../../stores/diagnosticsStore';
import { X, ChevronDown, Terminal, AlertCircle, FileText, Bug } from 'lucide-react';
import { cn } from '../../lib/utils';
import { TerminalPanel } from '../terminal/TerminalPanel';
import { OutputPanel } from '../output/OutputPanel';
import { ProblemsPanel } from '../output/ProblemsPanel';
import { DebugConsole } from '../output/DebugConsole';

export function PanelArea() {
  const { panelTab, setPanelTab, togglePanel } = useUIStore();
  const { problems } = useDiagnosticsStore();

  const tabs: Array<{ id: PanelTab; label: string; icon: typeof Terminal; badge?: number }> = [
    { id: 'terminal', label: 'TERMINAL', icon: Terminal },
    { id: 'output', label: 'OUTPUT', icon: FileText },
    { id: 'problems', label: 'PROBLEMS', icon: AlertCircle, badge: problems.length },
    { id: 'debug', label: 'DEBUG CONSOLE', icon: Bug },
  ];

  return (
    <div className="h-full w-full bg-vscode-panel flex flex-col select-none overflow-hidden border-t border-vscode-border/50">
      <div className="h-8 px-3 flex items-center justify-between border-b border-vscode-border/40 text-xs shrink-0">
        <div className="flex items-center gap-4 h-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = panelTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setPanelTab(tab.id)}
                className={cn(
                  'h-full flex items-center gap-1.5 font-medium tracking-wide transition-colors relative',
                  isActive
                    ? 'text-vscode-activeText'
                    : 'text-vscode-textMuted hover:text-vscode-text'
                )}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-vscode-accent text-[10px] text-white font-mono">
                    {tab.badge}
                  </span>
                )}
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-vscode-accent" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 text-vscode-textMuted">
          <button
            onClick={togglePanel}
            title="Close Panel"
            className="p-1 hover:bg-vscode-hover rounded hover:text-vscode-activeText transition-colors"
          >
            <ChevronDown size={14} />
          </button>
          <button
            onClick={togglePanel}
            title="Close Panel"
            className="p-1 hover:bg-vscode-hover rounded hover:text-vscode-activeText transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden text-vscode-text bg-vscode-panel">
        {panelTab === 'terminal' && <TerminalPanel />}
        {panelTab === 'output' && <OutputPanel />}
        {panelTab === 'problems' && <ProblemsPanel />}
        {panelTab === 'debug' && <DebugConsole />}
      </div>
    </div>
  );
}
