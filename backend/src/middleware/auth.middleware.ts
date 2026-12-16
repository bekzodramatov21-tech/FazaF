import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fazaf-dev-secret-change-in-prod';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      userId?: string;
    }
  }
}

export function attachUserMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as {
          sub?: string;
          email?: string;
          name?: string;
          avatar?: string;
        };
        if (decoded.sub || decoded.email) {
          const id = decoded.sub || `user-${decoded.email}`;
          req.user = {
            id,
            email: decoded.email || '',
            name: decoded.name || 'Talaba',
            avatar: decoded.avatar,
          };
          req.userId = id;
        }
      } catch {
        // invalid or expired token -> fallback
      }
    }
  }
  if (!req.userId) {
    req.userId =
      (req.query.userId as string) ||
      (req.body && typeof req.body === 'object' ? (req.body.userId as string) : undefined) ||
      'demo-student';
  }
  next();
}
