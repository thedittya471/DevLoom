import { create } from 'zustand';
import type { EditorSettings } from '@web-code-editor/shared';
import { useSettingsStore } from './settingsStore';

export type SidebarView = 'explorer' | 'search' | 'git' | 'ai';
export type PanelTab = 'terminal' | 'output' | 'problems' | 'debug';
export type Theme = EditorSettings['theme'];

interface UIState {
  sidebarView: SidebarView;
  sidebarOpen: boolean;
  panelOpen: boolean;
  panelTab: PanelTab;
  commandPaletteOpen: boolean;
  commandPaletteInitialFilter: string;
  settingsOpen: boolean;
  theme: Theme;
  setSidebarView: (view: SidebarView) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  togglePanel: () => void;
  setPanelOpen: (open: boolean) => void;
  setPanelTab: (tab: PanelTab) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  openCommandPalette: (initialFilter?: string) => void;
  setSettingsOpen: (open: boolean) => void;
  toggleSettings: () => void;
  setTheme: (theme: Theme) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarView: 'explorer',
  sidebarOpen: true,
  panelOpen: false,
  panelTab: 'terminal',
  commandPaletteOpen: false,
  commandPaletteInitialFilter: '>',
  settingsOpen: false,
  theme: useSettingsStore.getState().theme || 'vs-dark',

  setSidebarView: (view: SidebarView) => {
    set((state) => {
      if (state.sidebarView === view && state.sidebarOpen) {
        return { sidebarOpen: false };
      }
      return { sidebarView: view, sidebarOpen: true };
    });
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }));
  },

  setSidebarOpen: (open: boolean) => {
    set({ sidebarOpen: open });
  },

  togglePanel: () => {
    set((state) => ({ panelOpen: !state.panelOpen }));
  },

  setPanelOpen: (open: boolean) => {
    set({ panelOpen: open });
  },

  setPanelTab: (tab: PanelTab) => {
    set({ panelTab: tab, panelOpen: true });
  },

  setCommandPaletteOpen: (open: boolean) => {
    set({ commandPaletteOpen: open });
  },

  openCommandPalette: (initialFilter: string = '>') => {
    set({ commandPaletteOpen: true, commandPaletteInitialFilter: initialFilter });
  },

  setSettingsOpen: (open: boolean) => {
    set({ settingsOpen: open });
  },

  toggleSettings: () => {
    set((state) => ({ settingsOpen: !state.settingsOpen }));
  },

  setTheme: (theme: Theme) => {
    set({ theme });
    useSettingsStore.getState().updateSettings({ theme });
  },
}));

useSettingsStore.subscribe((state) => {
  if (state.theme !== useUIStore.getState().theme) {
    useUIStore.setState({ theme: state.theme });
  }
});
