import type { Request, Response, NextFunction } from "express";
import type { z } from "zod";

export function validate<T extends z.ZodType>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({ body: req.body, params: req.params, query: req.query });
    if (!result.success) {
      next(result.error);
      return;
    }
    if (result.data.body !== undefined) (req as Request & { body: z.infer<T>["body"] }).body = result.data.body;
    if (result.data.params !== undefined) (req as Request & { params: z.infer<T>["params"] }).params = result.data.params;
    if (result.data.query !== undefined) (req as Request & { query: z.infer<T>["query"] }).query = result.data.query;
    next();
  };
}
