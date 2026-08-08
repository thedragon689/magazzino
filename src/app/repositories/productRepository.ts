import { eq, and, desc } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { products, productVariants } from "../../db/schema";
import type { NewProduct, NewProductVariant } from "../../db/schema";

export function createProductRepository(database: DbOrTx) {
  return {
    async findById(id: string, companyId: string) {
      const [row] = await database
        .select()
        .from(products)
        .where(and(eq(products.id, id), eq(products.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },
    async findBySku(sku: string, companyId: string) {
      const [row] = await database
        .select()
        .from(products)
        .where(and(eq(products.sku, sku), eq(products.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },
    async findAll(companyId: string) {
      return database.select().from(products).where(eq(products.companyId, companyId));
    },
    async create(data: NewProduct) {
      const [inserted] = await database.insert(products).values(data).returning();
      if (!inserted) throw new Error("Insert product failed");
      return inserted;
    },
    async update(id: string, companyId: string, data: Partial<NewProduct>) {
      const [updated] = await database
        .update(products)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(products.id, id), eq(products.companyId, companyId)))
        .returning();
      return updated ?? null;
    },
    async delete(id: string, companyId: string) {
      const [deleted] = await database
        .delete(products)
        .where(and(eq(products.id, id), eq(products.companyId, companyId)))
        .returning();
      return deleted ?? null;
    },
    async findVariantById(variantId: string) {
      const [row] = await database
        .select()
        .from(productVariants)
        .where(eq(productVariants.id, variantId))
        .limit(1);
      return row ?? null;
    },
    async findVariantsByProductId(productId: string) {
      return database
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, productId))
        .orderBy(desc(productVariants.createdAt));
    },
    async createVariant(data: NewProductVariant) {
      const [inserted] = await database.insert(productVariants).values(data).returning();
      if (!inserted) throw new Error("Insert variant failed");
      return inserted;
    },
    async updateVariant(variantId: string, data: Partial<NewProductVariant>) {
      const [updated] = await database
        .update(productVariants)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(productVariants.id, variantId))
        .returning();
      return updated ?? null;
    },
    async deleteVariant(variantId: string) {
      const [deleted] = await database
        .delete(productVariants)
        .where(eq(productVariants.id, variantId))
        .returning();
      return deleted ?? null;
    },
  };
}

export type ProductRepository = ReturnType<typeof createProductRepository>;
