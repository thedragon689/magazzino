import { z } from "zod";

export const stockQuerySchema = z.object({
  query: z.object({
    warehouseId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    productVariantId: z.string().uuid().optional(),
  }),
});

export type StockQueryInput = z.infer<typeof stockQuerySchema>["query"];
