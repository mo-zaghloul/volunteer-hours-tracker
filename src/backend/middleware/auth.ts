import type { Request, RequestHandler } from 'express';
import type { AuthUser, Role } from '@vht/shared';

/** After `requireAuth` / `requireRole`, the caller is available as `req.user`. */
export type AuthedRequest = Request & { user?: AuthUser };

export interface TokenVerifier {
  /** Returns the caller, or throws if the token is invalid or expired. */
  verifyToken(token: string): AuthUser;
}

export function createAuthGuards(tokens: TokenVerifier) {
  const unauthorized = (message: string) => ({ error: 'UNAUTHORIZED', message });

  /** 401 unless the request carries a valid `Authorization: Bearer <token>` header. */
  const requireAuth: RequestHandler = (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      res.status(401).json(unauthorized('Missing or malformed Authorization header'));
      return;
    }
    try {
      (req as AuthedRequest).user = tokens.verifyToken(token);
    } catch {
      res.status(401).json(unauthorized('Invalid or expired token'));
      return;
    }
    next();
  };

  /** 401 if not logged in, 403 if logged in with a role that is not allowed. */
  const requireRole =
    (...allowed: Role[]): RequestHandler =>
    (req, res, next) => {
      requireAuth(req, res, (error?: unknown) => {
        if (error) {
          next(error);
          return;
        }
        const user = (req as AuthedRequest).user;
        if (!user || !allowed.includes(user.role)) {
          res.status(403).json({ error: 'FORBIDDEN', message: 'You are not allowed to do this' });
          return;
        }
        next();
      });
    };

  return { requireAuth, requireRole };
}
