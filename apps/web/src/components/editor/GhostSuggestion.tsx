import React from 'react';
import { useAIStore } from '../../stores/aiStore';
import { Sparkles, Check, X } from 'lucide-react';

interface GhostSuggestionBadgeProps {
  onAccept?: () => void;
  onDismiss?: () => void;
}

export const GhostSuggestionBadge: React.FC<GhostSuggestionBadgeProps> = ({
  onAccept,
  onDismiss,
}) => {
  const { lastSuggestion, isSuggesting, setLastSuggestion } = useAIStore();

  if (isSuggesting) {
    return (
      <div className="absolute top-2 right-4 z-20 flex items-center gap-1.5 px-2.5 py-1 bg-vscode-sidebar/90 border border-vscode-border/80 rounded-md shadow-lg text-[11px] text-vscode-accent select-none backdrop-blur-xs animate-pulse">
        <Sparkles size={12} className="animate-spin" />
        <span>Generating suggestion...</span>
      </div>
    );
  }

  if (!lastSuggestion || !lastSuggestion.text.trim()) {
    return null;
  }

  const handleDismiss = () => {
    setLastSuggestion(null);
    onDismiss?.();
  };

  return (
    <div className="absolute top-2 right-4 z-20 flex items-center gap-2 px-2.5 py-1 bg-vscode-sidebar/95 border border-vscode-border rounded-md shadow-xl text-[11px] text-vscode-text select-none backdrop-blur-xs">
      <div className="flex items-center gap-1.5 text-vscode-accent">
        <Sparkles size={12} />
        <span className="font-medium text-white">{lastSuggestion.provider}</span>
      </div>
      <span className="text-vscode-textMuted font-mono">
        Tab <span className="text-vscode-text">accept</span> • Esc <span className="text-vscode-text">dismiss</span>
      </span>
      <div className="flex items-center gap-1 ml-1 border-l border-vscode-border/60 pl-1.5">
        {onAccept && (
          <button
            onClick={onAccept}
            title="Accept Suggestion (Tab)"
            className="p-0.5 rounded hover:bg-vscode-hover text-emerald-400 hover:text-emerald-300"
          >
            <Check size={12} />
          </button>
        )}
        <button
          onClick={handleDismiss}
          title="Dismiss (Esc)"
          className="p-0.5 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white"
        >
          <X size={12} />
        </button>
      </div>
    </div>
  );
};

export default GhostSuggestionBadge;
