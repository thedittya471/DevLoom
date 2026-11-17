import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { gitService } from '../../dist/services/gitService.js';
import {
  createSession,
  getSessionUser,
  deleteSession,
  extractAuthToken,
} from '../../dist/middleware/auth.js';
import shared from '../../../../packages/shared/dist/index.js';

const { parseConflictMarkers, applyConflictResolutions, hasConflictMarkers } = shared;

async function runPhase3IntegrationTest() {
  console.log('--- Starting Phase 3 End-to-End Integration Test ---');

  const baseTestDir = path.join(os.tmpdir(), `wce-phase3-test-${Date.now()}`);
  const remoteDir = path.join(baseTestDir, 'remote-bare.git');
  const localRepoDir = path.join(baseTestDir, 'local-repo');
  const cloneRepoDir = path.join(baseTestDir, 'cloned-repo');

  await fs.mkdir(baseTestDir, { recursive: true });

  try {
    // =========================================================================
    // 1. Full Git Flow: init → edit → stage → commit → branch → merge → push
    // =========================================================================
    console.log('[1/4] Testing full Git flow (init -> edit -> commit -> branch -> merge -> push)...');

    // Init bare remote
    const remoteInit = await gitService.init(remoteDir, true);
    assert.ok(remoteInit.success, 'Bare remote repo should initialize');

    // Init local repo
    const localInit = await gitService.init(localRepoDir, false);
    assert.ok(localInit.success, 'Local repo should initialize');

    // Create & stage file
    await fs.writeFile(path.join(localRepoDir, 'app.ts'), 'console.log("v1.0");\n');
    let status = await gitService.status(localRepoDir);
    assert.equal(status.status.length, 1);
    assert.equal(status.status[0].status, 'untracked');

    await gitService.add(localRepoDir, 'app.ts');
    status = await gitService.status(localRepoDir);
    assert.equal(status.status[0].staged, true);

    // Initial commit
    const commit1 = await gitService.commit(localRepoDir, 'feat: v1.0 initial commit', {
      name: 'Developer',
      email: 'dev@example.com',
    });
    assert.ok(commit1.success);
    assert.ok(commit1.hash);

    // Branch creation and checkout
    await gitService.createBranch(localRepoDir, 'feature/v1.1');
    let branches = await gitService.getBranches(localRepoDir);
    assert.ok(branches.some((b) => b.name === 'feature/v1.1'));

    await gitService.checkout(localRepoDir, 'feature/v1.1');
    status = await gitService.status(localRepoDir);
    assert.equal(status.branch, 'feature/v1.1');

    // Edit on branch and commit
    await fs.writeFile(path.join(localRepoDir, 'feature.ts'), 'export const feature = "v1.1";\n');
    await gitService.add(localRepoDir, 'feature.ts');
    const commit2 = await gitService.commit(localRepoDir, 'feat: add feature module');
    assert.ok(commit2.success);

    // Switch back to main and merge
    const currentMain = status.branches.some((b) => b.name === 'main') ? 'main' : 'master';
    await gitService.checkout(localRepoDir, currentMain);
    const mergeRes = await gitService.merge(localRepoDir, 'feature/v1.1');
    assert.ok(mergeRes.success, 'Merge should succeed cleanly');

    const featureFileExists = await fs
      .stat(path.join(localRepoDir, 'feature.ts'))
      .then(() => true)
      .catch(() => false);
    assert.ok(featureFileExists, 'Merged file should exist in working tree');

    // Push to remote
    await gitService.addRemote(localRepoDir, 'origin', remoteDir);
    const pushRes = await gitService.push(localRepoDir, 'origin', currentMain);
    assert.ok(pushRes.success, 'Push to remote should succeed');
    console.log('✓ Full Git flow completed and pushed to remote.');

    // =========================================================================
    // 2. Clone external repo → edit → push → pull back
    // =========================================================================
    console.log('[2/4] Testing clone external repo -> edit -> push -> pull...');

    const cloneRes = await gitService.clone(remoteDir, cloneRepoDir);
    assert.ok(cloneRes.success, 'Clone should succeed');

    const clonedAppExists = await fs
      .stat(path.join(cloneRepoDir, 'app.ts'))
      .then(() => true)
      .catch(() => false);
    assert.ok(clonedAppExists, 'Cloned repository should have files');

    // Edit in clone repo and push back
    await fs.writeFile(
      path.join(cloneRepoDir, 'app.ts'),
      'console.log("v1.0");\nconsole.log("v1.2 from clone");\n'
    );
    await gitService.add(cloneRepoDir, 'app.ts');
    const cloneCommit = await gitService.commit(cloneRepoDir, 'feat: update from cloned repo');
    assert.ok(cloneCommit.success);

    const clonePush = await gitService.push(cloneRepoDir, 'origin', currentMain);
    assert.ok(clonePush.success, 'Push from cloned repo should succeed');

    // Pull in original repo
    const pullRes = await gitService.pull(localRepoDir, 'origin', currentMain);
    assert.ok(pullRes.success, 'Pull in original repo should succeed');

    const updatedContent = await fs.readFile(path.join(localRepoDir, 'app.ts'), 'utf8');
    assert.ok(updatedContent.includes('v1.2 from clone'), 'Original repo should have pulled updates');
    console.log('✓ Clone, edit, push, and pull cycle verified.');

    // =========================================================================
    // 3. Conflict resolution end-to-end
    // =========================================================================
    console.log('[3/4] Testing end-to-end conflict resolution flow...');

    // Create branch conflict-left and conflict-right
    await gitService.createBranch(localRepoDir, 'conflict-left');
    await gitService.createBranch(localRepoDir, 'conflict-right');

    // Commit change on conflict-left
    await gitService.checkout(localRepoDir, 'conflict-left');
    await fs.writeFile(
      path.join(localRepoDir, 'conflict.txt'),
      'LINE A: left branch version\n'
    );
    await gitService.add(localRepoDir, 'conflict.txt');
    await gitService.commit(localRepoDir, 'commit on left branch');

    // Commit conflicting change on conflict-right
    await gitService.checkout(localRepoDir, 'conflict-right');
    await fs.writeFile(
      path.join(localRepoDir, 'conflict.txt'),
      'LINE A: right branch version\n'
    );
    await gitService.add(localRepoDir, 'conflict.txt');
    await gitService.commit(localRepoDir, 'commit on right branch');

    // Attempt merge (expected conflict)
    const conflictMerge = await gitService.merge(localRepoDir, 'conflict-left');
    assert.equal(conflictMerge.success, false, 'Merge should detect conflict');
    assert.ok(conflictMerge.conflicts && conflictMerge.conflicts.length > 0);

    // Read file with conflict markers
    const fileWithMarkers = await fs.readFile(path.join(localRepoDir, 'conflict.txt'), 'utf8');
    assert.ok(hasConflictMarkers(fileWithMarkers), 'File should contain git conflict markers');

    // Parse conflict markers with shared utility
    const hunks = parseConflictMarkers(fileWithMarkers);
    assert.ok(hunks.length > 0, 'Should parse conflict hunks');

    // Apply resolution (Accept Both)
    const resolvedText = applyConflictResolutions(fileWithMarkers, {
      [hunks[0].id]: `${hunks[0].currentContent}${hunks[0].incomingContent}`,
    });
    assert.equal(hasConflictMarkers(resolvedText), false, 'Resolved text should have no conflict markers');

    // Write resolved file and commit merge
    await fs.writeFile(path.join(localRepoDir, 'conflict.txt'), resolvedText, 'utf8');
    await gitService.add(localRepoDir, 'conflict.txt');
    const mergeCommit = await gitService.commit(localRepoDir, 'merge: resolved conflict.txt');
    assert.ok(mergeCommit.success, 'Commit after resolving conflicts should succeed');

    const cleanStatus = await gitService.status(localRepoDir);
    assert.equal(cleanStatus.isClean, true, 'Working tree should be clean after conflict resolution');
    console.log('✓ Conflict detection, parsing, resolution, and merge commit verified.');

    // =========================================================================
    // 4. Auth persists across page reload / session lifecycle
    // =========================================================================
    console.log('[4/4] Testing auth session persistence and token extraction...');

    const testUser = {
      id: 'gh-user-999',
      name: 'GitHub Engineer',
      username: 'ghengineer',
      email: 'engineer@github.com',
      avatarUrl: 'https://avatars.githubusercontent.com/u/999?v=4',
      accessToken: 'gho_integration_test_token_xyz',
    };

    // Create session (simulating successful OAuth login callback)
    const token = createSession(testUser);
    assert.ok(token.startsWith('gh_sess_'), 'Session token should be generated with prefix');

    // Retrieve user by token (simulating /api/auth/me)
    let sessionUser = getSessionUser(token);
    assert.ok(sessionUser, 'Session should exist');
    assert.equal(sessionUser?.username, 'ghengineer');
    assert.equal(sessionUser?.accessToken, 'gho_integration_test_token_xyz');

    // Verify token extraction from Authorization header
    const mockReqHeader = {
      headers: { authorization: `Bearer ${token}` },
    };
    const extractedFromHeader = extractAuthToken(mockReqHeader);
    assert.equal(extractedFromHeader, token);
    assert.equal(getSessionUser(extractedFromHeader)?.username, 'ghengineer');

    // Verify token extraction from Cookie header
    const mockReqCookie = {
      headers: { cookie: `theme=dark; auth_token=${token}; other=value` },
    };
    const extractedFromCookie = extractAuthToken(mockReqCookie);
    assert.equal(extractedFromCookie, token);
    assert.equal(getSessionUser(extractedFromCookie)?.username, 'ghengineer');

    // Logout / invalidate session
    deleteSession(token);
    sessionUser = getSessionUser(token);
    assert.equal(sessionUser, undefined, 'Session should be invalidated after logout');
    console.log('✓ Auth session lifecycle and token extraction verified.');

    console.log('\n========================================');
    console.log('  ALL PHASE 3 INTEGRATION TESTS PASSED  ');
    console.log('========================================');
  } finally {
    await fs.rm(baseTestDir, { recursive: true, force: true }).catch(() => {});
  }
}

runPhase3IntegrationTest().catch((err) => {
  console.error('Phase 3 Integration Test failed:', err);
  process.exit(1);
});
