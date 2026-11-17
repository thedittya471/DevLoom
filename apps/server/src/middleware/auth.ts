import type { IncomingMessage } from 'node:http';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';

export interface AuthenticatedUser {
  id: string;
  name: string;
  username: string;
  email?: string;
  avatarUrl?: string;
  accessToken?: string;
}

const sessions = new Map<string, AuthenticatedUser>();

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const list: Record<string, string> = {};
  if (!cookieHeader) return list;

  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    const name = parts.shift()?.trim();
    if (name) {
      list[name] = decodeURIComponent(parts.join('=').trim());
    }
  });

  return list;
}

export function extractAuthToken(req: Request | IncomingMessage): string | null {
  const authHeader = (req.headers as any)['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookies = parseCookies((req.headers as any)['cookie']);
  if (cookies['auth_token']) {
    return cookies['auth_token'];
  }

  const urlStr = req.url || '';
  if (urlStr.includes('token=')) {
    try {
      const url = new URL(urlStr, 'http://localhost');
      return url.searchParams.get('token');
    } catch {
      // Ignore
    }
  }

  return null;
}

export function createSession(user: AuthenticatedUser): string {
  const token = `gh_sess_${crypto.randomBytes(24).toString('hex')}`;
  sessions.set(token, user);
  return token;
}

export function getSessionUser(token: string): AuthenticatedUser | undefined {
  return sessions.get(token);
}

export function deleteSession(token: string): boolean {
  return sessions.delete(token);
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractAuthToken(req);
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: No token provided' });
    return;
  }

  const user = getSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    return;
  }

  (req as any).user = user;
  (req as any).token = token;
  next();
}

export function authenticateWsConnection(req: IncomingMessage): AuthenticatedUser | null {
  const token = extractAuthToken(req);
  if (!token) {
    if (process.env.REQUIRE_AUTH === 'true') {
      return null;
    }
    return {
      id: 'anonymous-user',
      name: 'Anonymous',
      username: 'anonymous',
    };
  }

  return getSessionUser(token) || {
    id: 'anonymous-user',
    name: 'Anonymous',
    username: 'anonymous',
  };
}
