import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

async function runGitPanelTest() {
  console.log('--- Starting Commit 24: Git Panel & UI Test ---');

  // 1. Verify build bundle includes Git and Monaco components
  console.log('[1/4] Verifying bundle assets for Git UI...');
  const distHtml = await fs.readFile(new URL('../../dist/index.html', import.meta.url), 'utf8');
  assert.ok(distHtml.includes('html'));

  const files = await fs.readdir(new URL('../../dist/assets', import.meta.url));
  const hasMonacoChunk = files.some((f) => f.startsWith('monaco-') && f.endsWith('.js'));
  const hasIndexChunk = files.some((f) => f.startsWith('index-') && f.endsWith('.js'));
  assert.ok(hasMonacoChunk, 'Monaco chunk should be present in dist/assets');
  assert.ok(hasIndexChunk, 'Index bundle chunk should be present in dist/assets');
  console.log('✓ Bundle assets present with Monaco and Index chunks.');

  // 2. Verify Client Git Service contract
  console.log('[2/5] Verifying Client Git Service interface contract...');
  const gitServiceFile = await fs.readFile(new URL('../services/gitService.ts', import.meta.url), 'utf8');
  assert.ok(gitServiceFile.includes('class ClientGitService'));
  assert.ok(gitServiceFile.includes('getStatus('));
  assert.ok(gitServiceFile.includes('add('));
  assert.ok(gitServiceFile.includes('reset('));
  assert.ok(gitServiceFile.includes('commit('));
  assert.ok(gitServiceFile.includes('diff('));
  assert.ok(gitServiceFile.includes('show('));
  assert.ok(gitServiceFile.includes('getBranches('));
  assert.ok(gitServiceFile.includes('log('));
  assert.ok(gitServiceFile.includes('clone('));
  assert.ok(gitServiceFile.includes('cloneToFS('));
  assert.ok(gitServiceFile.includes('push('));
  assert.ok(gitServiceFile.includes('pull('));
  assert.ok(gitServiceFile.includes('fetchRemote('));
  assert.ok(gitServiceFile.includes('getRemotes('));
  assert.ok(gitServiceFile.includes('addRemote('));
  assert.ok(gitServiceFile.includes('removeRemote('));
  console.log('✓ Client Git Service methods verified.');

  // 3. Verify Git Store State & Actions contract
  console.log('[3/5] Verifying Git Store actions and diff state...');
  const gitStoreFile = await fs.readFile(new URL('../stores/gitStore.ts', import.meta.url), 'utf8');
  assert.ok(gitStoreFile.includes('useGitStore'));
  assert.ok(gitStoreFile.includes('stagedFiles:'));
  assert.ok(gitStoreFile.includes('unstagedFiles:'));
  assert.ok(gitStoreFile.includes('stageFile:'));
  assert.ok(gitStoreFile.includes('unstageFile:'));
  assert.ok(gitStoreFile.includes('openDiff:'));
  assert.ok(gitStoreFile.includes('closeDiff:'));
  assert.ok(gitStoreFile.includes('isDiffOpen:'));
  assert.ok(gitStoreFile.includes('switchBranch:'));
  assert.ok(gitStoreFile.includes('createBranch:'));
  assert.ok(gitStoreFile.includes('push:'));
  assert.ok(gitStoreFile.includes('pull:'));
  assert.ok(gitStoreFile.includes('fetchRemote:'));
  assert.ok(gitStoreFile.includes('sync:'));
  assert.ok(gitStoreFile.includes('cloneRepository:'));
  assert.ok(gitStoreFile.includes('isCloneModalOpen:'));
  assert.ok(gitStoreFile.includes('isRemoteModalOpen:'));
  console.log('✓ Git Store contract verified.');

  // 4. Verify Components UI Structure (GitPanel, BranchSelector, CommitHistory, DiffViewer, CloneModal, RemoteManagerModal)
  console.log('[4/5] Verifying Git UI components...');
  const gitPanel = await fs.readFile(new URL('../components/git/GitPanel.tsx', import.meta.url), 'utf8');
  assert.ok(gitPanel.includes('GitPanel'));
  assert.ok(gitPanel.includes('CommitHistory'));
  assert.ok(gitPanel.includes('Staged Changes'));
  assert.ok(gitPanel.includes('openDiff'));
  assert.ok(gitPanel.includes('CloneModal'));
  assert.ok(gitPanel.includes('RemoteManagerModal'));

  const cloneModal = await fs.readFile(new URL('../components/git/CloneModal.tsx', import.meta.url), 'utf8');
  assert.ok(cloneModal.includes('CloneModal'));
  assert.ok(cloneModal.includes('cloneRepository'));

  const remoteModal = await fs.readFile(new URL('../components/git/RemoteManagerModal.tsx', import.meta.url), 'utf8');
  assert.ok(remoteModal.includes('RemoteManagerModal'));
  assert.ok(remoteModal.includes('addRemote'));
  assert.ok(remoteModal.includes('removeRemote'));

  const diffViewer = await fs.readFile(new URL('../components/git/DiffViewer.tsx', import.meta.url), 'utf8');
  assert.ok(diffViewer.includes('DiffEditor'));
  assert.ok(diffViewer.includes('closeDiff'));
  assert.ok(diffViewer.includes('handleSave'));

  const branchSelector = await fs.readFile(new URL('../components/git/BranchSelector.tsx', import.meta.url), 'utf8');
  assert.ok(branchSelector.includes('BranchSelector'));
  assert.ok(branchSelector.includes('switchBranch'));
  assert.ok(branchSelector.includes('createBranch'));

  const statusbar = await fs.readFile(new URL('../components/layout/Statusbar.tsx', import.meta.url), 'utf8');
  assert.ok(statusbar.includes('BranchSelector'));
  assert.ok(statusbar.includes('sync()'));

  console.log('✓ All Commit 24 & Commit 25 UI components present and validated.');

  console.log('\n=================================================');
  console.log('  COMMIT 24 & 25 GIT PANEL + REMOTE TESTS PASSED ');
  console.log('=================================================');
}

runGitPanelTest().catch((err) => {
  console.error('Git Panel test failed:', err);
  process.exit(1);
});
