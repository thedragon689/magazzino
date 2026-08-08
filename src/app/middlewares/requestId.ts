import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

const HEADER = "x-request-id";

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(HEADER);
  const id =
    incoming && incoming.trim().length > 0 && incoming.trim().length <= 128
      ? incoming.trim()
      : randomUUID();
  req.requestId = id;
  res.setHeader(HEADER, id);
  next();
}
