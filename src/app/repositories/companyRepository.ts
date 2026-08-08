import { eq } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import { companies } from "../../db/schema";
import type { NewCompany } from "../../db/schema";

export function createCompanyRepository(database: DbOrTx) {
  return {
    async findById(id: string) {
      const [row] = await database.select().from(companies).where(eq(companies.id, id)).limit(1);
      return row ?? null;
    },

    async create(data: NewCompany) {
      const [inserted] = await database.insert(companies).values(data).returning();
      if (!inserted) throw new Error("Insert company failed");
      return inserted;
    },
  };
}

export type CompanyRepository = ReturnType<typeof createCompanyRepository>;
