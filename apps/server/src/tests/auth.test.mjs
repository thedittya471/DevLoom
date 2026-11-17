import assert from 'node:assert/strict';
import { app } from '../../dist/index.js';
import { createSession, getSessionUser, deleteSession } from '../../dist/middleware/auth.js';

async function runAuthTest() {
  console.log('--- Starting Auth REST API & Session Test ---');

  // 1. Session store tests
  console.log('[1/4] Testing in-memory session management...');
  const testUser = {
    id: '12345',
    name: 'Octocat Test',
    username: 'octocat',
    email: 'octocat@github.com',
  };

  const token = createSession(testUser);
  assert.ok(token.startsWith('gh_sess_'));
  assert.equal(getSessionUser(token)?.username, 'octocat');

  const deleted = deleteSession(token);
  assert.ok(deleted);
  assert.equal(getSessionUser(token), undefined);
  console.log('✓ Session lifecycle (create/read/delete) verified.');

  // 2. HTTP Route handlers directly via mock request/response
  console.log('[2/4] Testing /api/auth/user without session (401)...');
  const mockReqUnauth = {
    headers: {},
  };
  let unauthStatus = 0;
  let unauthBody = null;
  const mockResUnauth = {
    status: (s) => {
      unauthStatus = s;
      return {
        json: (b) => {
          unauthBody = b;
        },
      };
    },
  };

  const { authRouter } = await import('../../dist/routes/auth.js');

  // Simulate GET /user
  const userHandler = authRouter.stack.find((layer) => layer.route?.path === '/user')?.route?.stack[0]?.handle;
  assert.ok(userHandler);

  userHandler(mockReqUnauth, mockResUnauth);
  assert.equal(unauthStatus, 401);
  assert.ok(unauthBody?.error);
  console.log('✓ Unauthenticated request rejected with 401.');

  // 3. Authenticated session retrieval
  console.log('[3/4] Testing /api/auth/user with Bearer token (200)...');
  const freshToken = createSession(testUser);
  const mockReqAuth = {
    headers: {
      authorization: `Bearer ${freshToken}`,
    },
  };

  let authStatus = 200;
  let authBody = null;
  const mockResAuth = {
    status: (s) => {
      authStatus = s;
      return mockResAuth;
    },
    json: (b) => {
      authBody = b;
    },
  };

  userHandler(mockReqAuth, mockResAuth);
  assert.equal(authStatus, 200);
  assert.equal(authBody?.user?.username, 'octocat');
  console.log('✓ Authenticated user returned:', authBody.user.name);

  // 4. Logout handler
  console.log('[4/4] Testing /api/auth/logout...');
  const logoutHandler = authRouter.stack.find((layer) => layer.route?.path === '/logout')?.route?.stack[0]?.handle;
  assert.ok(logoutHandler);

  let clearedCookie = null;
  const mockResLogout = {
    clearCookie: (name) => {
      clearedCookie = name;
    },
    json: (b) => b,
  };

  logoutHandler(mockReqAuth, mockResLogout);
  assert.equal(clearedCookie, 'auth_token');
  assert.equal(getSessionUser(freshToken), undefined);
  console.log('✓ Logout successfully cleared cookie and destroyed session.');

  console.log('\n==================================');
  console.log('  COMMIT 23 VERIFICATION PASSED   ');
  console.log('==================================');
  process.exit(0);
}

runAuthTest().catch((err) => {
  console.error('Auth test failed:', err);
  process.exit(1);
});
