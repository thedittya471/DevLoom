import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { AIService, splitPrefixSuffix } from '../../dist/services/aiService.js';
import { aiRouter } from '../../dist/routes/ai.js';

async function runAITests() {
  console.log('--- Testing AI Service & Routes ---');

  // 1. Test splitPrefixSuffix
  console.log('Testing splitPrefixSuffix helper...');
  const sampleCode = 'function hello() {\n  const x = 42;\n  return x;\n}';
  // Cursor at line 2, col 13 (after '  const x = ')
  const split1 = splitPrefixSuffix(sampleCode, { lineNumber: 2, column: 13 });
  assert.equal(split1.prefix, 'function hello() {\n  const x = ');
  assert.equal(split1.suffix, '42;\n  return x;\n}');

  // Cursor at start of file
  const splitStart = splitPrefixSuffix(sampleCode, { lineNumber: 1, column: 1 });
  assert.equal(splitStart.prefix, '');
  assert.equal(splitStart.suffix, sampleCode);

  // Cursor at end of file
  const splitEnd = splitPrefixSuffix(sampleCode, { lineNumber: 4, column: 2 });
  assert.equal(splitEnd.prefix, sampleCode);
  assert.equal(splitEnd.suffix, '');
  console.log('✓ splitPrefixSuffix splits cursor positions accurately');

  // 2. Test AIService fallback mechanism with mock providers
  console.log('Testing AIService provider fallback...');
  class MockFailingOllama {
    id = 'ollama';
    name = 'Mock Ollama';
    model = 'codellama';
    async isAvailable() {
      return false;
    }
    async complete() {
      throw new Error('Ollama offline');
    }
    async streamChat() {
      throw new Error('Ollama offline');
    }
  }

  class MockSuccessGroq {
    id = 'groq';
    name = 'Mock Groq';
    model = 'llama-3.3-70b-versatile';
    async isAvailable() {
      return true;
    }
    async complete(options) {
      return `/* groq completion */ return 100;`;
    }
    async streamChat(options, onChunk) {
      onChunk('Hello ');
      onChunk('from ');
      onChunk('Groq!');
      return 'Hello from Groq!';
    }
  }

  const testAiService = new AIService([new MockFailingOllama(), new MockSuccessGroq()]);

  // Test provider statuses
  const statuses = await testAiService.getProviderStatuses();
  assert.equal(statuses.length, 2);
  assert.equal(statuses[0].id, 'ollama');
  assert.equal(statuses[0].available, false);
  assert.equal(statuses[1].id, 'groq');
  assert.equal(statuses[1].available, true);
  assert.equal(statuses[1].isDefault, true);
  console.log('✓ Provider statuses correctly identify availability and default');

  // Test fallback on completion
  const completion = await testAiService.complete({
    fileContent: 'const a = ',
    cursorPosition: { lineNumber: 1, column: 11 },
  });
  assert.equal(completion.provider, 'groq');
  assert.equal(completion.model, 'llama-3.3-70b-versatile');
  assert.match(completion.text, /groq completion/);
  console.log('✓ Completion seamlessly fell back from Ollama to Groq');

  // Test streamChat fallback and token chunking
  const chunks = [];
  const chatRes = await testAiService.streamChat(
    { messages: [{ role: 'user', content: 'Hi' }] },
    (chunk) => chunks.push(chunk)
  );
  assert.equal(chatRes.provider, 'groq');
  assert.equal(chatRes.fullText, 'Hello from Groq!');
  assert.deepEqual(chunks, ['Hello ', 'from ', 'Groq!']);
  console.log('✓ Streaming chat fallback works and chunks are received in order');

  // Test failure when all providers unavailable
  class MockAllFailing {
    id = 'ollama';
    name = 'Ollama';
    model = 'codellama';
    async isAvailable() {
      return false;
    }
    async complete() {
      throw new Error('Down');
    }
    async streamChat() {
      throw new Error('Down');
    }
  }
  const brokenService = new AIService([new MockAllFailing()]);
  await assert.rejects(
    async () => {
      await brokenService.complete({
        fileContent: '',
        cursorPosition: { lineNumber: 1, column: 1 },
      });
    },
    /No AI provider available/
  );
  console.log('✓ Graceful error rejection when all providers unavailable');

  // 3. Test HTTP routes using in-memory mock request / response
  console.log('Testing Express /api/ai endpoints...');

  function createMockRes() {
    const res = {
      statusCode: 200,
      headers: {},
      body: null,
      writableEnded: false,
      status(code) {
        res.statusCode = code;
        return res;
      },
      setHeader(k, v) {
        res.headers[k.toLowerCase()] = v;
      },
      json(data) {
        res.body = data;
        res.writableEnded = true;
        return res;
      },
      write(chunk) {
        res.body = (res.body || '') + chunk;
      },
      end() {
        res.writableEnded = true;
      },
    };
    return res;
  }

  // GET /api/ai/providers
  const providersRoute = aiRouter.stack.find(
    (layer) => layer.route && layer.route.path === '/providers' && layer.route.methods.get
  );
  assert.ok(providersRoute, 'GET /providers route must be registered');
  const getProvidersHandler = providersRoute.route.stack[0].handle;

  const res1 = createMockRes();
  await getProvidersHandler({}, res1);
  assert.equal(res1.statusCode, 200);
  assert.ok(Array.isArray(res1.body.providers));
  assert.ok(res1.body.providers.some((p) => p.id === 'ollama'));
  console.log('✓ GET /api/ai/providers returned 200 with provider list');

  // POST /api/ai/complete validation
  const completeRoute = aiRouter.stack.find(
    (layer) => layer.route && layer.route.path === '/complete' && layer.route.methods.post
  );
  assert.ok(completeRoute, 'POST /complete route must be registered');
  const postCompleteHandler = completeRoute.route.stack[0].handle;

  const res2 = createMockRes();
  await postCompleteHandler({ body: {}, on: () => {} }, res2);
  assert.equal(res2.statusCode, 400);
  assert.match(res2.body.error, /Missing required fields/);
  console.log('✓ POST /api/ai/complete validated missing fields (400)');

  // POST /api/ai/chat validation
  const chatRoute = aiRouter.stack.find(
    (layer) => layer.route && layer.route.path === '/chat' && layer.route.methods.post
  );
  assert.ok(chatRoute, 'POST /chat route must be registered');
  const postChatHandler = chatRoute.route.stack[0].handle;

  const res3 = createMockRes();
  await postChatHandler({ body: {}, on: () => {} }, res3);
  assert.equal(res3.statusCode, 400);
  assert.match(res3.body.error, /Missing or empty messages/);
  console.log('✓ POST /api/ai/chat validated missing messages (400)');

  console.log('--- All AI Service & Route tests passed! ---');
}

runAITests().catch((err) => {
  console.error('AI tests failed:', err);
  process.exit(1);
});
