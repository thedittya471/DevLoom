import { create } from 'zustand';

export interface ProblemItem {
  id: string;
  file: string;
  line: number;
  col: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
  code?: string;
}

export interface OutputLog {
  timestamp: string;
  channel: string;
  message: string;
}

interface DiagnosticsState {
  problems: ProblemItem[];
  outputLogs: OutputLog[];
  activeChannel: string;
  addProblem: (problem: Omit<ProblemItem, 'id'>) => void;
  clearProblems: () => void;
  parseCompilerOutput: (rawOutput: string) => void;
  appendOutput: (channel: string, message: string) => void;
  setActiveChannel: (channel: string) => void;
  fetchServerLogs: () => Promise<void>;
}

export const useDiagnosticsStore = create<DiagnosticsState>((set, get) => ({
  problems: [],
  outputLogs: [
    {
      timestamp: new Date().toLocaleTimeString(),
      channel: 'Server',
      message: '[Server] Listening on http://localhost:3001 and ws://localhost:3001/ws',
    },
    {
      timestamp: new Date().toLocaleTimeString(),
      channel: 'Tasks',
      message: '[Tasks] Ready to run tasks',
    },
  ],
  activeChannel: 'Server',

  addProblem: (item) => {
    const id = `prob-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      problems: [...state.problems, { ...item, id }],
    }));
  },

  clearProblems: () => {
    set({ problems: [] });
  },

  parseCompilerOutput: (rawOutput) => {
    const lines = rawOutput.split('\n');
    const newProblems: ProblemItem[] = [];

    // e.g., src/index.ts(12,5): error TS2322: Type 'number' is not assignable to type 'string'.
    // or src/App.tsx:25:10 - error TS2304: Cannot find name 'foo'.
    const tsPattern1 = /^(.+?)\((\d+),(\d+)\):\s*(error|warning|info)\s*(TS\d+)?:\s*(.+)$/i;
    const tsPattern2 = /^(.+?):(\d+):(\d+)\s*-\s*(error|warning|info)\s*(TS\d+)?:\s*(.+)$/i;

    for (const line of lines) {
      const match1 = line.trim().match(tsPattern1);
      const match2 = line.trim().match(tsPattern2);
      const match = match1 || match2;

      if (match) {
        newProblems.push({
          id: `prob-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: match[1].trim(),
          line: Number(match[2]),
          col: Number(match[3]),
          severity: match[4].toLowerCase() as 'error' | 'warning' | 'info',
          code: match[5] ? match[5].trim() : undefined,
          message: match[6].trim(),
        });
      }
    }

    if (newProblems.length > 0) {
      set((state) => ({ problems: [...state.problems, ...newProblems] }));
    }
  },

  appendOutput: (channel, message) => {
    set((state) => ({
      outputLogs: [
        ...state.outputLogs,
        {
          timestamp: new Date().toLocaleTimeString(),
          channel,
          message,
        },
      ],
    }));
  },

  setActiveChannel: (channel) => {
    set({ activeChannel: channel });
  },

  fetchServerLogs: async () => {
    try {
      const port = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SERVER_PORT || '3001';
      const res = await fetch(`http://localhost:${port}/api/output`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.logs)) {
          const formatted: OutputLog[] = data.logs.map((l: any) => ({
            timestamp: new Date(l.timestamp).toLocaleTimeString(),
            channel: 'Server',
            message: `[${l.level.toUpperCase()}] ${l.message}`,
          }));
          set((state) => ({
            outputLogs: [
              ...state.outputLogs.filter((o) => o.channel !== 'Server'),
              ...formatted,
            ],
          }));
        }
      }
    } catch {
      // Server not reachable yet
    }
  },
}));
