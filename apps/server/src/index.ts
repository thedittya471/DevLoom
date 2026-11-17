import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { config } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authenticateWsConnection } from './middleware/auth.js';
import { rateLimiter } from './middleware/rateLimiter.js';
import { handleTerminalConnection } from './ws/terminalHandler.js';
import { terminalService } from './services/terminalService.js';
import { gitRouter } from './routes/git.js';
import { authRouter } from './routes/auth.js';
import { aiRouter } from './routes/ai.js';

const app = express();

app.use(rateLimiter);
app.use(
  cors({
    origin: config.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

const healthResponse = (_req: express.Request, res: express.Response) => {
  res.json({
    ok: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
};

const serverLogs: Array<{ timestamp: string; level: 'info' | 'warn' | 'error'; message: string }> = [
  { timestamp: new Date().toISOString(), level: 'info', message: 'WebCodeEditor server initialized' },
];

app.get('/health', healthResponse);
app.get('/api/health', healthResponse);

app.get('/api/output', (_req, res) => {
  res.json({ logs: serverLogs });
});

app.get('/api/problems', (_req, res) => {
  res.json({ problems: [] });
});

app.use('/api/git', gitRouter);
app.use('/api/auth', authRouter);
app.use('/api/ai', aiRouter);

app.use(errorHandler);

const server = http.createServer(app);

const generalWss = new WebSocketServer({ noServer: true });
const terminalWss = new WebSocketServer({ noServer: true });

interface AliveWebSocket extends WebSocket {
  isAlive?: boolean;
}

generalWss.on('connection', (ws: AliveWebSocket, req) => {
  const user = authenticateWsConnection(req);
  if (!user) {
    ws.close(4001, 'Unauthorized');
    return;
  }

  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (data) => {
    try {
      const parsed = JSON.parse(data.toString());
      if (parsed.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
      }
    } catch {
      // Non-JSON or raw payload
    }
  });

  ws.send(
    JSON.stringify({
      type: 'connected',
      message: 'WebSocket connection established',
      timestamp: Date.now(),
    })
  );
});

terminalWss.on('connection', (ws: WebSocket, req) => {
  const user = authenticateWsConnection(req);
  if (!user) {
    ws.close(4001, 'Unauthorized');
    return;
  }
  handleTerminalConnection(ws, req);
});

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/ws/terminal' || pathname.startsWith('/ws/terminal/')) {
    terminalWss.handleUpgrade(request, socket, head, (ws) => {
      terminalWss.emit('connection', ws, request);
    });
  } else if (pathname === config.WS_PATH || pathname === '/ws') {
    generalWss.handleUpgrade(request, socket, head, (ws) => {
      generalWss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

const keepAliveInterval = setInterval(() => {
  generalWss.clients.forEach((client) => {
    const aliveClient = client as AliveWebSocket;
    if (aliveClient.isAlive === false) {
      aliveClient.terminate();
      return;
    }
    aliveClient.isAlive = false;
    aliveClient.ping();
  });
}, 30000);

const shutdown = (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  clearInterval(keepAliveInterval);

  terminalService.killAll();

  generalWss.clients.forEach((client) => {
    client.close(1001, 'Server shutting down');
  });
  terminalWss.clients.forEach((client) => {
    client.close(1001, 'Server shutting down');
  });

  generalWss.close(() => {
    terminalWss.close(() => {
      server.close(() => {
        console.log('HTTP and WebSocket server stopped.');
        process.exit(0);
      });
    });
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 5000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

server.listen(config.PORT, () => {
  console.log(`Server listening on port ${config.PORT}`);
  console.log(`General WS ready at ws://localhost:${config.PORT}${config.WS_PATH}`);
  console.log(`Terminal WS ready at ws://localhost:${config.PORT}/ws/terminal`);
});

export { app, server, generalWss, terminalWss, terminalService };
