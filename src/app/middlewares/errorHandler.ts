import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { logger } from "../../utils/logger";
import { ZodError } from "zod";
import { isProd } from "../../config/env";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = req.requestId;
  if (err instanceof AppError) {
    const details = (err as { details?: unknown }).details;
    const body =
      details !== undefined
        ? { message: err.message, details, requestId }
        : { message: err.message, requestId };
    res.status(err.statusCode).json(body);
    if (err.statusCode >= 500) logger.error("AppError", { message: err.message, requestId });
    return;
  }
  if (err instanceof ZodError) {
    const messages = err.issues.map((i) => i.message).filter(Boolean);
    res.status(400).json({
      message: messages[0] ?? "Validazione fallita",
      details: err.flatten().fieldErrors,
      requestId,
    });
    return;
  }
  logger.error("Unhandled error", {
    message: err.message,
    stack: err.stack,
    name: err.name,
    requestId,
  });
  const message = isProd ? "Errore interno del server" : getErrorMessage(err);
  res.status(500).json({ message, requestId });
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err !== null && "message" in err) {
    return String((err as { message?: unknown }).message);
  }
  return String(err || "Errore interno del server");
}
