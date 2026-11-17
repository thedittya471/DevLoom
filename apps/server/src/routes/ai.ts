import express from 'express';
import { aiService, type AICompletionOptions, type AIChatStreamOptions } from '../services/aiService.js';
import type { AIProvider } from '@web-code-editor/shared';

export const aiRouter = express.Router();

/**
 * GET /api/ai/providers
 * Returns list of AI providers, their availability, and configured models
 */
aiRouter.get('/providers', async (_req, res) => {
  try {
    const providers = await aiService.getProviderStatuses();
    res.json({ providers });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `Failed to fetch provider statuses: ${message}` });
  }
});

/**
 * POST /api/ai/complete
 * Ghost suggestions / inline code completions using Fill-In-The-Middle
 */
aiRouter.post('/complete', async (req, res) => {
  try {
    const {
      fileContent,
      filePath,
      language,
      cursorPosition,
      recentEdits,
      openFilePaths,
      maxTokens,
      temperature,
      provider,
    } = req.body as Partial<AICompletionOptions> & { provider?: AIProvider };

    if (typeof fileContent !== 'string' || !cursorPosition) {
      return res.status(400).json({
        error: 'Missing required fields: fileContent and cursorPosition (lineNumber, column)',
      });
    }

    const abortController = new AbortController();
    req.on('close', () => abortController.abort());

    const result = await aiService.complete(
      {
        fileContent,
        filePath,
        language,
        cursorPosition,
        recentEdits,
        openFilePaths,
        maxTokens: maxTokens ?? 64,
        temperature: temperature ?? 0.2,
      },
      provider,
      abortController.signal
    );

    res.json({
      suggestion: result.text,
      provider: result.provider,
      model: result.model,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(503).json({
      error: message,
      suggestion: '',
    });
  }
});

/**
 * POST /api/ai/chat
 * Multi-turn chat assistant with workspace context streamed via SSE
 */
aiRouter.post('/chat', async (req, res) => {
  const { messages, context, provider, temperature, maxTokens } = req.body as {
    messages?: AIChatStreamOptions['messages'];
    context?: AIChatStreamOptions['context'];
    provider?: AIProvider;
    temperature?: number;
    maxTokens?: number;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Missing or empty messages array' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const abortController = new AbortController();
  req.on('close', () => {
    abortController.abort();
  });

  try {
    const result = await aiService.streamChat(
      {
        messages,
        context,
        temperature,
        maxTokens,
      },
      (chunk) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ text: chunk, done: false })}\n\n`);
        }
      },
      provider,
      abortController.signal
    );

    if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          text: '',
          done: true,
          provider: result.provider,
          model: result.model,
        })}\n\n`
      );
      res.end();
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (!res.headersSent) {
      res.status(503).json({ error: message });
    } else if (!res.writableEnded) {
      res.write(
        `data: ${JSON.stringify({
          error: message,
          done: true,
        })}\n\n`
      );
      res.end();
    }
  }
});
