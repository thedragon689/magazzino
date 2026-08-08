import { eq, and, desc } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { movements, products, warehouses } from "../../db/schema";
import type { NewMovement } from "../../db/schema";

export function createMovementRepository(database: DbOrTx) {
  return {
    async findById(id: string) {
      const [row] = await database
        .select()
        .from(movements)
        .where(eq(movements.id, id))
        .limit(1);
      return row ?? null;
    },

    async findRecent(
      limit = 50,
      filters: { companyId: string; warehouseId?: string; productId?: string }
    ) {
      const conditions = [eq(warehouses.companyId, filters.companyId)];
      if (filters.warehouseId) conditions.push(eq(movements.warehouseId, filters.warehouseId));
      if (filters.productId) conditions.push(eq(movements.productId, filters.productId));

      return database
        .select({
          id: movements.id,
          warehouseId: movements.warehouseId,
          productId: movements.productId,
          productVariantId: movements.productVariantId,
          type: movements.type,
          quantity: movements.quantity,
          reason: movements.reason,
          relatedOrderId: movements.relatedOrderId,
          fromWarehouseId: movements.fromWarehouseId,
          toWarehouseId: movements.toWarehouseId,
          createdAt: movements.createdAt,
          createdBy: movements.createdBy,
          warehouseName: warehouses.name,
          productName: products.name,
          productSku: products.sku,
        })
        .from(movements)
        .innerJoin(warehouses, eq(movements.warehouseId, warehouses.id))
        .leftJoin(products, eq(movements.productId, products.id))
        .where(and(...conditions))
        .orderBy(desc(movements.createdAt))
        .limit(limit);
    },

    async create(data: NewMovement) {
      const [inserted] = await database.insert(movements).values(data).returning();
      if (!inserted) throw new Error("Insert movement failed");
      return inserted;
    },
  };
}

export type MovementRepository = ReturnType<typeof createMovementRepository>;
