const logLevel = process.env.LOG_LEVEL ?? "info";
const levels = { debug: 0, info: 1, warn: 2, error: 3 };

function shouldLog(level: keyof typeof levels): boolean {
  return levels[level] >= (levels[logLevel as keyof typeof levels] ?? 1);
}

export const logger = {
  debug: (msg: string, meta?: Record<string, unknown>) => {
    if (shouldLog("debug")) {
      console.debug(`[DEBUG] ${msg}`, meta ?? "");
    }
  },
  info: (msg: string, meta?: Record<string, unknown>) => {
    if (shouldLog("info")) {
      console.info(`[INFO] ${msg}`, meta ?? "");
    }
  },
  warn: (msg: string, meta?: Record<string, unknown>) => {
    if (shouldLog("warn")) {
      console.warn(`[WARN] ${msg}`, meta ?? "");
    }
  },
  error: (msg: string, err?: Error | Record<string, unknown>) => {
    if (shouldLog("error")) {
      console.error(`[ERROR] ${msg}`, err ?? "");
    }
  },
};
