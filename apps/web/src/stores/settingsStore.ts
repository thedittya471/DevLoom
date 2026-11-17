import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EditorSettings } from '../types/editor';

interface SettingsState extends EditorSettings {
  updateSettings: (settings: Partial<EditorSettings>) => void;
  resetSettings: () => void;
}

const defaultSettings: EditorSettings = {
  fontSize: 14,
  fontFamily: "'Fira Code', 'Cascadia Code', Consolas, 'Courier New', monospace",
  tabSize: 2,
  insertSpaces: true,
  wordWrap: 'on',
  minimap: true,
  lineNumbers: 'on',
  formatOnSave: true,
  theme: 'vs-dark',
  inlineSuggestions: true,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      updateSettings: (newSettings: Partial<EditorSettings>) => {
        set((state) => ({ ...state, ...newSettings }));
      },

      resetSettings: () => {
        set(defaultSettings);
      },
    }),
    {
      name: 'webcodeeditor-settings',
    }
  )
);
