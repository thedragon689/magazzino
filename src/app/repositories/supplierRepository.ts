import { eq } from "drizzle-orm";
import type { Db } from "../../config/db";
import { suppliers } from "../../db/schema";
import type { NewSupplier } from "../../db/schema";

export function createSupplierRepository(database: Db) {
  return {
    async findById(id: string) {
      const [row] = await database
        .select()
        .from(suppliers)
        .where(eq(suppliers.id, id))
        .limit(1);
      return row ?? null;
    },

    async findAll(companyId?: string | null) {
      if (companyId !== undefined) {
        return database.select().from(suppliers).where(eq(suppliers.companyId, companyId));
      }
      return database.select().from(suppliers);
    },

    async create(data: NewSupplier) {
      const [inserted] = await database.insert(suppliers).values(data).returning();
      if (!inserted) throw new Error("Insert supplier failed");
      return inserted;
    },

    async update(id: string, data: Partial<NewSupplier>) {
      const [updated] = await database
        .update(suppliers)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(suppliers.id, id))
        .returning();
      return updated ?? null;
    },

    async delete(id: string) {
      const [deleted] = await database.delete(suppliers).where(eq(suppliers.id, id)).returning();
      return deleted ?? null;
    },
  };
}

export type SupplierRepository = ReturnType<typeof createSupplierRepository>;
