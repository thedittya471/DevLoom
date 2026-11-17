import React, { useRef } from 'react';
import { useEditorStore } from '../../stores/editorStore';
import { EditorTab } from './EditorTab';

export const EditorTabs: React.FC = () => {
  const { openTabs, activeTabId } = useEditorStore();
  const tabsRef = useRef<HTMLDivElement>(null);

  const handleWheel = (e: React.WheelEvent) => {
    if (tabsRef.current && e.deltaY !== 0) {
      tabsRef.current.scrollLeft += e.deltaY;
    }
  };

  if (openTabs.length === 0) return null;

  return (
    <div
      ref={tabsRef}
      onWheel={handleWheel}
      className="h-9 bg-vscode-tabInactive flex items-center overflow-x-auto no-scrollbar border-b border-vscode-border/50 shrink-0 select-none"
    >
      {openTabs.map((tab) => (
        <EditorTab key={tab.id} tab={tab} isActive={tab.id === activeTabId} />
      ))}
    </div>
  );
};
