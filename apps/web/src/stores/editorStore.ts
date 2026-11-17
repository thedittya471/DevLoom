import { create } from 'zustand';
import type { EditorTab, OpenFilePayload } from '../types/editor';
import { getLanguageFromExt } from '@web-code-editor/shared';

interface EditorState {
  openTabs: EditorTab[];
  activeTabId: string | null;
  openFile: (file: OpenFilePayload) => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateFileContent: (tabId: string, content: string) => void;
  markTabSaved: (tabId: string) => void;
  closeAllTabs: () => void;
  closeOtherTabs: (tabId: string) => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  openTabs: [],
  activeTabId: null,

  openFile: (file: OpenFilePayload) => {
    const { openTabs } = get();
    const existingTab = openTabs.find((tab) => tab.path === file.path);

    if (existingTab) {
      set({ activeTabId: existingTab.id });
      return;
    }

    const newTab: EditorTab = {
      id: file.id || file.path,
      fileId: file.id || file.path,
      path: file.path,
      name: file.name,
      language: file.language || getLanguageFromExt(file.name),
      content: file.content,
      isModified: false,
    };

    set({
      openTabs: [...openTabs, newTab],
      activeTabId: newTab.id,
    });
  },

  closeTab: (tabId: string) => {
    const { openTabs, activeTabId } = get();
    const tabIndex = openTabs.findIndex((t) => t.id === tabId);
    if (tabIndex === -1) return;

    const newTabs = openTabs.filter((t) => t.id !== tabId);
    let newActiveId = activeTabId;

    if (activeTabId === tabId) {
      if (newTabs.length === 0) {
        newActiveId = null;
      } else if (tabIndex >= newTabs.length) {
        newActiveId = newTabs[newTabs.length - 1].id;
      } else {
        newActiveId = newTabs[tabIndex].id;
      }
    }

    set({
      openTabs: newTabs,
      activeTabId: newActiveId,
    });
  },

  setActiveTab: (tabId: string) => {
    set({ activeTabId: tabId });
  },

  updateFileContent: (tabId: string, content: string) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.id === tabId ? { ...tab, content, isModified: true } : tab
      ),
    }));
  },

  markTabSaved: (tabId: string) => {
    set((state) => ({
      openTabs: state.openTabs.map((tab) =>
        tab.id === tabId ? { ...tab, isModified: false } : tab
      ),
    }));
  },

  closeAllTabs: () => {
    set({ openTabs: [], activeTabId: null });
  },

  closeOtherTabs: (tabId: string) => {
    set((state) => ({
      openTabs: state.openTabs.filter((t) => t.id === tabId),
      activeTabId: tabId,
    }));
  },
}));
