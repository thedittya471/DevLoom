import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

async function runGhostSuggestionsTest() {
  console.log('--- Starting Commit 30: Ghost Suggestions (Inline Completions) Test ---');

  // 1. Verify Client AI Service Implementation
  console.log('[1/5] Verifying client AI service contract...');
  const clientAIServiceContent = await fs.readFile(
    new URL('../services/aiService.ts', import.meta.url),
    'utf8'
  );
  assert.ok(clientAIServiceContent.includes('class ClientAIService'));
  assert.ok(clientAIServiceContent.includes('async getProviders('));
  assert.ok(clientAIServiceContent.includes('async getCompletion('));
  assert.ok(clientAIServiceContent.includes('async streamChat('));
  assert.ok(clientAIServiceContent.includes('/api/ai'));
  assert.ok(clientAIServiceContent.includes('/complete'));
  console.log('✓ Client AI service methods & endpoints verified.');

  // 2. Verify AI Store State and Action Contract
  console.log('[2/5] Verifying AI store definitions...');
  const aiStoreContent = await fs.readFile(
    new URL('../stores/aiStore.ts', import.meta.url),
    'utf8'
  );
  assert.ok(aiStoreContent.includes('isSuggesting: boolean'));
  assert.ok(aiStoreContent.includes('lastSuggestion: GhostSuggestion | null'));
  assert.ok(aiStoreContent.includes('recentEdits: string[]'));
  assert.ok(aiStoreContent.includes('setIsSuggesting:'));
  assert.ok(aiStoreContent.includes('setLastSuggestion:'));
  assert.ok(aiStoreContent.includes('recordEdit:'));
  console.log('✓ AI store ghost suggestion states and actions verified.');

  // 3. Verify Settings Store & UI Toggle Contract
  console.log('[3/5] Verifying settings inline suggestions toggle...');
  const settingsStoreContent = await fs.readFile(
    new URL('../stores/settingsStore.ts', import.meta.url),
    'utf8'
  );
  assert.ok(settingsStoreContent.includes('inlineSuggestions: true'));

  const settingsModalContent = await fs.readFile(
    new URL('../components/settings/SettingsModal.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(settingsModalContent.includes('inlineSuggestions'));
  assert.ok(settingsModalContent.includes('AI: Inline Ghost Suggestions'));
  console.log('✓ Settings store & SettingsModal toggle verified.');

  // 4. Verify Monaco Inline Completions Provider Integration
  console.log('[4/5] Verifying Monaco inline completion registration & handlers...');
  const monacoEditorContent = await fs.readFile(
    new URL('../components/editor/MonacoEditor.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(monacoEditorContent.includes('registerInlineCompletionsProvider'));
  assert.ok(monacoEditorContent.includes('setTimeout(resolve, 300)'), 'Must debounce 300ms');
  assert.ok(monacoEditorContent.includes('token.isCancellationRequested'), 'Must handle cancellation on typing');
  assert.ok(monacoEditorContent.includes('getCompletion('), 'Must call client AI service');
  assert.ok(monacoEditorContent.includes('inlineSuggest:'), 'Must enable Monaco inlineSuggest');
  assert.ok(monacoEditorContent.includes('handleAcceptSuggestion'), 'Must support suggestion acceptance');
  assert.ok(monacoEditorContent.includes('GhostSuggestionBadge'), 'Must render badge');
  console.log('✓ Monaco inline completions registration, debounce, and keybindings verified.');

  // 5. Verify Ghost Suggestion Badge UI & CSS Styling
  console.log('[5/5] Verifying Ghost suggestion badge and CSS styles...');
  const ghostSuggestionBadgeContent = await fs.readFile(
    new URL('../components/editor/GhostSuggestion.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(ghostSuggestionBadgeContent.includes('GhostSuggestionBadge'));
  assert.ok(ghostSuggestionBadgeContent.includes('Tab'));
  assert.ok(ghostSuggestionBadgeContent.includes('Esc'));

  const cssContent = await fs.readFile(
    new URL('../index.css', import.meta.url),
    'utf8'
  );
  assert.ok(cssContent.includes('.monaco-ghost-text-suggestion'));
  assert.ok(cssContent.includes('font-style: italic !important'));
  console.log('✓ Ghost suggestion badge and gray italic CSS verified.');

  console.log('\nAll Commit 30: Ghost suggestions tests passed successfully!');
}

runGhostSuggestionsTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
