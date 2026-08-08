import type { Request, Response, NextFunction } from "express";
import { verifyToken, type JwtPayload } from "../../utils/jwt";
import { UnauthorizedError, ForbiddenError } from "../utils/errors";

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

const BEARER_PREFIX = "Bearer ";

export function authMiddleware(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith(BEARER_PREFIX)) {
    next(new UnauthorizedError("Token mancante o non valido"));
    return;
  }
  const token = header.slice(BEARER_PREFIX.length);
  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch {
    next(new UnauthorizedError("Token scaduto o non valido"));
  }
}

export type AllowedRole = "ADMIN" | "OPERATOR" | "WAREHOUSE" | "VIEWER";

export function requireRoles(...roles: AllowedRole[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Autenticazione richiesta"));
      return;
    }
    if (!roles.includes(req.user.role as AllowedRole)) {
      next(new ForbiddenError("Ruolo insufficiente"));
      return;
    }
    next();
  };
}
