/**
 * Script per creare/aggiornare il primo utente ADMIN.
 * Esegui: npm run seed:admin
 * Imposta SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (obbligatori in production).
 * Opzionale: SEED_COMPANY_NAME (default "Demo Srl").
 */
import "dotenv/config";
import { db, closeDb } from "../src/config/db";
import { users, companies } from "../src/db/schema";
import { hashPassword } from "../src/utils/password";
import { eq } from "drizzle-orm";

const DEFAULT_EMAIL = "admin@gestionale.local";
const DEFAULT_PASSWORD = "Admin123!x";

const EMAIL = process.env.SEED_ADMIN_EMAIL ?? DEFAULT_EMAIL;
const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? DEFAULT_PASSWORD;
const COMPANY_NAME = process.env.SEED_COMPANY_NAME ?? "Demo Srl";
const isProd = process.env.NODE_ENV === "production";

async function main() {
  if (isProd && (EMAIL === DEFAULT_EMAIL || PASSWORD === DEFAULT_PASSWORD)) {
    console.error(
      "In production imposta SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD (non usare i default)."
    );
    await closeDb();
    process.exit(1);
    return;
  }
  if (PASSWORD.length < 10) {
    console.error("SEED_ADMIN_PASSWORD deve avere almeno 10 caratteri.");
    await closeDb();
    process.exit(1);
    return;
  }

  const passwordHash = await hashPassword(PASSWORD);

  const [existing] = await db.select().from(users).where(eq(users.email, EMAIL)).limit(1);

  let companyId = existing?.companyId ?? null;
  if (!companyId) {
    const [company] = await db.insert(companies).values({ name: COMPANY_NAME }).returning();
    if (!company) throw new Error("Insert company failed");
    companyId = company.id;
    console.log("Creato azienda:", COMPANY_NAME, company.id);
  }

  if (existing) {
    await db
      .update(users)
      .set({
        passwordHash,
        role: "ADMIN",
        companyId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id));
    console.log("Aggiornato ADMIN:", EMAIL, "(password + company + ruolo)");
  } else {
    await db.insert(users).values({
      email: EMAIL,
      passwordHash,
      role: "ADMIN",
      companyId,
    });
    console.log("Creato utente ADMIN:", EMAIL);
  }

  await closeDb();
  process.exit(0);
}

main().catch(async (err) => {
  console.error(err);
  await closeDb();
  process.exit(1);
});
