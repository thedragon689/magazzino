import { eq, and } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { suppliers } from "../../db/schema";
import type { NewSupplier } from "../../db/schema";

export function createSupplierRepository(database: DbOrTx) {
  return {
    async findById(id: string, companyId: string) {
      const [row] = await database
        .select()
        .from(suppliers)
        .where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },

    async findAll(companyId: string) {
      return database.select().from(suppliers).where(eq(suppliers.companyId, companyId));
    },

    async create(data: NewSupplier) {
      const [inserted] = await database.insert(suppliers).values(data).returning();
      if (!inserted) throw new Error("Insert supplier failed");
      return inserted;
    },

    async update(id: string, companyId: string, data: Partial<NewSupplier>) {
      const [updated] = await database
        .update(suppliers)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId)))
        .returning();
      return updated ?? null;
    },

    async delete(id: string, companyId: string) {
      const [deleted] = await database
        .delete(suppliers)
        .where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId)))
        .returning();
      return deleted ?? null;
    },
  };
}

export type SupplierRepository = ReturnType<typeof createSupplierRepository>;
