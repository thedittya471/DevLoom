import type { Request, Response, NextFunction } from 'express';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const windowMs = 60 * 1000;
const maxRequests = 120;
const hits = new Map<string, RateLimitRecord>();

export function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  const record = hits.get(ip);
  if (!record || now > record.resetTime) {
    hits.set(ip, { count: 1, resetTime: now + windowMs });
    return next();
  }

  record.count += 1;
  if (record.count > maxRequests) {
    res.status(429).json({
      error: {
        message: 'Too many requests, please try again later.',
        statusCode: 429,
      },
    });
    return;
  }

  next();
}
