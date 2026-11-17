import type {
  AICompletionRequest,
  AIProvider,
  AIProviderStatus,
  AIChatRequest,
} from '@web-code-editor/shared';

function getServerBaseUrl(): string {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const protocol = isHttps ? 'https:' : 'http:';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const port = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SERVER_PORT || '3001';
  return `${protocol}//${hostname}:${port}`;
}

export interface CompletionResult {
  suggestion: string;
  provider: AIProvider;
  model: string;
}

export class ClientAIService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = getServerBaseUrl();
  }

  private getUrl(endpoint: string): string {
    return `${this.baseUrl}/api/ai${endpoint}`;
  }

  async getProviders(): Promise<AIProviderStatus[]> {
    const res = await fetch(this.getUrl('/providers'));
    if (!res.ok) {
      throw new Error(`Failed to fetch AI providers (${res.status})`);
    }
    const data = (await res.json()) as { providers: AIProviderStatus[] };
    return data.providers || [];
  }

  async getCompletion(
    params: AICompletionRequest & { provider?: AIProvider },
    signal?: AbortSignal
  ): Promise<CompletionResult> {
    const res = await fetch(this.getUrl('/complete'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Completion failed' }));
      throw new Error(err.error || `Completion request failed (${res.status})`);
    }

    return res.json();
  }

  async streamChat(
    params: AIChatRequest,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<{ fullText: string; provider?: AIProvider; model?: string }> {
    const res = await fetch(this.getUrl('/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    });

    if (!res.ok || !res.body) {
      const err = await res.json().catch(() => ({ error: 'Chat failed' }));
      throw new Error(err.error || `Chat request failed (${res.status})`);
    }

    let fullText = '';
    let finalProvider: AIProvider | undefined;
    let finalModel: string | undefined;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        try {
          const parsed = JSON.parse(jsonStr) as {
            text?: string;
            done?: boolean;
            provider?: AIProvider;
            model?: string;
            error?: string;
          };
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.text) {
            fullText += parsed.text;
            onChunk(parsed.text);
          }
          if (parsed.provider) finalProvider = parsed.provider;
          if (parsed.model) finalModel = parsed.model;
        } catch (e) {
          if (e instanceof Error && e.message !== 'Unexpected end of JSON input') {
            throw e;
          }
        }
      }
    }

    return { fullText, provider: finalProvider, model: finalModel };
  }
}

export const aiService = new ClientAIService();
