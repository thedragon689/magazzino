import { eq, and } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { customers } from "../../db/schema";
import type { NewCustomer } from "../../db/schema";

export function createCustomerRepository(database: DbOrTx) {
  return {
    async findById(id: string, companyId: string) {
      const [row] = await database
        .select()
        .from(customers)
        .where(and(eq(customers.id, id), eq(customers.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },

    async findAll(companyId: string) {
      return database.select().from(customers).where(eq(customers.companyId, companyId));
    },

    async create(data: NewCustomer) {
      const [inserted] = await database.insert(customers).values(data).returning();
      if (!inserted) throw new Error("Insert customer failed");
      return inserted;
    },

    async update(id: string, companyId: string, data: Partial<NewCustomer>) {
      const [updated] = await database
        .update(customers)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(customers.id, id), eq(customers.companyId, companyId)))
        .returning();
      return updated ?? null;
    },

    async delete(id: string, companyId: string) {
      const [deleted] = await database
        .delete(customers)
        .where(and(eq(customers.id, id), eq(customers.companyId, companyId)))
        .returning();
      return deleted ?? null;
    },
  };
}

export type CustomerRepository = ReturnType<typeof createCustomerRepository>;
