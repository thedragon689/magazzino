import { eq, and, desc } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { warehouses } from "../../db/schema";
import type { NewWarehouse } from "../../db/schema";

export function createWarehouseRepository(database: DbOrTx) {
  return {
    async findById(id: string, companyId: string) {
      const [row] = await database
        .select()
        .from(warehouses)
        .where(and(eq(warehouses.id, id), eq(warehouses.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },

    async findByCode(code: string, companyId: string) {
      const [row] = await database
        .select()
        .from(warehouses)
        .where(and(eq(warehouses.code, code), eq(warehouses.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },

    async findAll(companyId: string) {
      return database
        .select()
        .from(warehouses)
        .where(eq(warehouses.companyId, companyId))
        .orderBy(desc(warehouses.createdAt), desc(warehouses.name));
    },

    async create(data: NewWarehouse) {
      const [inserted] = await database.insert(warehouses).values(data).returning();
      if (!inserted) throw new Error("Insert warehouse failed");
      return inserted;
    },

    async update(id: string, companyId: string, data: Partial<NewWarehouse>) {
      const [updated] = await database
        .update(warehouses)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(warehouses.id, id), eq(warehouses.companyId, companyId)))
        .returning();
      return updated ?? null;
    },

    async delete(id: string, companyId: string) {
      const [deleted] = await database
        .delete(warehouses)
        .where(and(eq(warehouses.id, id), eq(warehouses.companyId, companyId)))
        .returning();
      return deleted ?? null;
    },
  };
}

export type WarehouseRepository = ReturnType<typeof createWarehouseRepository>;
