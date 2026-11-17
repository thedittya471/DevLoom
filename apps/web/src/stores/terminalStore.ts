import { create } from 'zustand';
import type { TerminalSession } from '@web-code-editor/shared';

interface TerminalState {
  terminals: TerminalSession[];
  activeTerminalId: string | null;
  createTerminal: (name?: string, cwd?: string) => TerminalSession;
  closeTerminal: (id: string) => void;
  setActiveTerminal: (id: string) => void;
  renameTerminal: (id: string, name: string) => void;
  clearTerminals: () => void;
}

export const useTerminalStore = create<TerminalState>((set, get) => ({
  terminals: [],
  activeTerminalId: null,

  createTerminal: (name, cwd) => {
    const existing = get().terminals;
    const count = existing.length + 1;
    const id = `term-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newSession: TerminalSession = {
      id,
      name: name || `bash ${count}`,
      cwd: cwd || '/',
      shell: 'bash',
      createdAt: Date.now(),
      cols: 80,
      rows: 24,
    };

    set({
      terminals: [...existing, newSession],
      activeTerminalId: id,
    });

    return newSession;
  },

  closeTerminal: (id) => {
    const { terminals, activeTerminalId } = get();
    const remaining = terminals.filter((t) => t.id !== id);

    let nextActiveId = activeTerminalId;
    if (activeTerminalId === id) {
      const closedIndex = terminals.findIndex((t) => t.id === id);
      if (remaining.length > 0) {
        const nextIndex = Math.min(closedIndex, remaining.length - 1);
        nextActiveId = remaining[nextIndex].id;
      } else {
        nextActiveId = null;
      }
    }

    set({
      terminals: remaining,
      activeTerminalId: nextActiveId,
    });
  },

  setActiveTerminal: (id) => {
    set({ activeTerminalId: id });
  },

  renameTerminal: (id, name) => {
    set((state) => ({
      terminals: state.terminals.map((t) =>
        t.id === id ? { ...t, name } : t
      ),
    }));
  },

  clearTerminals: () => {
    set({ terminals: [], activeTerminalId: null });
  },
}));
