import { eq, and } from "drizzle-orm";
import type { Db } from "../../config/db";
import { warehouses } from "../../db/schema";
import type { NewWarehouse } from "../../db/schema";

export function createWarehouseRepository(database: Db) {
  return {
    async findById(id: string) {
      const [row] = await database
        .select()
        .from(warehouses)
        .where(eq(warehouses.id, id))
        .limit(1);
      return row ?? null;
    },

    async findByCode(code: string, companyId: string | null) {
      const [row] = await database
        .select()
        .from(warehouses)
        .where(and(eq(warehouses.code, code), eq(warehouses.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },

    async findAll(companyId?: string | null) {
      if (companyId !== undefined) {
        return database.select().from(warehouses).where(eq(warehouses.companyId, companyId));
      }
      return database.select().from(warehouses);
    },

    async create(data: NewWarehouse) {
      const [inserted] = await database.insert(warehouses).values(data).returning();
      if (!inserted) throw new Error("Insert warehouse failed");
      return inserted;
    },

    async update(id: string, data: Partial<NewWarehouse>) {
      const [updated] = await database
        .update(warehouses)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(warehouses.id, id))
        .returning();
      return updated ?? null;
    },

    async delete(id: string) {
      const [deleted] = await database.delete(warehouses).where(eq(warehouses.id, id)).returning();
      return deleted ?? null;
    },
  };
}

export type WarehouseRepository = ReturnType<typeof createWarehouseRepository>;
