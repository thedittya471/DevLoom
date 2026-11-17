import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor, { type OnMount, type Monaco } from '@monaco-editor/react';
import type * as monaco from 'monaco-editor';
import { useEditorStore } from '../../stores/editorStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useGitStore } from '../../stores/gitStore';
import { useAIStore } from '../../stores/aiStore';
import { aiService } from '../../services/aiService';
import { GhostSuggestionBadge } from './GhostSuggestion';
import { debounce, getLanguageFromExt } from '@web-code-editor/shared';
import { Code2, FilePlus, Command } from 'lucide-react';

const registerMidnightTheme = (monaco: Monaco) => {
  monaco.editor.defineTheme('midnight', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '5c6b82', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'c084fc', fontStyle: 'bold' },
      { token: 'identifier', foreground: 'd8e2f0' },
      { token: 'string', foreground: '38bdf8' },
      { token: 'number', foreground: 'f472b6' },
      { token: 'type', foreground: 'a78bfa' },
      { token: 'function', foreground: '60a5fa' },
      { token: 'variable', foreground: 'e2e8f0' },
      { token: 'delimiter', foreground: '94a3b8' },
      { token: 'tag', foreground: 'f43f5e' },
      { token: 'attribute.name', foreground: 'c084fc' },
      { token: 'attribute.value', foreground: '38bdf8' },
    ],
    colors: {
      'editor.background': '#0f141c',
      'editor.foreground': '#d8e2f0',
      'editorLineNumber.foreground': '#3b4a63',
      'editorLineNumber.activeForeground': '#a78bfa',
      'editorCursor.foreground': '#a78bfa',
      'editor.selectionBackground': '#4338ca55',
      'editor.inactiveSelectionBackground': '#4338ca25',
      'editor.lineHighlightBackground': '#182030',
      'editorGutter.background': '#0f141c',
      'editorIndentGuide.background': '#1f293d',
      'editorIndentGuide.activeBackground': '#374151',
    },
  });
};

let inlineProviderRegistered = false;

function registerAIInlineCompletions(monaco: Monaco) {
  if (inlineProviderRegistered) return;
  inlineProviderRegistered = true;

  monaco.languages.registerInlineCompletionsProvider('*', {
    provideInlineCompletions: async (
      model: monaco.editor.ITextModel,
      position: monaco.Position,
      _context: monaco.languages.InlineCompletionContext,
      token: monaco.CancellationToken
    ) => {
      const enabled = useSettingsStore.getState().inlineSuggestions ?? true;
      if (!enabled) {
        return { items: [] };
      }

      // 300ms debounce idle wait
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (token.isCancellationRequested) {
        return { items: [] };
      }

      const activeTabId = useEditorStore.getState().activeTabId;
      const activeTab = useEditorStore.getState().openTabs.find((t) => t.id === activeTabId);
      const content = model.getValue();

      if (!content.trim()) {
        return { items: [] };
      }

      try {
        useAIStore.getState().setIsSuggesting(true);

        const aiState = useAIStore.getState();
        const preferredProvider =
          aiState.activeProvider === 'auto' ? undefined : aiState.activeProvider;

        const res = await aiService.getCompletion({
          fileContent: content,
          filePath: activeTab?.path || model.uri.path,
          language: model.getLanguageId(),
          cursorPosition: {
            lineNumber: position.lineNumber,
            column: position.column,
          },
          openFilePaths: useEditorStore.getState().openTabs.map((t) => t.path),
          recentEdits: aiState.recentEdits,
          provider: preferredProvider,
        });

        useAIStore.getState().setIsSuggesting(false);

        if (!res.suggestion || token.isCancellationRequested) {
          return { items: [] };
        }

        useAIStore.getState().setLastSuggestion({
          id: `sug-${Date.now()}`,
          requestId: `req-${Date.now()}`,
          text: res.suggestion,
          range: {
            startLineNumber: position.lineNumber,
            startColumn: position.column,
            endLineNumber: position.lineNumber,
            endColumn: position.column,
          },
          provider: res.provider,
          model: res.model,
          timestamp: Date.now(),
        });

        return {
          items: [
            {
              insertText: res.suggestion,
              range: new monaco.Range(
                position.lineNumber,
                position.column,
                position.lineNumber,
                position.column
              ),
            },
          ],
        };
      } catch {
        useAIStore.getState().setIsSuggesting(false);
        return { items: [] };
      }
    },
    freeInlineCompletions: () => {},
  });
}

