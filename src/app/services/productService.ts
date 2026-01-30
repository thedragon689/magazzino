import type { ProductRepository } from "../repositories/productRepository";
import { NotFoundError, ConflictError } from "../utils/errors";
import type { CreateProductInput, UpdateProductInput } from "../validators/productValidators";

export function createProductService(productRepo: ProductRepository) {
  return {
    async list(companyId?: string | null) {
      return productRepo.findAll(companyId);
    },
    async getById(id: string) {
      const product = await productRepo.findById(id);
      if (!product) throw new NotFoundError("Prodotto", id);
      const variants = await productRepo.findVariantsByProductId(id);
      return { ...product, variants };
    },
    async create(input: CreateProductInput, companyId?: string | null) {
      const existing = await productRepo.findBySku(input.sku, companyId ?? null);
      if (existing) throw new ConflictError("SKU già esistente per questa azienda");
      return productRepo.create({
        sku: input.sku,
        name: input.name,
        description: input.description ?? null,
        category: input.category ?? null,
        unitOfMeasure: input.unitOfMeasure ?? "pz",
        hasVariants: input.hasVariants ?? false,
        companyId: input.companyId ?? companyId ?? null,
      });
    },
    async update(id: string, input: UpdateProductInput) {
      const product = await productRepo.findById(id);
      if (!product) throw new NotFoundError("Prodotto", id);
      if (input.sku !== undefined) {
        const existing = await productRepo.findBySku(input.sku, product.companyId);
        if (existing && existing.id !== id) throw new ConflictError("SKU già esistente");
      }
      const updated = await productRepo.update(id, {
        ...input,
        companyId: input.companyId ?? product.companyId,
      });
      if (!updated) throw new NotFoundError("Prodotto", id);
      return updated;
    },
    async delete(id: string) {
      const product = await productRepo.findById(id);
      if (!product) throw new NotFoundError("Prodotto", id);
      await productRepo.delete(id);
      return { deleted: true };
    },
    async createVariant(productId: string, variantCode: string, barcode?: string | null) {
      const product = await productRepo.findById(productId);
      if (!product) throw new NotFoundError("Prodotto", productId);
      return productRepo.createVariant({
        productId,
        variantCode,
        barcode: barcode ?? null,
      });
    },
    async updateVariant(
      productId: string,
      variantId: string,
      data: { variantCode?: string; barcode?: string | null }
    ) {
      const variant = await productRepo.findVariantById(variantId);
      if (!variant || variant.productId !== productId) throw new NotFoundError("Variante", variantId);
      const updated = await productRepo.updateVariant(variantId, data);
      if (!updated) throw new NotFoundError("Variante", variantId);
      return updated;
    },
    async deleteVariant(productId: string, variantId: string) {
      const variant = await productRepo.findVariantById(variantId);
      if (!variant || variant.productId !== productId) throw new NotFoundError("Variante", variantId);
      await productRepo.deleteVariant(variantId);
      return { deleted: true };
    },
  };
}

export type ProductService = ReturnType<typeof createProductService>;
