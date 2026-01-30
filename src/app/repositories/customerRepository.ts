import { eq } from "drizzle-orm";
import type { Db } from "../../config/db";
import { customers } from "../../db/schema";
import type { NewCustomer } from "../../db/schema";

export function createCustomerRepository(database: Db) {
  return {
    async findById(id: string) {
      const [row] = await database
        .select()
        .from(customers)
        .where(eq(customers.id, id))
        .limit(1);
      return row ?? null;
    },

    async findAll(companyId?: string | null) {
      if (companyId !== undefined) {
        return database.select().from(customers).where(eq(customers.companyId, companyId));
      }
      return database.select().from(customers);
    },

    async create(data: NewCustomer) {
      const [inserted] = await database.insert(customers).values(data).returning();
      if (!inserted) throw new Error("Insert customer failed");
      return inserted;
    },

    async update(id: string, data: Partial<NewCustomer>) {
      const [updated] = await database
        .update(customers)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(customers.id, id))
        .returning();
      return updated ?? null;
    },

    async delete(id: string) {
      const [deleted] = await database.delete(customers).where(eq(customers.id, id)).returning();
      return deleted ?? null;
    },
  };
}

export type CustomerRepository = ReturnType<typeof createCustomerRepository>;
