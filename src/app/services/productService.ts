import type { ProductRepository } from "../repositories/productRepository";
import { NotFoundError, ConflictError } from "../utils/errors";
import type { CreateProductInput, UpdateProductInput } from "../validators/productValidators";

export function createProductService(productRepo: ProductRepository) {
  return {
    async list(companyId: string) {
      return productRepo.findAll(companyId);
    },
    async getById(id: string, companyId: string) {
      const product = await productRepo.findById(id, companyId);
      if (!product) throw new NotFoundError("Prodotto", id);
      const variants = await productRepo.findVariantsByProductId(id);
      return { ...product, variants };
    },
    async create(input: CreateProductInput, companyId: string) {
      const existing = await productRepo.findBySku(input.sku, companyId);
      if (existing) throw new ConflictError("SKU già esistente per questa azienda");
      return productRepo.create({
        sku: input.sku,
        name: input.name,
        description: input.description ?? null,
        category: input.category ?? null,
        unitOfMeasure: input.unitOfMeasure ?? "pz",
        hasVariants: input.hasVariants ?? false,
        companyId,
      });
    },
    async update(id: string, input: UpdateProductInput, companyId: string) {
      const product = await productRepo.findById(id, companyId);
      if (!product) throw new NotFoundError("Prodotto", id);
      if (input.sku !== undefined) {
        const existing = await productRepo.findBySku(input.sku, companyId);
        if (existing && existing.id !== id) throw new ConflictError("SKU già esistente");
      }
      const updated = await productRepo.update(id, companyId, {
        sku: input.sku,
        name: input.name,
        description: input.description,
        category: input.category,
        unitOfMeasure: input.unitOfMeasure,
        hasVariants: input.hasVariants,
      });
      if (!updated) throw new NotFoundError("Prodotto", id);
      return updated;
    },
    async delete(id: string, companyId: string) {
      const product = await productRepo.findById(id, companyId);
      if (!product) throw new NotFoundError("Prodotto", id);
      await productRepo.delete(id, companyId);
      return { deleted: true };
    },
    async createVariant(
      productId: string,
      variantCode: string,
      barcode: string | null | undefined,
      companyId: string
    ) {
      const product = await productRepo.findById(productId, companyId);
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
      data: { variantCode?: string; barcode?: string | null },
      companyId: string
    ) {
      const product = await productRepo.findById(productId, companyId);
      if (!product) throw new NotFoundError("Prodotto", productId);
      const variant = await productRepo.findVariantById(variantId);
      if (!variant || variant.productId !== productId) throw new NotFoundError("Variante", variantId);
      const updated = await productRepo.updateVariant(variantId, data);
      if (!updated) throw new NotFoundError("Variante", variantId);
      return updated;
    },
    async deleteVariant(productId: string, variantId: string, companyId: string) {
      const product = await productRepo.findById(productId, companyId);
      if (!product) throw new NotFoundError("Prodotto", productId);
      const variant = await productRepo.findVariantById(variantId);
      if (!variant || variant.productId !== productId) throw new NotFoundError("Variante", variantId);
      await productRepo.deleteVariant(variantId);
      return { deleted: true };
    },
  };
}

export type ProductService = ReturnType<typeof createProductService>;
