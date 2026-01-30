import type { Request, Response, NextFunction } from "express";
import type { z } from "zod";

export function validate<T extends z.ZodType>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({ body: req.body, params: req.params, query: req.query });
    if (!result.success) {
      next(result.error);
      return;
    }
    if (result.data.body) (req as Request & { body: z.infer<T>["body"] }).body = result.data.body;
    next();
  };
}
