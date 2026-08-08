import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import * as schema from "../db/schema";
import { env, isProd } from "./env";
import { logger } from "../utils/logger";

function needsSsl(connectionString: string): boolean {
  if (/sslmode=(require|verify-ca|verify-full|prefer)/i.test(connectionString)) return true;
  if (/neon\.tech/i.test(connectionString)) return true;
  return false;
}

/** Strip sslmode from URL — we set `ssl` on the Pool explicitly (avoids pg deprecation warning). */
function connectionStringWithoutSslMode(connectionString: string): string {
  try {
    const u = new URL(connectionString);
    u.searchParams.delete("sslmode");
    u.searchParams.delete("uselibpqcompat");
    return u.toString();
  } catch {
    return connectionString;
  }
}

function buildPoolConfig(): PoolConfig {
  const rawUrl = env.DATABASE_URL;
  const useSsl = needsSsl(rawUrl);
  const config: PoolConfig = {
    connectionString: useSsl ? connectionStringWithoutSslMode(rawUrl) : rawUrl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true,
  };

  if (useSsl) {
    config.ssl = {
      rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
    };
    if (isProd && !env.DB_SSL_REJECT_UNAUTHORIZED) {
      logger.warn("DB_SSL_REJECT_UNAUTHORIZED=false — TLS certificate is not verified");
    }
  }

  return config;
}

const pool = new Pool(buildPoolConfig());

export const db = drizzle(pool, { schema });

export type Db = typeof db;
export type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbOrTx = Db | DbTx;

export async function pingDb(): Promise<void> {
  await pool.query("SELECT 1");
}

export async function closeDb(): Promise<void> {
  await pool.end();
}
