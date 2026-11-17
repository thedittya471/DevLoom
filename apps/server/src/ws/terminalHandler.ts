import type { IncomingMessage } from 'node:http';
import { WebSocket } from 'ws';
import { terminalService, type TerminalInstance } from '../services/terminalService.js';
import type { TerminalMessage } from '@web-code-editor/shared';

export function handleTerminalConnection(ws: WebSocket, req: IncomingMessage): void {
  const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
  const requestedSessionId = url.searchParams.get('sessionId') || undefined;
  const cols = Number(url.searchParams.get('cols')) || 80;
  const rows = Number(url.searchParams.get('rows')) || 24;
  const cwd = url.searchParams.get('cwd') || undefined;
  const shell = url.searchParams.get('shell') || undefined;

  let isJsonMode = false;
  let activeSessionId: string | undefined = requestedSessionId;
  let currentInstance: TerminalInstance | undefined = requestedSessionId
    ? terminalService.getTerminal(requestedSessionId)
    : undefined;

  if (!currentInstance) {
    currentInstance = terminalService.createTerminal({
      sessionId: requestedSessionId,
      cols,
      rows,
      cwd,
      shell,
    });
  }

  let dataDisposable: { dispose: () => void } | null = null;

  const bindTerminal = (target: TerminalInstance) => {
    if (dataDisposable) {
      dataDisposable.dispose();
    }
    currentInstance = target;
    activeSessionId = target.session.id;

    dataDisposable = target.ptyProcess.onData((data: string) => {
      if (ws.readyState === WebSocket.OPEN) {
        if (isJsonMode) {
          const msg: TerminalMessage = {
            type: 'output',
            sessionId: target.session.id,
            data,
          };
          ws.send(JSON.stringify(msg));
        } else {
          ws.send(data);
        }
      }
    });
  };

  bindTerminal(currentInstance);

  ws.on('message', (raw) => {
    const rawStr = raw.toString();

    try {
      const parsed = JSON.parse(rawStr) as TerminalMessage;
      if (parsed && typeof parsed.type === 'string') {
        isJsonMode = true;

        if (parsed.type === 'init') {
          const targetId = parsed.sessionId || activeSessionId;
          let target = targetId ? terminalService.getTerminal(targetId) : undefined;
          if (currentInstance && currentInstance.session.id !== targetId) {
            terminalService.killTerminal(currentInstance.session.id);
          }
          if (!target) {
            target = terminalService.createTerminal({
              sessionId: targetId,
              cols: parsed.cols || cols,
              rows: parsed.rows || rows,
              cwd,
              shell,
            });
          }
          bindTerminal(target);
          ws.send(
            JSON.stringify({
              type: 'init',
              sessionId: target.session.id,
              data: `Terminal session ${target.session.id} ready\r\n`,
            } as TerminalMessage)
          );
        } else if (parsed.type === 'input' && parsed.data !== undefined) {
          terminalService.writeTerminal(parsed.sessionId || activeSessionId!, parsed.data);
        } else if (parsed.type === 'resize' && parsed.cols && parsed.rows) {
          terminalService.resizeTerminal(
            parsed.sessionId || activeSessionId!,
            parsed.cols,
            parsed.rows
          );
        }
        return;
      }
    } catch {
      // Raw string input
    }

    // Direct raw input
    if (activeSessionId) {
      terminalService.writeTerminal(activeSessionId, rawStr);
    }
  });

  const cleanup = () => {
    if (dataDisposable) {
      dataDisposable.dispose();
      dataDisposable = null;
    }
    if (activeSessionId) {
      terminalService.killTerminal(activeSessionId);
    }
  };

  ws.on('close', cleanup);
  ws.on('error', cleanup);
}
