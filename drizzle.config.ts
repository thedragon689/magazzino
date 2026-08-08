import path from "node:path";
import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: (process.env.DATABASE_URL ?? "postgresql://localhost:5432/magazzino").replace(/^['"]|['"]$/g, ""),
  },
});
