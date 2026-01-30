import { eq, and, sql } from "drizzle-orm";
import type { Db } from "../../config/db";
import { stockLevels, products, productVariants, warehouses } from "../../db/schema";
import type { NewStockLevel } from "../../db/schema";

export function createStockRepository(database: Db) {
  return {
    async findLevel(warehouseId: string, productId: string, productVariantId: string | null) {
      const condVariant = productVariantId
        ? eq(stockLevels.productVariantId, productVariantId)
        : sql`${stockLevels.productVariantId} IS NULL`;
      const [row] = await database
        .select()
        .from(stockLevels)
        .where(
          and(
            eq(stockLevels.warehouseId, warehouseId),
            eq(stockLevels.productId, productId),
            condVariant
          )
        )
        .limit(1);
      return row ?? null;
    },

    async findById(id: string) {
      const [row] = await database.select().from(stockLevels).where(eq(stockLevels.id, id)).limit(1);
      return row ?? null;
    },

    async findLevels(filters: {
      warehouseId?: string;
      productId?: string;
      productVariantId?: string;
    }) {
      const conditions = [];
      if (filters.warehouseId) conditions.push(eq(stockLevels.warehouseId, filters.warehouseId));
      if (filters.productId) conditions.push(eq(stockLevels.productId, filters.productId));
      if (filters.productVariantId)
        conditions.push(eq(stockLevels.productVariantId, filters.productVariantId));

      const baseQuery = database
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
        .leftJoin(warehouses, eq(stockLevels.warehouseId, warehouses.id))
        .leftJoin(products, eq(stockLevels.productId, products.id))
        .leftJoin(productVariants, eq(stockLevels.productVariantId, productVariants.id));

      if (conditions.length > 0) {
        return baseQuery.where(and(...conditions));
      }
      return baseQuery;
    },

    async findLowStock(warehouseId?: string) {
      const lowCondition = sql`${stockLevels.quantity}::numeric < ${stockLevels.minQuantity}::numeric`;
      const conditions = warehouseId
        ? and(lowCondition, eq(stockLevels.warehouseId, warehouseId))
        : lowCondition;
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
        .leftJoin(warehouses, eq(stockLevels.warehouseId, warehouses.id))
        .leftJoin(products, eq(stockLevels.productId, products.id))
        .leftJoin(productVariants, eq(stockLevels.productVariantId, productVariants.id))
        .where(conditions);
    },

    async setQuantity(
      warehouseId: string,
      productId: string,
      productVariantId: string | null,
      quantity: string,
      minQuantity = "0"
    ) {
      const existing = await this.findLevel(warehouseId, productId, productVariantId);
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

    async addQuantity(
      warehouseId: string,
      productId: string,
      productVariantId: string | null,
      delta: string,
      minQuantity = "0"
    ) {
      const existing = await this.findLevel(warehouseId, productId, productVariantId);
      const currentQty = existing ? parseFloat(existing.quantity) : 0;
      const newQty = (currentQty + parseFloat(delta)).toString();
      return this.setQuantity(warehouseId, productId, productVariantId, newQty, minQuantity);
    },
  };
}

export type StockRepository = ReturnType<typeof createStockRepository>;
