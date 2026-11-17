import React, { useRef, useCallback, useEffect } from 'react';
import { DiffEditor, type Monaco } from '@monaco-editor/react';
import type * as monaco from 'monaco-editor';
import { X, GitCommit, Plus, Minus, Save, FileDiff } from 'lucide-react';
import { useGitStore } from '../../stores/gitStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useFileSystemStore } from '../../stores/fileSystemStore';
import { getLanguageFromExt } from '@web-code-editor/shared';

const getStatusBadge = (status?: string) => {
  switch (status) {
    case 'modified':
      return <span className="text-amber-400 font-bold bg-amber-400/10 px-1.5 py-0.5 rounded text-[10px]">M</span>;
    case 'added':
      return <span className="text-emerald-400 font-bold bg-emerald-400/10 px-1.5 py-0.5 rounded text-[10px]">A</span>;
    case 'deleted':
      return <span className="text-rose-400 font-bold bg-rose-400/10 px-1.5 py-0.5 rounded text-[10px]">D</span>;
    case 'untracked':
      return <span className="text-emerald-300 font-bold bg-emerald-400/10 px-1.5 py-0.5 rounded text-[10px]">U</span>;
    case 'conflict':
      return <span className="text-red-500 font-bold bg-red-500/10 px-1.5 py-0.5 rounded text-[10px]">!</span>;
    default:
      return null;
  }
};

export const DiffViewer: React.FC = () => {
  const {
    selectedDiffFile,
    diffOriginal,
    diffModified,
    closeDiff,
    stageFile,
    unstageFile,
    openDiff,
  } = useGitStore();
  const settings = useSettingsStore();
  const { writeFile } = useFileSystemStore();

  const diffEditorRef = useRef<monaco.editor.IStandaloneDiffEditor | null>(null);

  const filePath = selectedDiffFile?.path || '';
  const language = filePath ? getLanguageFromExt(filePath) : 'plaintext';
  const isStaged = !!selectedDiffFile?.staged;

  const handleSave = useCallback(async () => {
    if (!diffEditorRef.current || !selectedDiffFile) return;
    const modifiedEditor = diffEditorRef.current.getModifiedEditor();
    const val = modifiedEditor.getValue();
    const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
    await writeFile(normalizedPath, val);
    await openDiff(selectedDiffFile);
  }, [filePath, selectedDiffFile, writeFile, openDiff]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (e.key === 'Escape') {
        e.preventDefault();
        closeDiff();
      } else if (modifier && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeDiff, handleSave]);

  const handleMount = (diffEditor: monaco.editor.IStandaloneDiffEditor, monacoInstance: Monaco) => {
    diffEditorRef.current = diffEditor;

    const modifiedEditor = diffEditor.getModifiedEditor();
    modifiedEditor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.KeyS, () => {
      handleSave();
    });
  };

  const handleToggleStage = async () => {
    if (!selectedDiffFile) return;
    if (isStaged) {
      await unstageFile(selectedDiffFile.path);
    } else {
      await stageFile(selectedDiffFile.path);
    }
    await openDiff({ ...selectedDiffFile, staged: !isStaged });
  };

  if (!selectedDiffFile) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-vscode-textMuted bg-vscode-editor p-4">
        <FileDiff size={36} className="opacity-40 mb-2" />
        <p className="text-xs">No file selected for diff comparison.</p>
      </div>
    );
  }

  const fileName = filePath.split('/').pop() || filePath;
  const originalLabel = isStaged ? 'HEAD' : 'Index / HEAD';
  const modifiedLabel = isStaged ? 'Staged Index' : 'Working Tree';

  return (
    <div className="h-full w-full flex flex-col bg-vscode-editor text-vscode-text overflow-hidden select-none">
      {/* Header Bar */}
      <div className="h-9 px-3 bg-vscode-tabInactive border-b border-vscode-border/50 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileDiff size={15} className="text-vscode-accent shrink-0" />
          <span className="font-semibold text-white truncate">{fileName}</span>
          <span className="text-[11px] text-vscode-textMuted truncate hidden sm:inline">
            ({originalLabel} ↔ {modifiedLabel})
          </span>
          {getStatusBadge(selectedDiffFile.status)}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleSave}
            title="Save changes to file (Ctrl+S / ⌘S)"
            className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-vscode-hover text-vscode-text hover:text-white transition-colors"
          >
            <Save size={13} />
            <span className="hidden md:inline">Save</span>
          </button>

          <button
            onClick={handleToggleStage}
            title={isStaged ? 'Unstage file' : 'Stage file'}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-vscode-hover text-vscode-text hover:text-white transition-colors"
          >
            {isStaged ? <Minus size={13} /> : <Plus size={13} />}
            <span className="hidden md:inline">{isStaged ? 'Unstage' : 'Stage'}</span>
          </button>

          <button
            onClick={closeDiff}
            title="Close Diff (Escape)"
            className="p-1 rounded hover:bg-vscode-hover text-vscode-textMuted hover:text-white transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Monaco Diff Editor */}
      <div className="flex-1 relative min-h-0 overflow-hidden">
        <DiffEditor
          original={diffOriginal}
          modified={diffModified}
          language={language}
          theme={settings.theme === 'midnight' ? 'midnight' : settings.theme}
          onMount={handleMount}
          options={{
            readOnly: false,
            originalEditable: false,
            renderSideBySide: true,
            automaticLayout: true,
            fontSize: settings.fontSize,
            minimap: { enabled: settings.minimap },
            scrollBeyondLastLine: false,
            glyphMargin: false,
            folding: true,
            smoothScrolling: true,
            renderIndicators: true,
          }}
          loading={
            <div className="h-full w-full flex items-center justify-center text-xs text-vscode-textMuted">
              Loading diff...
            </div>
          }
        />
      </div>
    </div>
  );
};
