import { z } from "zod";

const unitOfMeasureSchema = z.string().min(1).max(20).default("pz");

const createProductBodySchema = z.object({
  sku: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  unitOfMeasure: unitOfMeasureSchema.optional(),
  hasVariants: z.boolean().optional().default(false),
});

export const createProductSchema = z.object({
  body: createProductBodySchema,
});

export const updateProductSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: createProductBodySchema.partial(),
});

export const productIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const createVariantSchema = z.object({
  params: z.object({ productId: z.string().uuid() }),
  body: z.object({
    variantCode: z.string().min(1).max(100),
    barcode: z.string().max(100).optional().nullable(),
  }),
});

export const updateVariantSchema = z.object({
  params: z.object({ productId: z.string().uuid(), variantId: z.string().uuid() }),
  body: z.object({
    variantCode: z.string().min(1).max(100).optional(),
    barcode: z.string().max(100).optional().nullable(),
  }),
});

export const deleteVariantSchema = z.object({
  params: z.object({ productId: z.string().uuid(), variantId: z.string().uuid() }),
});

export type CreateProductInput = z.infer<typeof createProductSchema>["body"];
export type UpdateProductInput = z.infer<typeof updateProductSchema>["body"];
