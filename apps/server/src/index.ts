import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { config } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authenticateWsConnection } from './middleware/auth.js';
import { rateLimiter } from './middleware/rateLimiter.js';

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

app.get('/health', healthResponse);
app.get('/api/health', healthResponse);

app.use(errorHandler);

const server = http.createServer(app);

const wss = new WebSocketServer({
  server,
  path: config.WS_PATH,
});

interface AliveWebSocket extends WebSocket {
  isAlive?: boolean;
}

wss.on('connection', (ws: AliveWebSocket, req) => {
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

const keepAliveInterval = setInterval(() => {
  wss.clients.forEach((client) => {
    const aliveClient = client as AliveWebSocket;
    if (aliveClient.isAlive === false) {
      aliveClient.terminate();
      return;
    }
    aliveClient.isAlive = false;
    aliveClient.ping();
  });
}, 30000);

wss.on('close', () => {
  clearInterval(keepAliveInterval);
});

const shutdown = (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  clearInterval(keepAliveInterval);

  wss.clients.forEach((client) => {
    client.close(1001, 'Server shutting down');
  });

  wss.close(() => {
    server.close(() => {
      console.log('HTTP and WebSocket server stopped.');
      process.exit(0);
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
  console.log(`WebSocket endpoint ready at ws://localhost:${config.PORT}${config.WS_PATH}`);
});

export { app, server, wss };
