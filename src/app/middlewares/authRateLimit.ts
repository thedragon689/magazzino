import rateLimit from "express-rate-limit";
import { isProd } from "../../config/env";

/** Stricter limits on login / public register to slow brute-force. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 30 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Troppi tentativi. Riprova tra qualche minuto." },
});
