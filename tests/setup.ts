import dotenv from "dotenv";
import path from "node:path";

// Must run before any import of src/config/env
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

process.env.NODE_ENV = "test";
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = "test-secret-at-least-32-characters-long";
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgresql://localhost:5432/magazzino_test";
}
