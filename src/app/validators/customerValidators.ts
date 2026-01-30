import { z } from "zod";

export const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(255),
    vatNumber: z.string().max(50).optional().nullable(),
    email: z.string().email().max(255).optional().nullable(),
    phone: z.string().max(50).optional().nullable(),
    address: z.string().max(1000).optional().nullable(),
    companyId: z.string().uuid().optional().nullable(),
  }),
});

export const updateCustomerSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: createCustomerSchema.shape.body.partial(),
});

export const customerIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>["body"];
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>["body"];
