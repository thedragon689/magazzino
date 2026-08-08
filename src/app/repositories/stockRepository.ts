import { eq, and, sql } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { stockLevels, products, productVariants, warehouses } from "../../db/schema";

function variantCondition(productVariantId: string | null) {
  return productVariantId
    ? eq(stockLevels.productVariantId, productVariantId)
    : sql`${stockLevels.productVariantId} IS NULL`;
}

function levelKey(
  warehouseId: string,
  productId: string,
  productVariantId: string | null
) {
  return and(
    eq(stockLevels.warehouseId, warehouseId),
    eq(stockLevels.productId, productId),
    variantCondition(productVariantId)
  );
}

function isUniqueViolation(err: unknown): boolean {
  let current: unknown = err;
  for (let i = 0; i < 4 && current; i++) {
    if (
      typeof current === "object" &&
      current !== null &&
      "code" in current &&
      (current as { code: unknown }).code === "23505"
    ) {
      return true;
    }
    current =
      typeof current === "object" && current !== null && "cause" in current
        ? (current as { cause: unknown }).cause
        : null;
  }
  return false;
}

export function createStockRepository(database: DbOrTx) {
  return {
    async findLevel(warehouseId: string, productId: string, productVariantId: string | null) {
      const [row] = await database
        .select()
        .from(stockLevels)
        .where(levelKey(warehouseId, productId, productVariantId))
        .limit(1);
      return row ?? null;
    },

    /** SELECT … FOR UPDATE — must run inside an open transaction. */
    async findLevelForUpdate(
      warehouseId: string,
      productId: string,
      productVariantId: string | null
    ) {
      const [row] = await database
        .select()
        .from(stockLevels)
        .where(levelKey(warehouseId, productId, productVariantId))
        .limit(1)
        .for("update");
      return row ?? null;
    },

    async findById(id: string) {
      const [row] = await database.select().from(stockLevels).where(eq(stockLevels.id, id)).limit(1);
      return row ?? null;
    },

    async findLevels(filters: {
      companyId: string;
      warehouseId?: string;
      productId?: string;
      productVariantId?: string;
    }) {
      const conditions = [eq(warehouses.companyId, filters.companyId)];
      if (filters.warehouseId) conditions.push(eq(stockLevels.warehouseId, filters.warehouseId));
      if (filters.productId) conditions.push(eq(stockLevels.productId, filters.productId));
      if (filters.productVariantId)
        conditions.push(eq(stockLevels.productVariantId, filters.productVariantId));

      return database
        .select({
          id: stockLevels.id,
          warehouseId: stockLevels.warehouseId,
          productId: stockLevels.productId,
          productVariantId: stockLevels.productVariantId,
          quantity: stockLevels.quantity,
          minQuantity: stockLevels.minQuantity,
          createdAt: stockLevels.createdAt,
          updatedAt: stockLevels.updatedAt,
          warehouseName: warehouses.name,
          productName: products.name,
          productSku: products.sku,
          variantCode: productVariants.variantCode,
        })
        .from(stockLevels)
        .innerJoin(warehouses, eq(stockLevels.warehouseId, warehouses.id))
        .leftJoin(products, eq(stockLevels.productId, products.id))
        .leftJoin(productVariants, eq(stockLevels.productVariantId, productVariants.id))
        .where(and(...conditions));
    },

    async findLowStock(companyId: string, warehouseId?: string) {
      const lowCondition = sql`${stockLevels.quantity}::numeric < ${stockLevels.minQuantity}::numeric`;
      const conditions = warehouseId
        ? and(lowCondition, eq(warehouses.companyId, companyId), eq(stockLevels.warehouseId, warehouseId))
        : and(lowCondition, eq(warehouses.companyId, companyId));
      return database
        .select({
          id: stockLevels.id,
          warehouseId: stockLevels.warehouseId,
          productId: stockLevels.productId,
          productVariantId: stockLevels.productVariantId,
          quantity: stockLevels.quantity,
          minQuantity: stockLevels.minQuantity,
          warehouseName: warehouses.name,
          productName: products.name,
          productSku: products.sku,
          variantCode: productVariants.variantCode,
        })
        .from(stockLevels)
        .innerJoin(warehouses, eq(stockLevels.warehouseId, warehouses.id))
        .leftJoin(products, eq(stockLevels.productId, products.id))
        .leftJoin(productVariants, eq(stockLevels.productVariantId, productVariants.id))
        .where(conditions);
    },

    /**
     * Atomic inbound: FOR UPDATE (if row exists) then quantity = quantity + delta,
     * or INSERT. Retries once on unique violation (concurrent first insert).
     * Call inside a transaction.
     */
    async incrementQuantity(
      warehouseId: string,
      productId: string,
      productVariantId: string | null,
      delta: string,
      minQuantity = "0"
    ) {
      const locked = await this.findLevelForUpdate(warehouseId, productId, productVariantId);
      if (locked) {
        const [updated] = await database
          .update(stockLevels)
          .set({
            quantity: sql`${stockLevels.quantity}::numeric + ${delta}::numeric`,
            updatedAt: new Date(),
          })
          .where(eq(stockLevels.id, locked.id))
          .returning();
        return updated ?? null;
      }

      try {
        const [inserted] = await database
          .insert(stockLevels)
          .values({
            warehouseId,
            productId,
            productVariantId,
            quantity: delta,
            minQuantity,
          })
          .returning();
        return inserted ?? null;
      } catch (err) {
        if (!isUniqueViolation(err)) throw err;
        const again = await this.findLevelForUpdate(warehouseId, productId, productVariantId);
        if (!again) throw err;
        const [updated] = await database
          .update(stockLevels)
          .set({
            quantity: sql`${stockLevels.quantity}::numeric + ${delta}::numeric`,
            updatedAt: new Date(),
          })
          .where(eq(stockLevels.id, again.id))
          .returning();
        return updated ?? null;
      }
    },

    /**
     * Atomic outbound: FOR UPDATE then UPDATE … WHERE quantity >= delta.
     * Returns null if missing row or insufficient stock. Call inside a transaction.
     */
    async decrementQuantity(
      warehouseId: string,
      productId: string,
      productVariantId: string | null,
      delta: string
    ) {
      const locked = await this.findLevelForUpdate(warehouseId, productId, productVariantId);
      if (!locked) return null;

      const [updated] = await database
        .update(stockLevels)
        .set({
          quantity: sql`${stockLevels.quantity}::numeric - ${delta}::numeric`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(stockLevels.id, locked.id),
            sql`${stockLevels.quantity}::numeric >= ${delta}::numeric`
          )
        )
        .returning();
      return updated ?? null;
    },

    /** @deprecated Prefer incrementQuantity / decrementQuantity inside a TX. */
    async setQuantity(
      warehouseId: string,
      productId: string,
      productVariantId: string | null,
      quantity: string,
      minQuantity = "0"
    ) {
      const existing = await this.findLevelForUpdate(warehouseId, productId, productVariantId);
      if (existing) {
        const [updated] = await database
          .update(stockLevels)
          .set({ quantity, minQuantity, updatedAt: new Date() })
          .where(eq(stockLevels.id, existing.id))
          .returning();
        return updated ?? null;
      }
      const [inserted] = await database
        .insert(stockLevels)
        .values({
          warehouseId,
          productId,
          productVariantId,
          quantity,
          minQuantity,
        })
        .returning();
      return inserted ?? null;
    },

    /** @deprecated Prefer incrementQuantity inside a TX. */
    async addQuantity(
      warehouseId: string,
      productId: string,
      productVariantId: string | null,
      delta: string,
      minQuantity = "0"
    ) {
      return this.incrementQuantity(warehouseId, productId, productVariantId, delta, minQuantity);
    },
  };
}

export type StockRepository = ReturnType<typeof createStockRepository>;
