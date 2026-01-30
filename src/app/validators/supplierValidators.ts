import { z } from "zod";

export const createSupplierSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    vatNumber: z.string().max(50).optional().nullable(),
    email: z.string().email().max(255).optional().nullable(),
    phone: z.string().max(50).optional().nullable(),
    address: z.string().max(1000).optional().nullable(),
    companyId: z.string().uuid().optional().nullable(),
  }),
});

export const updateSupplierSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: createSupplierSchema.shape.body.partial(),
});

export const supplierIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>["body"];
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>["body"];
