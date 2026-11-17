import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type * as monaco from 'monaco-editor';
import { PanelGroup, Panel, PanelResizeHandle } from 'react-resizable-panels';
import {
  GitMerge,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowRightLeft,
  Layers,
  FileCheck2,
  AlertTriangle,
  Save,
  RotateCcw,
} from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';
import { useSettingsStore } from '../../stores/settingsStore';
import {
  parseConflictMarkers,
  applyConflictResolutions,
  hasConflictMarkers,
  getLanguageFromExt,
  type ParsedConflictHunk,
} from '@web-code-editor/shared';

export const MergeConflictResolver: React.FC = () => {
  const {
    conflictFile,
    conflictContent,
    closeConflictResolver,
    resolveConflict,
    isLoading,
  } = useGitStore();
  const settings = useSettingsStore();

  const filePath = conflictFile?.path || '';
  const language = filePath ? getLanguageFromExt(filePath) : 'plaintext';

  // Parsed conflict hunks
  const hunks = useMemo(() => parseConflictMarkers(conflictContent), [conflictContent]);

  // Resolution map: hunkId -> resolved string content
  const [resolutions, setResolutions] = useState<Record<string, string>>({});
  const [hunkSelections, setHunkSelections] = useState<
    Record<string, 'current' | 'incoming' | 'both' | 'manual'>
  >({});
  const [activeHunkIndex, setActiveHunkIndex] = useState<number>(0);
  const [resultText, setResultText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  // Initialize result text and default resolutions when conflictContent or hunks change
  useEffect(() => {
    const initialResolutions: Record<string, string> = {};
    const initialSelections: Record<string, 'current' | 'incoming' | 'both' | 'manual'> = {};

    hunks.forEach((hunk) => {
      // Default to current hunk
      initialResolutions[hunk.id] = hunk.currentContent;
      initialSelections[hunk.id] = 'current';
    });

    setResolutions(initialResolutions);
    setHunkSelections(initialSelections);
    setResultText(applyConflictResolutions(conflictContent, initialResolutions));
    setActiveHunkIndex(0);
  }, [conflictContent, hunks]);

  const activeHunk: ParsedConflictHunk | undefined = hunks[activeHunkIndex];

  const updateResolution = useCallback(
    (hunkId: string, type: 'current' | 'incoming' | 'both', content: string) => {
      setHunkSelections((prev) => ({ ...prev, [hunkId]: type }));
      setResolutions((prev) => {
        const next = { ...prev, [hunkId]: content };
        const newResult = applyConflictResolutions(conflictContent, next);
        setResultText(newResult);
        return next;
      });
    },
    [conflictContent]
  );

  const handleAcceptCurrent = (hunk: ParsedConflictHunk) => {
    updateResolution(hunk.id, 'current', hunk.currentContent);
  };

  const handleAcceptIncoming = (hunk: ParsedConflictHunk) => {
    updateResolution(hunk.id, 'incoming', hunk.incomingContent);
  };

  const handleAcceptBoth = (hunk: ParsedConflictHunk) => {
    const both = `${hunk.currentContent}${hunk.incomingContent}`;
    updateResolution(hunk.id, 'both', both);
  };

  const handleAcceptAll = (type: 'current' | 'incoming' | 'both') => {
    const nextResolutions: Record<string, string> = {};
    const nextSelections: Record<string, 'current' | 'incoming' | 'both' | 'manual'> = {};

    hunks.forEach((h) => {
      if (type === 'current') {
        nextResolutions[h.id] = h.currentContent;
      } else if (type === 'incoming') {
        nextResolutions[h.id] = h.incomingContent;
      } else {
        nextResolutions[h.id] = `${h.currentContent}${h.incomingContent}`;
      }
      nextSelections[h.id] = type;
    });

    setResolutions(nextResolutions);
    setHunkSelections(nextSelections);
    setResultText(applyConflictResolutions(conflictContent, nextResolutions));
  };

  const handleEditorChange = (val?: string) => {
    if (val !== undefined) {
      setResultText(val);
    }
  };

  const handleMarkResolved = async () => {
    if (!conflictFile || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await resolveConflict(conflictFile.path, resultText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const remainingMarkers = hasConflictMarkers(resultText);

  if (!conflictFile) return null;

  return (
    <div className="h-full w-full flex flex-col bg-vscode-editor text-vscode-text select-none overflow-hidden font-sans">
      {/* Top Header Bar */}
      <div className="h-10 px-3 bg-vscode-tabInactive border-b border-vscode-border/50 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <GitMerge size={15} className="text-amber-400 shrink-0" />
          <span className="font-semibold text-white truncate">{conflictFile.path}</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-400/20 text-amber-400">
            {hunks.length} {hunks.length === 1 ? 'Conflict' : 'Conflicts'}
          </span>
        </div>

        {/* Hunk Navigation & Batch Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {hunks.length > 1 && (
            <div className="flex items-center gap-1 bg-vscode-bg px-2 py-0.5 rounded border border-vscode-border text-[11px]">
              <button
                onClick={() => setActiveHunkIndex((prev) => Math.max(0, prev - 1))}
                disabled={activeHunkIndex === 0}
                title="Previous conflict"
                className="hover:text-white disabled:opacity-40"
              >
                <ChevronLeft size={13} />
              </button>
              <span className="font-mono">
                {activeHunkIndex + 1} / {hunks.length}
              </span>
              <button
                onClick={() => setActiveHunkIndex((prev) => Math.min(hunks.length - 1, prev + 1))}
                disabled={activeHunkIndex === hunks.length - 1}
                title="Next conflict"
                className="hover:text-white disabled:opacity-40"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}

          <div className="hidden lg:flex items-center gap-1 border-l border-vscode-border/50 pl-2">
            <button
              onClick={() => handleAcceptAll('current')}
              className="px-2 py-1 rounded hover:bg-vscode-hover text-[11px] text-vscode-textMuted hover:text-white transition-colors"
            >
              Accept All Current
            </button>
            <button
              onClick={() => handleAcceptAll('incoming')}
              className="px-2 py-1 rounded hover:bg-vscode-hover text-[11px] text-vscode-textMuted hover:text-white transition-colors"
            >
              Accept All Incoming
            </button>
            <button
              onClick={() => handleAcceptAll('both')}
              className="px-2 py-1 rounded hover:bg-vscode-hover text-[11px] text-vscode-textMuted hover:text-white transition-colors"
            >
              Accept All Both
            </button>
          </div>

          <button
            onClick={handleMarkResolved}
            disabled={isSubmitting || isLoading}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-vscode-accent text-white font-medium hover:opacity-90 active:scale-[0.98] transition-all text-xs shadow-sm"
          >
            <FileCheck2 size={13} />
            <span>Mark Resolved & Stage</span>
          </button>

          <button
            onClick={closeConflictResolver}
            title="Close Conflict Resolver"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Main 3-Way Split Panel */}
      <div className="flex-1 relative min-h-0">
        <PanelGroup direction="vertical">
          {/* Top Panel: Side-by-side Current & Incoming */}
          <Panel defaultSize={50} minSize={25}>
            <PanelGroup direction="horizontal">
              {/* Left Column: Current (HEAD) */}
              <Panel defaultSize={50} minSize={20}>
                <div className="h-full w-full flex flex-col bg-vscode-sidebar/30 border-r border-vscode-border/40 overflow-hidden">
                  <div className="h-8 px-3 bg-blue-950/20 border-b border-vscode-border/40 flex items-center justify-between text-xs font-semibold text-blue-300">
                    <span className="truncate">
                      {activeHunk?.currentLabel || 'Current Change (HEAD)'}
                    </span>
                    {activeHunk && (
                      <button
                        onClick={() => handleAcceptCurrent(activeHunk)}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                          hunkSelections[activeHunk.id] === 'current'
                            ? 'bg-blue-600 text-white'
                            : 'bg-blue-900/40 text-blue-300 hover:bg-blue-800/60'
                        }`}
                      >
                        Accept Current
                      </button>
                    )}
                  </div>
                  <div className="flex-1 p-3 overflow-y-auto font-mono text-xs text-blue-200/90 whitespace-pre leading-relaxed select-text bg-blue-950/10">
                    {activeHunk?.currentContent || '// No current change content'}
                  </div>
                </div>
              </Panel>

              <PanelResizeHandle className="w-1 bg-vscode-border/40 hover:bg-vscode-accent transition-colors cursor-col-resize" />

              {/* Right Column: Incoming */}
              <Panel defaultSize={50} minSize={20}>
                <div className="h-full w-full flex flex-col bg-vscode-sidebar/30 overflow-hidden">
                  <div className="h-8 px-3 bg-emerald-950/20 border-b border-vscode-border/40 flex items-center justify-between text-xs font-semibold text-emerald-300">
                    <span className="truncate">
                      {activeHunk?.incomingLabel || 'Incoming Change'}
                    </span>
                    <div className="flex items-center gap-1">
                      {activeHunk && (
                        <>
                          <button
                            onClick={() => handleAcceptIncoming(activeHunk)}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                              hunkSelections[activeHunk.id] === 'incoming'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-900/40 text-emerald-300 hover:bg-emerald-800/60'
                            }`}
                          >
                            Accept Incoming
                          </button>
                          <button
                            onClick={() => handleAcceptBoth(activeHunk)}
                            className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                              hunkSelections[activeHunk.id] === 'both'
                                ? 'bg-purple-600 text-white'
                                : 'bg-purple-900/40 text-purple-300 hover:bg-purple-800/60'
                            }`}
                          >
                            Accept Both
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 p-3 overflow-y-auto font-mono text-xs text-emerald-200/90 whitespace-pre leading-relaxed select-text bg-emerald-950/10">
                    {activeHunk?.incomingContent || '// No incoming change content'}
                  </div>
                </div>
              </Panel>
            </PanelGroup>
          </Panel>

          <PanelResizeHandle className="h-1.5 bg-vscode-border/40 hover:bg-vscode-accent transition-colors cursor-row-resize" />

          {/* Bottom Panel: Live Merged Result */}
          <Panel defaultSize={50} minSize={25}>
            <div className="h-full w-full flex flex-col bg-vscode-editor overflow-hidden">
              <div className="h-8 px-3 bg-vscode-tabInactive border-b border-vscode-border/40 flex items-center justify-between text-xs font-semibold text-vscode-text shrink-0">
                <div className="flex items-center gap-2">
                  <span className="uppercase text-[10px] tracking-wider text-vscode-textMuted font-bold">
                    Result (Editable)
                  </span>
                  {remainingMarkers ? (
                    <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">
                      <AlertTriangle size={11} /> Unresolved conflict markers remaining
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded">
                      <Check size={11} /> All conflict markers resolved
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-vscode-textMuted font-normal">
                  Edit manually or pick choices above
                </div>
              </div>

              <div className="flex-1 relative min-h-0 overflow-hidden">
                <Editor
                  value={resultText}
                  language={language}
                  theme={settings.theme === 'midnight' ? 'midnight' : settings.theme}
                  onChange={handleEditorChange}
                  options={{
                    fontSize: settings.fontSize,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    lineNumbers: 'on',
                    folding: true,
                  }}
                />
              </div>
            </div>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
};
