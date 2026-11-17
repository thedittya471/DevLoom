import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import shared from '../../../../packages/shared/dist/index.js';

const {
  parseConflictMarkers,
  applyConflictResolutions,
  hasConflictMarkers,
} = shared;

async function runMergeConflictTest() {
  console.log('--- Starting Commit 26: Merge Conflict Resolver Test ---');

  // 1. Conflict Marker Detection
  console.log('[1/4] Testing conflict marker detection...');
  const sampleClean = 'function hello() {\n  return "world";\n}\n';
  assert.equal(hasConflictMarkers(sampleClean), false);

  const sampleConflict = `function hello() {
<<<<<<< HEAD
  return "hello from main";
=======
  return "hello from feature";
>>>>>>> feature-branch
}
`;
  assert.equal(hasConflictMarkers(sampleConflict), true);
  console.log('✓ Marker detection verified.');

  // 2. Conflict Parsing
  console.log('[2/4] Testing conflict marker parsing...');
  const hunks = parseConflictMarkers(sampleConflict);
  assert.equal(hunks.length, 1);
  assert.equal(hunks[0].currentLabel, 'HEAD');
  assert.equal(hunks[0].currentContent.trim(), 'return "hello from main";');
  assert.equal(hunks[0].incomingLabel, 'feature-branch');
  assert.equal(hunks[0].incomingContent.trim(), 'return "hello from feature";');
  assert.ok(hunks[0].startLine > 0);
  assert.ok(hunks[0].endLine >= hunks[0].startLine);
  console.log('✓ Conflict parsing verified.');

  // 3. Resolutions application (Current, Incoming, Both)
  console.log('[3/4] Testing conflict resolutions (current, incoming, both)...');
  const resolvedCurrent = applyConflictResolutions(sampleConflict, {
    [hunks[0].id]: hunks[0].currentContent,
  });
  assert.ok(resolvedCurrent.includes('hello from main'));
  assert.ok(!resolvedCurrent.includes('hello from feature'));
  assert.equal(hasConflictMarkers(resolvedCurrent), false);

  const resolvedIncoming = applyConflictResolutions(sampleConflict, {
    [hunks[0].id]: hunks[0].incomingContent,
  });
  assert.ok(!resolvedIncoming.includes('hello from main'));
  assert.ok(resolvedIncoming.includes('hello from feature'));
  assert.equal(hasConflictMarkers(resolvedIncoming), false);

  const resolvedBoth = applyConflictResolutions(sampleConflict, {
    [hunks[0].id]: `${hunks[0].currentContent}${hunks[0].incomingContent}`,
  });
  assert.ok(resolvedBoth.includes('hello from main'));
  assert.ok(resolvedBoth.includes('hello from feature'));
  assert.equal(hasConflictMarkers(resolvedBoth), false);
  console.log('✓ Resolutions application verified.');

  // 4. Component Structure and Store Wiring Verification
  console.log('[4/4] Verifying MergeConflictResolver UI & Store wiring...');
  const resolverFile = await fs.readFile(
    new URL('../components/git/MergeConflictResolver.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(resolverFile.includes('MergeConflictResolver'));
  assert.ok(resolverFile.includes('handleAcceptCurrent'));
  assert.ok(resolverFile.includes('handleAcceptIncoming'));
  assert.ok(resolverFile.includes('handleAcceptBoth'));
  assert.ok(resolverFile.includes('Mark Resolved & Stage'));
  assert.ok(resolverFile.includes('PanelGroup'));

  const gitStoreFile = await fs.readFile(
    new URL('../stores/gitStore.ts', import.meta.url),
    'utf8'
  );
  assert.ok(gitStoreFile.includes('isConflictResolverOpen:'));
  assert.ok(gitStoreFile.includes('openConflictResolver:'));
  assert.ok(gitStoreFile.includes('closeConflictResolver:'));
  assert.ok(gitStoreFile.includes('resolveConflict:'));

  const editorAreaFile = await fs.readFile(
    new URL('../components/layout/EditorArea.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(editorAreaFile.includes('MergeConflictResolver'));
  assert.ok(editorAreaFile.includes('isConflictResolverOpen'));

  const gitPanelFile = await fs.readFile(
    new URL('../components/git/GitPanel.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(gitPanelFile.includes('Merge Conflicts'));
  assert.ok(gitPanelFile.includes('openConflictResolver'));

  console.log('✓ Merge conflict resolver UI and Store contract verified.');

  console.log('\n===========================================');
  console.log('  COMMIT 26 MERGE CONFLICT RESOLVER PASSED ');
  console.log('===========================================');
}

runMergeConflictTest().catch((err) => {
  console.error('Merge Conflict test failed:', err);
  process.exit(1);
});
