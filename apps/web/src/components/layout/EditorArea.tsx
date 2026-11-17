import React, { useCallback, useEffect } from 'react';
import { useEditorStore } from '../../stores/editorStore';
import { useGitStore } from '../../stores/gitStore';
import { EditorTabs } from '../editor/EditorTabs';
import { Breadcrumbs } from '../editor/Breadcrumbs';
import { MonacoEditor } from '../editor/MonacoEditor';
import { DiffViewer } from '../git/DiffViewer';
import { MergeConflictResolver } from '../git/MergeConflictResolver';

export function EditorArea() {
  const { openTabs, activeTabId, setActiveTab, closeTab } = useEditorStore();
  const { isDiffOpen, isConflictResolverOpen } = useGitStore();

  const cycleTabs = useCallback(
    (direction: 'next' | 'prev') => {
      if (openTabs.length <= 1 || !activeTabId) return;
      const currentIndex = openTabs.findIndex((t) => t.id === activeTabId);
      if (currentIndex === -1) return;
      const nextIndex =
        direction === 'next'
          ? (currentIndex + 1) % openTabs.length
          : (currentIndex - 1 + openTabs.length) % openTabs.length;
      setActiveTab(openTabs[nextIndex].id);
    },
    [openTabs, activeTabId, setActiveTab]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (modifier && e.key.toLowerCase() === 'w') {
        if (activeTabId) {
          e.preventDefault();
          closeTab(activeTabId);
        }
      } else if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault();
        cycleTabs(e.shiftKey ? 'prev' : 'next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, closeTab, cycleTabs]);

  return (
    <div className="h-full w-full bg-vscode-editor flex flex-col select-none overflow-hidden">
      {isConflictResolverOpen ? (
        <MergeConflictResolver />
      ) : isDiffOpen ? (
        <DiffViewer />
      ) : (
        <>
          <EditorTabs />
          <Breadcrumbs />
          <div className="flex-1 relative flex flex-col min-h-0 overflow-hidden">
            <MonacoEditor />
          </div>
        </>
      )}
    </div>
  );
}
