import { create } from 'zustand';
import type {
  AIProvider,
  AIProviderStatus,
  GhostSuggestion,
  AIChatMessage,
} from '@web-code-editor/shared';
import { aiService } from '../services/aiService';

interface AIStoreState {
  providers: AIProviderStatus[];
  activeProvider: AIProvider | 'auto';
  isSuggesting: boolean;
  lastSuggestion: GhostSuggestion | null;
  recentEdits: string[];
  chatMessages: AIChatMessage[];
  isChatStreaming: boolean;
  error: string | null;

  fetchProviders: () => Promise<void>;
  setActiveProvider: (provider: AIProvider | 'auto') => void;
  setIsSuggesting: (val: boolean) => void;
  setLastSuggestion: (suggestion: GhostSuggestion | null) => void;
  recordEdit: (summary: string) => void;
  addChatMessage: (msg: AIChatMessage) => void;
  updateLastAssistantMessage: (chunk: string) => void;
  setIsChatStreaming: (val: boolean) => void;
  setError: (err: string | null) => void;
}

export const useAIStore = create<AIStoreState>((set, get) => ({
  providers: [],
  activeProvider: 'auto',
  isSuggesting: false,
  lastSuggestion: null,
  recentEdits: [],
  chatMessages: [],
  isChatStreaming: false,
  error: null,

  fetchProviders: async () => {
    try {
      const providers = await aiService.getProviders();
      set({ providers, error: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      set({ error: message });
    }
  },

  setActiveProvider: (provider) => {
    set({ activeProvider: provider });
  },

  setIsSuggesting: (isSuggesting) => {
    set({ isSuggesting });
  },

  setLastSuggestion: (lastSuggestion) => {
    set({ lastSuggestion });
  },

  recordEdit: (summary) => {
    const list = [summary, ...get().recentEdits].slice(0, 5);
    set({ recentEdits: list });
  },

  addChatMessage: (msg) => {
    set((state) => ({ chatMessages: [...state.chatMessages, msg] }));
  },

  updateLastAssistantMessage: (chunk) => {
    set((state) => {
      const messages = [...state.chatMessages];
      let lastIndex = -1;
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === 'assistant') {
          lastIndex = i;
          break;
        }
      }
      if (lastIndex !== -1) {
        messages[lastIndex] = {
          ...messages[lastIndex],
          content: messages[lastIndex].content + chunk,
        };
      }
      return { chatMessages: messages };
    });
  },

  setIsChatStreaming: (isChatStreaming) => {
    set({ isChatStreaming });
  },

  setError: (error) => {
    set({ error });
  },
}));
