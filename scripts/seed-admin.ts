/**
 * Script per creare il primo utente ADMIN.
 * Esegui: npx ts-node scripts/seed-admin.ts
 * Oppure dopo build: node dist/scripts/seed-admin.js
 * Imposta EMAIL e PASSWORD in env o modifica sotto.
 */
import "dotenv/config";
import { db, closeDb } from "../src/config/db";
import { users } from "../src/db/schema";
import { hashPassword } from "../src/utils/password";
import { eq } from "drizzle-orm";

const EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@gestionale.local";
const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Admin123!";

async function main() {
  const existing = await db.select().from(users).where(eq(users.email, EMAIL)).limit(1);
  if (existing.length > 0) {
    console.log("Utente già presente:", EMAIL);
    await closeDb();
    process.exit(0);
    return;
  }
  const passwordHash = await hashPassword(PASSWORD);
  await db.insert(users).values({
    email: EMAIL,
    passwordHash,
    role: "ADMIN",
  });
  console.log("Creato utente ADMIN:", EMAIL);
  await closeDb();
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  await closeDb();
  process.exit(1);
});
