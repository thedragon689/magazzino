import { z } from "zod";

export const createWarehouseSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    code: z.string().min(1).max(50),
    address: z.string().max(1000).optional().nullable(),
    companyId: z.string().uuid().optional().nullable(),
  }),
});

export const updateWarehouseSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: createWarehouseSchema.shape.body.partial(),
});

export const warehouseIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>["body"];
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>["body"];
