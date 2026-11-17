import assert from 'node:assert/strict';
import WebSocket from 'ws';

async function testTerminal() {
  process.env.PORT = '3011';
  process.env.WS_PATH = '/ws';

  console.log('--- Starting Terminal PTY & WebSocket Test ---');
  const { server, terminalService } = await import('../../dist/index.js');

  await new Promise((resolve) => setTimeout(resolve, 250));

  // 1. Raw Terminal Test (wscat style)
  console.log('[1/3] Testing raw WebSocket terminal streaming...');
  const rawWs = new WebSocket('ws://127.0.0.1:3011/ws/terminal');

  const rawPromise = new Promise((resolve, reject) => {
    let outputBuffer = '';

    rawWs.on('open', () => {
      console.log('✓ Raw terminal WS opened, sending: echo raw_terminal_ok');
      rawWs.send('echo raw_terminal_ok\n');
    });

    rawWs.on('message', (data) => {
      outputBuffer += data.toString();
      if (outputBuffer.includes('raw_terminal_ok')) {
        console.log('✓ Received expected raw PTY output');
        rawWs.close();
        resolve(true);
      }
    });

    rawWs.on('error', reject);
    setTimeout(() => reject(new Error(`Timeout waiting for raw terminal output: ${outputBuffer}`)), 5000);
  });

  await rawPromise;

  // 2. Structured JSON Terminal Test (Web frontend style)
  console.log('[2/3] Testing structured TerminalMessage protocol...');
  const jsonWs = new WebSocket('ws://127.0.0.1:3011/ws/terminal');

  const jsonPromise = new Promise((resolve, reject) => {
    let receivedOutput = '';
    const sessionId = 'test-suite-session';

    jsonWs.on('open', () => {
      console.log('✓ JSON terminal WS opened, sending init');
      jsonWs.send(JSON.stringify({ type: 'init', sessionId, cols: 80, rows: 24 }));
      jsonWs.send(JSON.stringify({ type: 'input', sessionId, data: 'echo json_terminal_ok\n' }));
      jsonWs.send(JSON.stringify({ type: 'resize', sessionId, cols: 120, rows: 40 }));
    });

    jsonWs.on('message', (msg) => {
      try {
        const parsed = JSON.parse(msg.toString());
        if (parsed.type === 'output' && parsed.data) {
          receivedOutput += parsed.data;
          if (receivedOutput.includes('json_terminal_ok')) {
            console.log('✓ Received expected structured output');
            // Check resize
            const term = terminalService.getTerminal(sessionId);
            assert.equal(term?.session.cols, 120);
            assert.equal(term?.session.rows, 40);
            console.log('✓ Terminal resize verified (120x40)');
            jsonWs.close();
            resolve(true);
          }
        }
      } catch {
        // Ignored
      }
    });

    jsonWs.on('error', reject);
    setTimeout(() => reject(new Error(`Timeout waiting for JSON terminal output: ${receivedOutput}`)), 5000);
  });

  await jsonPromise;

  // 3. Process Cleanup Test
  console.log('[3/3] Testing PTY cleanup on disconnect...');
  await new Promise((resolve) => setTimeout(resolve, 300));
  const activeCount = terminalService.listTerminals().length;
  console.log(`Active terminals remaining: ${activeCount}`);
  assert.equal(activeCount, 0);
  console.log('✓ Disconnected terminals successfully destroyed');

  server.close();
  console.log('\n==================================');
  console.log('  COMMIT 18 VERIFICATION PASSED   ');
  console.log('==================================');
  process.exit(0);
}

testTerminal().catch((err) => {
  console.error('Terminal test failed:', err);
  process.exit(1);
});
