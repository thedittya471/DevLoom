import assert from 'node:assert/strict';
import WebSocket from 'ws';

async function runPhase2IntegrationTest() {
  process.env.PORT = '3015';
  process.env.WS_PATH = '/ws';

  console.log('--- Starting Phase 2 End-to-End Integration Test ---');

  // 1. Module import & Server start
  console.log('[1/4] Starting server on port 3015...');
  const { server, terminalService } = await import('../../dist/index.js');
  await new Promise((resolve) => setTimeout(resolve, 300));
  console.log('✓ Server and WebSocket listener active.');

  // 2. Multiple Terminal Sessions Verification
  console.log('[2/4] Testing multiple concurrent terminal sessions...');
  const ws1 = new WebSocket('ws://127.0.0.1:3015/ws/terminal');
  const ws2 = new WebSocket('ws://127.0.0.1:3015/ws/terminal');

  const session1Promise = new Promise((resolve, reject) => {
    let buf1 = '';
    ws1.on('open', () => {
      ws1.send(JSON.stringify({ type: 'init', sessionId: 'sess-1', cols: 80, rows: 24 }));
      ws1.send(JSON.stringify({ type: 'input', sessionId: 'sess-1', data: 'echo session_one_ready\n' }));
    });
    ws1.on('message', (m) => {
      try {
        const p = JSON.parse(m.toString());
        if (p.type === 'output' && p.data) buf1 += p.data;
      } catch {
        buf1 += m.toString();
      }
      if (buf1.includes('session_one_ready')) {
        console.log('✓ Session 1 executed and returned output');
        resolve(true);
      }
    });
    ws1.on('error', reject);
    setTimeout(() => reject(new Error('Session 1 timeout')), 6000);
  });

  const session2Promise = new Promise((resolve, reject) => {
    let buf2 = '';
    ws2.on('open', () => {
      ws2.send(JSON.stringify({ type: 'init', sessionId: 'sess-2', cols: 100, rows: 30 }));
      ws2.send(JSON.stringify({ type: 'input', sessionId: 'sess-2', data: 'echo session_two_ready\n' }));
    });
    ws2.on('message', (m) => {
      try {
        const p = JSON.parse(m.toString());
        if (p.type === 'output' && p.data) buf2 += p.data;
      } catch {
        buf2 += m.toString();
      }
      if (buf2.includes('session_two_ready')) {
        console.log('✓ Session 2 executed and returned output');
        resolve(true);
      }
    });
    ws2.on('error', reject);
    setTimeout(() => reject(new Error('Session 2 timeout')), 6000);
  });

  await Promise.all([session1Promise, session2Promise]);

  // Check terminal map
  assert.equal(terminalService.listTerminals().length, 2);
  console.log('✓ 2 concurrent terminals mapped and independent');

  // 3. Disconnect and Process Cleanup
  console.log('[3/4] Testing disconnect cleanup...');
  ws1.close();
  ws2.close();
  await new Promise((resolve) => setTimeout(resolve, 400));
  assert.equal(terminalService.listTerminals().length, 0);
  console.log('✓ All terminal sessions and PTY processes terminated on disconnect.');

  // 4. Close server
  console.log('[4/4] Shutting down test server...');
  await new Promise((resolve) => server.close(resolve));
  console.log('✓ Server closed.');

  console.log('\n========================================');
  console.log('  ALL PHASE 2 INTEGRATION TESTS PASSED  ');
  console.log('========================================');
  process.exit(0);
}

runPhase2IntegrationTest().catch((err) => {
  console.error('Phase 2 test failed:', err);
  process.exit(1);
});
