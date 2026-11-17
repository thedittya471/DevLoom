import { create } from 'zustand';

export type SidebarView = 'explorer' | 'search' | 'git' | 'ai';
export type PanelTab = 'terminal' | 'output' | 'problems';

interface UIState {
  sidebarView: SidebarView;
  sidebarOpen: boolean;
  panelOpen: boolean;
  panelTab: PanelTab;
  commandPaletteOpen: boolean;
  commandPaletteInitialFilter: string;
  setSidebarView: (view: SidebarView) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  togglePanel: () => void;
  setPanelOpen: (open: boolean) => void;
  setPanelTab: (tab: PanelTab) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  openCommandPalette: (initialFilter?: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarView: 'explorer',
  sidebarOpen: true,
  panelOpen: false,
  panelTab: 'terminal',
  commandPaletteOpen: false,
  commandPaletteInitialFilter: '>',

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
}));
