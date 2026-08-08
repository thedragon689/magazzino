import { z } from "zod";

const movementTypeSchema = z.enum(["IN", "OUT", "TRANSFER"]);
const movementReasonSchema = z.enum([
  "PURCHASE",
  "SALE",
  "ADJUSTMENT",
  "WASTE",
  "TRANSFER",
  "RETURN",
  "OTHER",
]);

export const createMovementSchema = z
  .object({
    body: z.object({
      warehouseId: z.string().uuid(),
      productId: z.string().uuid(),
      productVariantId: z.string().uuid().optional().nullable(),
      type: movementTypeSchema,
      quantity: z.number().positive("Quantità deve essere positiva"),
      reason: movementReasonSchema,
      relatedOrderId: z.string().uuid().optional().nullable(),
      fromWarehouseId: z.string().uuid().optional().nullable(),
      toWarehouseId: z.string().uuid().optional().nullable(),
    }),
  })
  .refine(
    (data) => {
      if (data.body.type === "TRANSFER") {
        return data.body.fromWarehouseId && data.body.toWarehouseId;
      }
      return true;
    },
    { message: "TRANSFER richiede fromWarehouseId e toWarehouseId", path: ["body"] }
  );

export const movementIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type CreateMovementInput = z.infer<typeof createMovementSchema>["body"];