export const MonacoEditor: React.FC = () => {
  const { openTabs, activeTabId, updateFileContent, markTabSaved, closeTab, openFile } =
    useEditorStore();
  const { readFile, writeFile, createFile } = useFileSystemStore();
  const settings = useSettingsStore();
  const { showBlame, activeFileBlame, fetchBlame } = useGitStore();
  const decorationsCollectionRef = useRef<monaco.editor.IEditorDecorationsCollection | null>(null);

  const activeTab = useMemo(
    () => openTabs.find((t) => t.id === activeTabId),
    [openTabs, activeTabId]
  );

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const viewStates = useRef<Map<string, monaco.editor.ICodeEditorViewState>>(new Map());
  const prevTabId = useRef<string | null>(null);

  const [content, setContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const debouncedSave = useMemo(
    () =>
      debounce((path: string, val: string) => {
        writeFile(path, val);
      }, 800),
    [writeFile]
  );

  const handleSave = useCallback(async () => {
    const curTab = activeTabRef.current;
    if (!curTab) return;
    const val = editorRef.current?.getValue() ?? curTab.content ?? '';
    debouncedSave.cancel();
    await writeFile(curTab.path, val);
    markTabSaved(curTab.id);
  }, [debouncedSave, writeFile, markTabSaved]);

  useEffect(() => {
    if (!activeTab) {
      setContent('');
      return;
    }

    if (activeTab.content !== undefined) {
      setContent(activeTab.content);
      return;
    }

    let isCancelled = false;
    setIsLoading(true);

    readFile(activeTab.path)
      .then((loaded) => {
        if (!isCancelled) {
          setContent(loaded);
          updateFileContent(activeTab.id, loaded);
          markTabSaved(activeTab.id);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [activeTab?.id, activeTab?.path, readFile, updateFileContent, markTabSaved]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (prevTabId.current && prevTabId.current !== activeTabId) {
      const state = editor.saveViewState();
      if (state) {
        viewStates.current.set(prevTabId.current, state);
      }
    }

    if (activeTabId) {
      const saved = viewStates.current.get(activeTabId);
      if (saved) {
        editor.restoreViewState(saved);
      }
      editor.focus();
    }

    prevTabId.current = activeTabId;
  }, [activeTabId]);

  useEffect(() => {
    if (!activeTab?.path) return;
    if (showBlame) {
      fetchBlame(activeTab.path);
    }
  }, [activeTab?.path, showBlame, fetchBlame]);

  useEffect(() => {
    const editor = editorRef.current;
    const monacoInstance = monacoRef.current;
    if (!editor || !monacoInstance) return;

    if (!showBlame || activeFileBlame.length === 0) {
      decorationsCollectionRef.current?.clear();
      return;
    }

    const timeAgo = (timestamp: number) => {
      const sec = Math.floor((Date.now() - timestamp) / 1000);
      if (sec < 60) return 'just now';
      if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
      if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
      if (sec < 86400 * 30) return `${Math.floor(sec / 86400)}d ago`;
      return `${Math.floor(sec / (86400 * 30))}mo ago`;
    };

    const decorations: monaco.editor.IModelDeltaDecoration[] = activeFileBlame.map((blame) => ({
      range: new monacoInstance.Range(blame.lineNumber, 1, blame.lineNumber, 1),
      options: {
        isWholeLine: false,
        after: {
          content: `   ${blame.author}, ${timeAgo(blame.authorTime)} • ${blame.summary.slice(0, 35)} (${blame.shortHash})`,
          inlineClassName: 'monaco-git-blame-annotation',
        },
      },
    }));

    if (decorationsCollectionRef.current) {
      decorationsCollectionRef.current.set(decorations);
    } else {
      decorationsCollectionRef.current = editor.createDecorationsCollection(decorations);
    }
  }, [showBlame, activeFileBlame]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    registerMidnightTheme(monaco);
    registerAIInlineCompletions(monaco);

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      handleSave();
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyW, () => {
      if (activeTabRef.current) {
        closeTab(activeTabRef.current.id);
      }
    });

    // Esc dismisses ghost suggestion
    editor.addCommand(monaco.KeyCode.Escape, () => {
      useAIStore.getState().setLastSuggestion(null);
    });

    // Tab accepts ghost suggestion if active at cursor
    editor.addCommand(monaco.KeyCode.Tab, () => {
      const sug = useAIStore.getState().lastSuggestion;
      const pos = editor.getPosition();
      if (
        sug &&
        pos &&
        pos.lineNumber === sug.range.startLineNumber &&
        pos.column === sug.range.startColumn
      ) {
        editor.executeEdits('ai-inline-completion', [
          {
            range: new monaco.Range(
              pos.lineNumber,
              pos.column,
              pos.lineNumber,
              pos.column
            ),
            text: sug.text,
            forceMoveMarkers: true,
          },
        ]);
        useAIStore.getState().setLastSuggestion(null);
        return;
      }
      editor.trigger('keyboard', 'type', { text: '  ' });
    });

    editor.onDidChangeCursorPosition((e) => {
      const sug = useAIStore.getState().lastSuggestion;
      if (
        sug &&
        (e.position.lineNumber !== sug.range.startLineNumber ||
          e.position.column < sug.range.startColumn)
      ) {
        useAIStore.getState().setLastSuggestion(null);
      }
    });

    if (activeTabId && viewStates.current.has(activeTabId)) {
      const saved = viewStates.current.get(activeTabId);
      if (saved) editor.restoreViewState(saved);
    }
  };

  const handleAcceptSuggestion = useCallback(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    const sug = useAIStore.getState().lastSuggestion;
    if (!editor || !monaco || !sug) return;
    editor.executeEdits('ai-inline-completion', [
      {
        range: new monaco.Range(
          sug.range.startLineNumber,
          sug.range.startColumn,
          sug.range.endLineNumber,
          sug.range.endColumn
        ),
        text: sug.text,
        forceMoveMarkers: true,
      },
    ]);
    useAIStore.getState().setLastSuggestion(null);
  }, []);

  const handleChange = (val: string | undefined) => {
    const curTab = activeTabRef.current;
    if (!curTab) return;
    const value = val ?? '';
    setContent(value);
    updateFileContent(curTab.id, value);
    useAIStore.getState().recordEdit(`Edited ${curTab.name}`);
    debouncedSave(curTab.path, value);
  };

  const monacoTheme = useMemo(() => {
    if (settings.theme === 'vs-light') return 'vs';
    if (settings.theme === 'midnight') return 'midnight';
    return 'vs-dark';
  }, [settings.theme]);

  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(monacoTheme);
    }
  }, [monacoTheme]);

  const editorOptions: monaco.editor.IStandaloneEditorConstructionOptions = useMemo(
    () => ({
      fontSize: settings.fontSize,
      fontFamily: settings.fontFamily,
      tabSize: settings.tabSize,
      insertSpaces: settings.insertSpaces,
      wordWrap: settings.wordWrap,
      minimap: { enabled: settings.minimap },
      lineNumbers: settings.lineNumbers,
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      automaticLayout: true,
      renderLineHighlight: 'all',
      cursorBlinking: 'smooth',
      folding: true,
      bracketPairColorization: { enabled: true },
      inlineSuggest: {
        enabled: settings.inlineSuggestions ?? true,
        mode: 'subwordSmart',
      },
    }),
    [settings]
  );

  const handleCreateNewFile = async () => {
    const node = await createFile('/', 'untitled.txt');
    if (node) {
      openFile({
        id: node.path,
        path: node.path,
        name: node.name,
        language: 'plaintext',
        content: '',
      });
    }
  };

  if (!activeTab) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-vscode-editor text-vscode-text select-none p-6">
        <div className="max-w-md w-full flex flex-col items-center text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-vscode-tabHover flex items-center justify-center text-vscode-accent shadow-inner">
            <Code2 size={36} />
          </div>

          <div>
            <h2 className="text-xl font-medium tracking-tight text-vscode-activeText mb-1">
              WebCodeEditor
            </h2>
            <p className="text-xs text-vscode-textMuted">
              Modern AI-powered code editor running in your browser
            </p>
          </div>

          <div className="w-full bg-vscode-sidebar/50 border border-vscode-border/40 rounded-lg p-4 space-y-3 text-left">
            <div className="text-[11px] font-semibold text-vscode-textMuted uppercase tracking-wider">
              Quick Actions
            </div>

            <button
              onClick={handleCreateNewFile}
              className="w-full flex items-center justify-between px-3 py-2 rounded bg-vscode-tabHover/60 hover:bg-vscode-tabHover text-xs text-vscode-text hover:text-vscode-activeText transition-colors"
            >
              <div className="flex items-center gap-2">
                <FilePlus size={14} className="text-vscode-accent" />
                <span>New Untitled File</span>
              </div>
              <span className="text-[10px] text-vscode-textMuted font-mono">Click</span>
            </button>

            <div className="flex items-center justify-between px-3 py-1.5 text-xs text-vscode-textMuted">
              <div className="flex items-center gap-2">
                <Command size={14} />
                <span>Command Palette</span>
              </div>
              <span className="text-[10px] font-mono">⌘P / Ctrl+P</span>
            </div>

            <div className="flex items-center justify-between px-3 py-1.5 text-xs text-vscode-textMuted">
              <div className="flex items-center gap-2">
                <span>Save Current File</span>
              </div>
              <span className="text-[10px] font-mono">⌘S / Ctrl+S</span>
            </div>

            <div className="flex items-center justify-between px-3 py-1.5 text-xs text-vscode-textMuted">
              <div className="flex items-center gap-2">
                <span>Close Active Tab</span>
              </div>
              <span className="text-[10px] font-mono">⌘W / Ctrl+W</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const language = activeTab.language || getLanguageFromExt(activeTab.name);

  return (
    <div className="h-full w-full relative flex-1 flex flex-col min-h-0 overflow-hidden">
      <GhostSuggestionBadge
        onAccept={handleAcceptSuggestion}
        onDismiss={() => useAIStore.getState().setLastSuggestion(null)}
      />
      {isLoading ? (
        <div className="h-full w-full flex items-center justify-center bg-vscode-editor text-vscode-textMuted text-xs">
          Loading file...
        </div>
      ) : (
        <Editor
          path={activeTab.path}
          theme={monacoTheme}
          language={language}
          value={content}
          onChange={handleChange}
          beforeMount={registerMidnightTheme}
          onMount={handleMount}
          options={editorOptions}
          loading={
            <div className="h-full w-full flex items-center justify-center bg-vscode-editor text-vscode-textMuted text-xs">
              Initializing Monaco Editor...
            </div>
          }
        />
      )}
    </div>
  );
};
