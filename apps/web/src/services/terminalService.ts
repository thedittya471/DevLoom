import type { TerminalMessage } from '@web-code-editor/shared';

export interface TerminalConnection {
  send: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  close: () => void;
}

export function getTerminalWsUrl(sessionId: string, cols = 80, rows = 24): string {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const protocol = isHttps ? 'wss:' : 'ws:';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const port = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SERVER_PORT || '3001';

  return `${protocol}//${hostname}:${port}/ws/terminal?sessionId=${encodeURIComponent(sessionId)}&cols=${cols}&rows=${rows}`;
}

export function connectTerminal(
  sessionId: string,
  callbacks: {
    onData: (data: string) => void;
    onStatusChange?: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void;
  }
): TerminalConnection {
  const wsUrl = getTerminalWsUrl(sessionId);
  callbacks.onStatusChange?.('connecting');

  let socket: WebSocket | null = null;
  let isClosed = false;

  try {
    socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      if (isClosed) {
        socket?.close();
        return;
      }
      callbacks.onStatusChange?.('connected');
      socket?.send(
        JSON.stringify({
          type: 'init',
          sessionId,
        } as TerminalMessage)
      );
    };

    socket.onmessage = (event) => {
      try {
        const raw = event.data.toString();
        const parsed = JSON.parse(raw) as TerminalMessage;
        if (parsed.type === 'output' && parsed.data !== undefined) {
          callbacks.onData(parsed.data);
          return;
        }
      } catch {
        // Fallback for raw text streaming
      }
      callbacks.onData(event.data.toString());
    };

    socket.onerror = () => {
      callbacks.onStatusChange?.('error');
      callbacks.onData(
        '\r\n\x1b[33m[Terminal] Backend connection failed. Ensure server is running on :3001 (npm run dev:server).\x1b[0m\r\n'
      );
    };

    socket.onclose = () => {
      callbacks.onStatusChange?.('disconnected');
    };
  } catch (err) {
    callbacks.onStatusChange?.('error');
    callbacks.onData(`\r\n\x1b[31m[Terminal Error] ${String(err)}\x1b[0m\r\n`);
  }

  return {
    send: (data: string) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        const msg: TerminalMessage = {
          type: 'input',
          sessionId,
          data,
        };
        socket.send(JSON.stringify(msg));
      }
    },
    resize: (cols: number, rows: number) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        const msg: TerminalMessage = {
          type: 'resize',
          sessionId,
          cols,
          rows,
        };
        socket.send(JSON.stringify(msg));
      }
    },
    close: () => {
      isClosed = true;
      if (socket) {
        socket.close();
        socket = null;
      }
    },
  };
}
