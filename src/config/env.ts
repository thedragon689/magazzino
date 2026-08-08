import dotenv from "dotenv";

dotenv.config();

const NODE_ENV = process.env.NODE_ENV ?? "development";
const isProd = NODE_ENV === "production";
const isDev = NODE_ENV === "development";

const WEAK_JWT_SECRETS = new Set([
  "",
  "change-me-in-production",
  "dev-secret-change-in-production",
  "secret",
  "jwt_secret",
]);

function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  if (value === undefined && defaultValue === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value ?? defaultValue ?? "";
}

function resolveJwtSecret(): string {
  const fromEnv = process.env.JWT_SECRET;
  if (isProd) {
    if (!fromEnv || WEAK_JWT_SECRETS.has(fromEnv) || fromEnv.length < 32) {
      throw new Error(
        "JWT_SECRET is required in production (min 32 chars, not a documented default). Set JWT_SECRET in the environment."
      );
    }
    return fromEnv;
  }
  return fromEnv && fromEnv.length > 0 ? fromEnv : "dev-secret-change-in-production";
}

function resolveCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean);
  if (isProd) {
    if (!raw || raw.length === 0 || raw.includes("*")) {
      throw new Error(
        "CORS_ORIGINS must be an explicit comma-separated allowlist in production (wildcard * is forbidden)."
      );
    }
    return raw;
  }
  return raw && raw.length > 0 ? raw : ["*"];
}

function resolveDatabaseUrl(): string {
  const url = getEnv("DATABASE_URL", isProd ? undefined : "postgresql://localhost:5432/magazzino");
  if (isProd && (!url || url.includes("localhost") || url.includes("127.0.0.1"))) {
    // Allow localhost only if explicitly opted in (rare)
    if (process.env.ALLOW_LOCAL_DB_IN_PROD !== "true") {
      throw new Error(
        "DATABASE_URL looks local. For production set a remote URL, or ALLOW_LOCAL_DB_IN_PROD=true if intentional."
      );
    }
  }
  return url;
}

function resolveAllowPublicRegister(): boolean {
  const raw = process.env.ALLOW_PUBLIC_REGISTER;
  if (raw === "true") return true;
  if (raw === "false") return false;
  // Default: open in development, closed in production (invite/admin only)
  return !isProd;
}

export const env = {
  NODE_ENV,
  PORT: parseInt(process.env.PORT ?? "3000", 10),
  DATABASE_URL: resolveDatabaseUrl(),
  JWT_SECRET: resolveJwtSecret(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? (isProd ? "8h" : "7d"),
  CORS_ORIGINS: resolveCorsOrigins(),
  /** Public self-signup (VIEWER). Off by default in production. */
  ALLOW_PUBLIC_REGISTER: resolveAllowPublicRegister(),
  /** Neon REST API (PostgREST) – opzionale */
  NEON_REST_URL: process.env.NEON_REST_URL ?? "",
  /**
   * When true, DB TLS accepts any cert (legacy). Prefer system CA verification.
   * Only for break-glass; default is rejectUnauthorized: true when SSL is used.
   */
  DB_SSL_REJECT_UNAUTHORIZED: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
} as const;

export { isDev, isProd };
