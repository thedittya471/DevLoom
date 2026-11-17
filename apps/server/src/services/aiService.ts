import { config } from '../config.js';
import type { AIProvider, AIProviderStatus, AIChatRole, EditorPosition } from '@web-code-editor/shared';

export interface AICompletionOptions {
  fileContent: string;
  filePath?: string;
  language?: string;
  cursorPosition: EditorPosition;
  recentEdits?: string[];
  openFilePaths?: string[];
  maxTokens?: number;
  temperature?: number;
}

export interface AIChatMessagePayload {
  role: AIChatRole;
  content: string;
}

export interface AIChatStreamOptions {
  messages: AIChatMessagePayload[];
  context?: {
    currentFile?: {
      path: string;
      content: string;
      language?: string;
      selectedText?: string;
    };
    openFiles?: Array<{ path: string; content?: string }>;
  };
  temperature?: number;
  maxTokens?: number;
}

export interface AIProviderInstance {
  id: AIProvider;
  name: string;
  model: string;
  isAvailable(): Promise<boolean>;
  complete(options: AICompletionOptions, signal?: AbortSignal): Promise<string>;
  streamChat(
    options: AIChatStreamOptions,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<string>;
}

export function splitPrefixSuffix(
  content: string,
  cursor: EditorPosition
): { prefix: string; suffix: string } {
  const lines = content.split('\n');
  const targetLineIdx = Math.max(0, cursor.lineNumber - 1);
  const targetColIdx = Math.max(0, cursor.column - 1);

  if (targetLineIdx >= lines.length) {
    return { prefix: content, suffix: '' };
  }

  const prefixLines = lines.slice(0, targetLineIdx);
  const currentLine = lines[targetLineIdx] ?? '';
  const currentLinePrefix = currentLine.slice(0, targetColIdx);
  const currentLineSuffix = currentLine.slice(targetColIdx);
  const suffixLines = lines.slice(targetLineIdx + 1);

  const prefix = [...prefixLines, currentLinePrefix].join('\n');
  const suffix = [currentLineSuffix, ...suffixLines].join('\n');

  return { prefix, suffix };
}

export function buildSystemChatPrompt(context?: AIChatStreamOptions['context']): string {
  let prompt = 'You are an intelligent, helpful AI coding assistant built into WebCodeEditor.';
  if (context?.currentFile) {
    prompt += `\n\nCurrent file: ${context.currentFile.path} (${context.currentFile.language || 'text'})\n`;
    if (context.currentFile.selectedText) {
      prompt += `Selected code:\n\`\`\`\n${context.currentFile.selectedText}\n\`\`\`\n`;
    }
    if (context.currentFile.content) {
      prompt += `File contents:\n\`\`\`\n${context.currentFile.content.slice(0, 4000)}\n\`\`\`\n`;
    }
  }
  if (context?.openFiles && context.openFiles.length > 0) {
    prompt += `\nOpen files in workspace: ${context.openFiles.map((f) => f.path).join(', ')}`;
  }
  return prompt;
}

export class OllamaProvider implements AIProviderInstance {
  id: AIProvider = 'ollama';
  name = 'Ollama (Local)';
  model: string;
  baseUrl: string;

  constructor(baseUrl = config.OLLAMA_URL, model = config.OLLAMA_MODEL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.model = model;
  }

  async isAvailable(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1200);
      const res = await fetch(`${this.baseUrl}/api/version`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      return res.ok;
    } catch {
      return false;
    }
  }

  async complete(options: AICompletionOptions, signal?: AbortSignal): Promise<string> {
    const { prefix, suffix } = splitPrefixSuffix(options.fileContent, options.cursorPosition);

    const res = await fetch(`${this.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        prompt: prefix,
        suffix: suffix,
        stream: false,
        options: {
          temperature: options.temperature ?? 0.2,
          num_predict: options.maxTokens ?? 128,
        },
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Ollama complete failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as { response?: string };
    return data.response ?? '';
  }

  async streamChat(
    options: AIChatStreamOptions,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<string> {
    const systemPrompt = buildSystemChatPrompt(options.context);
    const messages = [
      { role: 'system', content: systemPrompt },
      ...options.messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream: true,
        options: {
          temperature: options.temperature ?? 0.7,
        },
      }),
      signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Ollama chat failed (${res.status}): ${await res.text()}`);
    }

