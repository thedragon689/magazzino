import dotenv from "dotenv";

dotenv.config();

const getEnv = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (value === undefined && defaultValue === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value ?? defaultValue ?? "";
};

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  PORT: parseInt(process.env.PORT ?? "3000", 10),
  DATABASE_URL: getEnv("DATABASE_URL", "postgresql://localhost:5432/magazzino"),
  JWT_SECRET: getEnv("JWT_SECRET", "dev-secret-change-in-production"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "7d",
  CORS_ORIGINS: process.env.CORS_ORIGINS?.split(",").map((s) => s.trim()) ?? ["*"],
  /** Neon REST API (PostgREST) – opzionale, per client HTTP/serverless */
  NEON_REST_URL: process.env.NEON_REST_URL ?? "",
} as const;

export const isDev = env.NODE_ENV === "development";
export const isProd = env.NODE_ENV === "production";
