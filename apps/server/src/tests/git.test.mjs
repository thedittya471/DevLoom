import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { gitService } from '../../dist/services/gitService.js';

async function runGitTest() {
  console.log('--- Starting Git Service & REST API Test ---');

  const testDir = path.join(os.tmpdir(), `wce-git-test-${Date.now()}`);
  await fs.mkdir(testDir, { recursive: true });

  try {
    // 1. Init
    console.log('[1/6] Testing git init...');
    const initRes = await gitService.init(testDir);
    assert.ok(initRes.success);
    console.log('✓ Repository initialized at:', testDir);

    // 2. Untracked file status
    console.log('[2/6] Testing status with untracked file...');
    await fs.writeFile(path.join(testDir, 'sample.txt'), 'Hello Git\n');
    let status = await gitService.status(testDir);
    assert.equal(status.initialized, true);
    assert.equal(status.status.length, 1);
    assert.equal(status.status[0].status, 'untracked');
    console.log('✓ Detected untracked file.');

    // 3. Add and Commit
    console.log('[3/6] Testing git add & commit...');
    await gitService.add(testDir, '.');
    const commitRes = await gitService.commit(testDir, 'feat: initial test commit', {
      name: 'Test Author',
      email: 'test@example.com',
    });
    assert.ok(commitRes.success);
    assert.ok(commitRes.hash);
    console.log('✓ Committed with hash:', commitRes.hash);

    // 4. Status clean and Log check
    console.log('[4/6] Testing log and clean status...');
    status = await gitService.status(testDir);
    assert.equal(status.isClean, true);
    const logs = await gitService.log(testDir, 10);
    assert.equal(logs.length, 1);
    assert.equal(logs[0].message, 'feat: initial test commit');
    assert.equal(logs[0].author.name, 'Test Author');
    console.log('✓ Log verified.');

    // 5. Branch creation & checkout
    console.log('[5/6] Testing branch CRUD...');
    await gitService.createBranch(testDir, 'feature/test-branch');
    const branches = await gitService.getBranches(testDir);
    assert.ok(branches.some((b) => b.name === 'feature/test-branch'));

    await gitService.checkout(testDir, 'feature/test-branch');
    const branchStatus = await gitService.status(testDir);
    assert.equal(branchStatus.branch, 'feature/test-branch');
    console.log('✓ Switched to feature/test-branch.');

    // 6. Diff check
    console.log('[6/6] Testing diff on modified file...');
    await fs.writeFile(path.join(testDir, 'sample.txt'), 'Hello Git Modified\n');
    const diff = await gitService.diff(testDir);
    assert.ok(diff.includes('+Hello Git Modified'));
    console.log('✓ Diff accurately generated.');

    console.log('\n==================================');
    console.log('  COMMIT 22 VERIFICATION PASSED   ');
    console.log('==================================');
  } finally {
    await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  }
}

runGitTest().catch((err) => {
  console.error('Git test failed:', err);
  process.exit(1);
});
