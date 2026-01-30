import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/errors";
import { logger } from "../../utils/logger";
import { ZodError } from "zod";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const body = err instanceof Error & { details?: unknown } ? { message: err.message, details: (err as { details?: unknown }).details } : { message: err.message };
    res.status(err.statusCode).json(body);
    if (err.statusCode >= 500) logger.error("AppError", err);
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      message: "Validazione fallita",
      details: err.flatten().fieldErrors,
    });
    return;
  }
  logger.error("Unhandled error", { message: err.message, stack: err.stack, name: err.name });
  const message = getErrorMessage(err);
  res.status(500).json({ message });
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err !== null && "message" in err) return String((err as { message?: unknown }).message);
  return String(err || "Errore interno del server");
}
