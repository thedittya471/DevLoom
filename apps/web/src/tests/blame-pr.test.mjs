import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { parsePorcelainBlame } from '../../../server/dist/services/gitService.js';

async function runBlameAndPRTest() {
  console.log('--- Starting Commit 27: Git Blame & PR Creation Test ---');

  // 1. Porcelain Blame Parser
  console.log('[1/4] Testing porcelain blame parser...');
  const samplePorcelainOutput = `821dd5548c8b2db1b55859d0445f4506aa4faf05 1 1 2
author Alice Developer
author-mail <alice@example.com>
author-time 1794893380
author-tz +0000
committer Alice Developer
committer-mail <alice@example.com>
committer-time 1794893380
committer-tz +0000
summary feat: initial commit setup
filename index.ts
	const x = 10;
821dd5548c8b2db1b55859d0445f4506aa4faf05 2 2
author Alice Developer
author-mail <alice@example.com>
author-time 1794893380
author-tz +0000
committer Alice Developer
committer-mail <alice@example.com>
committer-time 1794893380
committer-tz +0000
summary feat: initial commit setup
filename index.ts
	export default x;
`;

  const parsed = parsePorcelainBlame(samplePorcelainOutput);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].lineNumber, 1);
  assert.equal(parsed[0].author, 'Alice Developer');
  assert.equal(parsed[0].authorEmail, 'alice@example.com');
  assert.equal(parsed[0].shortHash, '821dd55');
  assert.equal(parsed[0].summary, 'feat: initial commit setup');
  assert.equal(parsed[0].lineContent, 'const x = 10;');

  assert.equal(parsed[1].lineNumber, 2);
  assert.equal(parsed[1].lineContent, 'export default x;');
  console.log('✓ Porcelain blame parsing verified.');

  // 2. Client Git Service Interface Contract
  console.log('[2/4] Verifying client Git service methods for blame and PR...');
  const clientGitService = await fs.readFile(
    new URL('../services/gitService.ts', import.meta.url),
    'utf8'
  );
  assert.ok(clientGitService.includes('async blame('));
  assert.ok(clientGitService.includes('async createPullRequest('));
  console.log('✓ Client service blame & PR methods verified.');

  // 3. Git Store Blame & PR State Contract
  console.log('[3/4] Verifying Git store blame and PR actions...');
  const gitStore = await fs.readFile(
    new URL('../stores/gitStore.ts', import.meta.url),
    'utf8'
  );
  assert.ok(gitStore.includes('showBlame:'));
  assert.ok(gitStore.includes('activeFileBlame:'));
  assert.ok(gitStore.includes('toggleBlame:'));
  assert.ok(gitStore.includes('fetchBlame:'));
  assert.ok(gitStore.includes('isPRModalOpen:'));
  assert.ok(gitStore.includes('createPullRequest:'));
  console.log('✓ Git store actions verified.');

  // 4. UI Components Check (CreatePullRequestModal, MonacoEditor inline annotations, Breadcrumbs)
  console.log('[4/4] Verifying PR modal & Editor blame decorations...');
  const prModal = await fs.readFile(
    new URL('../components/git/CreatePullRequestModal.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(prModal.includes('CreatePullRequestModal'));
  assert.ok(prModal.includes('createPullRequest'));
  assert.ok(prModal.includes('Merge From (Head)'));
  assert.ok(prModal.includes('Merge Into (Base)'));

  const monacoEditor = await fs.readFile(
    new URL('../components/editor/MonacoEditor.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(monacoEditor.includes('showBlame'));
  assert.ok(monacoEditor.includes('activeFileBlame'));
  assert.ok(monacoEditor.includes('monaco-git-blame-annotation'));

  const breadcrumbs = await fs.readFile(
    new URL('../components/editor/Breadcrumbs.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(breadcrumbs.includes('toggleBlame'));
  assert.ok(breadcrumbs.includes('openPRModal'));

  console.log('✓ Blame annotations and PR creation UI verified.');

  console.log('\n=============================================');
  console.log('  COMMIT 27 GIT BLAME & PR CREATION PASSED   ');
  console.log('=============================================');
}

runBlameAndPRTest().catch((err) => {
  console.error('Git Blame & PR test failed:', err);
  process.exit(1);
});
