import type { IncomingMessage } from 'node:http';

export interface AuthenticatedUser {
  id: string;
  name: string;
}

export function authenticateWsConnection(
  req: IncomingMessage
): AuthenticatedUser | null {
  const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
  const token = url.searchParams.get('token') || req.headers['authorization'];

  if (process.env.REQUIRE_AUTH === 'true' && !token) {
    return null;
  }

  return {
    id: 'anonymous-user',
    name: 'Anonymous',
  };
}