    let fullText = '';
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
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed) as { message?: { content?: string }; done?: boolean };
          if (parsed.message?.content) {
            fullText += parsed.message.content;
            onChunk(parsed.message.content);
          }
        } catch {
          // ignore non-json line
        }
      }
    }

    return fullText;
  }
}

export class GroqProvider implements AIProviderInstance {
  id: AIProvider = 'groq';
  name = 'Groq Cloud';
  model: string;
  apiKey: string;

  constructor(apiKey = config.GROQ_API_KEY, model = config.GROQ_MODEL) {
    this.apiKey = apiKey;
    this.model = model;
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async complete(options: AICompletionOptions, signal?: AbortSignal): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Groq API key not configured');
    }

    const { prefix, suffix } = splitPrefixSuffix(options.fileContent, options.cursorPosition);
    const prompt = `<PRE>\n${prefix}\n</PRE>\n<SUF>\n${suffix}\n</SUF>\nOutput only code to insert between PRE and SUF:`;

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'You are a code completion engine. Output only the immediate raw code completion to insert at the cursor. No explanations, no markdown fences.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: options.maxTokens ?? 128,
        temperature: options.temperature ?? 0.2,
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Groq complete failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    let text = data.choices?.[0]?.message?.content ?? '';
    // Strip code fence if accidentally provided
    if (text.startsWith('```')) {
      text = text.replace(/^```[a-z]*\n?/, '').replace(/\n?```$/, '');
    }
    return text;
  }

  async streamChat(
    options: AIChatStreamOptions,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Groq API key not configured');
    }

    const systemPrompt = buildSystemChatPrompt(options.context);
    const messages = [
      { role: 'system', content: systemPrompt },
      ...options.messages.map((m) => ({ role: m.role, content: m.content })),
    ];

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 2048,
        stream: true,
      }),
      signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Groq chat failed (${res.status}): ${await res.text()}`);
    }

    let fullText = '';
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
        const dataStr = trimmed.slice(5).trim();
        if (dataStr === '[DONE]') break;
        try {
          const parsed = JSON.parse(dataStr) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const piece = parsed.choices?.[0]?.delta?.content;
          if (piece) {
            fullText += piece;
            onChunk(piece);
          }
        } catch {
          // ignore invalid chunks
        }
      }
    }

    return fullText;
  }
}

export class GeminiProvider implements AIProviderInstance {
  id: AIProvider = 'gemini';
  name = 'Google Gemini';
  model: string;
  apiKey: string;

  constructor(apiKey = config.GEMINI_API_KEY, model = config.GEMINI_MODEL) {
    this.apiKey = apiKey;
    this.model = model;
  }

  async isAvailable(): Promise<boolean> {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async complete(options: AICompletionOptions, signal?: AbortSignal): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const { prefix, suffix } = splitPrefixSuffix(options.fileContent, options.cursorPosition);
    const prompt = `You are a code completion engine. Return ONLY the code to insert between prefix and suffix. No markdown fences, no explanation.\n\nPREFIX:\n${prefix}\n\nSUFFIX:\n${suffix}\n\nCOMPLETION:`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          maxOutputTokens: options.maxTokens ?? 128,
        },
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Gemini complete failed (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (text.startsWith('```')) {
      text = text.replace(/^```[a-z]*\n?/, '').replace(/\n?```$/, '');
    }
    return text;
  }

  async streamChat(
    options: AIChatStreamOptions,
    onChunk: (chunk: string) => void,
    signal?: AbortSignal
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const systemPrompt = buildSystemChatPrompt(options.context);
    const contents = options.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:streamGenerateContent?alt=sse&key=${this.apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: options.temperature ?? 0.7,
          maxOutputTokens: options.maxTokens ?? 2048,
        },
      }),
      signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Gemini chat failed (${res.status}): ${await res.text()}`);
    }

    let fullText = '';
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
        const dataStr = trimmed.slice(5).trim();
        try {
          const parsed = JSON.parse(dataStr) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const parts = parsed.candidates?.[0]?.content?.parts;
          if (parts && parts.length > 0) {
            for (const part of parts) {
              if (part.text) {
                fullText += part.text;
                onChunk(part.text);
              }
            }
          }
        } catch {
          // ignore malformed SSE
        }
      }
    }

    return fullText;
  }
}

export class AIService {
  private providers: Map<AIProvider, AIProviderInstance> = new Map();
  private fallbackOrder: AIProvider[] = ['ollama', 'groq', 'gemini'];

  constructor(customProviders?: AIProviderInstance[]) {
    if (customProviders && customProviders.length > 0) {
      for (const p of customProviders) {
        this.providers.set(p.id, p);
      }
    } else {
      this.providers.set('ollama', new OllamaProvider());
      this.providers.set('groq', new GroqProvider());
      this.providers.set('gemini', new GeminiProvider());
    }
  }

  registerProvider(provider: AIProviderInstance) {
    this.providers.set(provider.id, provider);
  }

  getProvider(id: AIProvider): AIProviderInstance | undefined {
    return this.providers.get(id);
  }

  async getProviderStatuses(): Promise<AIProviderStatus[]> {
    const statuses: AIProviderStatus[] = [];
    let defaultAssigned = false;

    for (const id of this.fallbackOrder) {
      const provider = this.providers.get(id);
      if (!provider) continue;

      let available = false;
      let error: string | undefined;
      try {
        available = await provider.isAvailable();
      } catch (err: unknown) {
        error = err instanceof Error ? err.message : String(err);
      }

      const isDefault = available && !defaultAssigned;
      if (isDefault) defaultAssigned = true;

      statuses.push({
        id: provider.id,
        name: provider.name,
        available,
        model: provider.model,
        isDefault,
        error,
      });
    }

    return statuses;
  }

  async complete(
    options: AICompletionOptions,
    preferredProvider?: AIProvider,
    signal?: AbortSignal
  ): Promise<{ text: string; provider: AIProvider; model: string }> {
    const chain = this.buildProviderChain(preferredProvider);
    const errors: Array<{ provider: AIProvider; error: string }> = [];

    for (const provider of chain) {
      try {
        const available = await provider.isAvailable();
        if (!available) continue;

        const text = await provider.complete(options, signal);
        return { text, provider: provider.id, model: provider.model };
      } catch (err: unknown) {
        errors.push({
          provider: provider.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const errDetails = errors.map((e) => `${e.provider}: ${e.error}`).join('; ');
    throw new Error(
      `No AI provider available or all failed. Configure OLLAMA_URL, GROQ_API_KEY, or GEMINI_API_KEY. Details: ${errDetails || 'None available'}`
    );
  }

  async streamChat(
    options: AIChatStreamOptions,
    onChunk: (chunk: string) => void,
    preferredProvider?: AIProvider,
    signal?: AbortSignal
  ): Promise<{ fullText: string; provider: AIProvider; model: string }> {
    const chain = this.buildProviderChain(preferredProvider);
    const errors: Array<{ provider: AIProvider; error: string }> = [];

    for (const provider of chain) {
      try {
        const available = await provider.isAvailable();
        if (!available) continue;

        const fullText = await provider.streamChat(options, onChunk, signal);
        return { fullText, provider: provider.id, model: provider.model };
      } catch (err: unknown) {
        errors.push({
          provider: provider.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const errDetails = errors.map((e) => `${e.provider}: ${e.error}`).join('; ');
    throw new Error(
      `No AI provider available for chat. Configure OLLAMA_URL, GROQ_API_KEY, or GEMINI_API_KEY. Details: ${errDetails || 'None available'}`
    );
  }

  private buildProviderChain(preferredProvider?: AIProvider): AIProviderInstance[] {
    const chain: AIProviderInstance[] = [];

    if (preferredProvider) {
      const preferred = this.providers.get(preferredProvider);
      if (preferred) chain.push(preferred);
    }

    for (const id of this.fallbackOrder) {
      if (preferredProvider && id === preferredProvider) continue;
      const provider = this.providers.get(id);
      if (provider) chain.push(provider);
    }

    return chain;
  }
}

export const aiService = new AIService();
