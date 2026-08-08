import { z } from "zod";

const orderTypeSchema = z.enum(["PURCHASE", "SALE"]);

/** Full lifecycle statuses (read / filter). */
export const orderStatusSchema = z.enum([
  "DRAFT",
  "CONFIRMED",
  "PARTIALLY_FULFILLED",
  "FULFILLED",
  "CANCELLED",
]);

/** Safe transitions via PUT while order is DRAFT — never FULFILLED. */
const updateOrderStatusSchema = z.enum(["CONFIRMED", "CANCELLED"]);

const orderItemSchema = z.object({
  productId: z.string().uuid(),
  productVariantId: z.string().uuid().optional().nullable(),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative().optional().nullable(),
});

export const createOrderSchema = z.object({
  body: z.object({
    type: orderTypeSchema,
    supplierId: z.string().uuid().optional().nullable(),
    customerId: z.string().uuid().optional().nullable(),
    items: z.array(orderItemSchema).min(1, "Almeno una riga ordine"),
  }),
});

export const updateOrderSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: updateOrderStatusSchema.optional(),
    supplierId: z.string().uuid().optional().nullable(),
    customerId: z.string().uuid().optional().nullable(),
    items: z.array(orderItemSchema).optional(),
  }),
});

export const orderIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const fulfillOrderSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    warehouseId: z.string().uuid(),
  }),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>["body"];
