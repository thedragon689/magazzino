import { eq } from "drizzle-orm";
import type { Db } from "../../config/db";
import { users } from "../../db/schema";
import type { NewUser } from "../../db/schema";

export function createUserRepository(database: Db) {
  return {
    async findByEmail(email: string) {
      const [row] = await database.select().from(users).where(eq(users.email, email)).limit(1);
      return row ?? null;
    },
    async findById(id: string) {
      const [row] = await database.select().from(users).where(eq(users.id, id)).limit(1);
      return row ?? null;
    },
    async create(data: NewUser) {
      const [inserted] = await database.insert(users).values(data).returning();
      if (!inserted) throw new Error("Insert user failed");
      return inserted;
    },
    async updatePassword(id: string, passwordHash: string) {
      const [updated] = await database
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();
      return updated ?? null;
    },
  };
}

export type UserRepository = ReturnType<typeof createUserRepository>;
