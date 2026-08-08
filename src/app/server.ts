import express from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { env, isProd } from "../config/env";
import { pingDb } from "../config/db";
import routes from "./routes";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import { requestIdMiddleware } from "./middlewares/requestId";
import { logger } from "../utils/logger";
import { swaggerSpec } from "./swagger";

const app = express();

app.use(requestIdMiddleware);

app.use(
  helmet({
    // Swagger UI needs inline scripts/styles; API itself is JSON.
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const corsOrigin = env.CORS_ORIGINS.includes("*") ? true : env.CORS_ORIGINS;
app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.json({
    message: "Gestionale Magazzino API",
    docs: "/docs",
    api: "/api",
    health: "/health",
  });
});

app.get("/health", async (req, res) => {
  try {
    await pingDb();
    res.json({
      status: "ok",
      database: "up",
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (err) {
    logger.error("Health check DB failed", err instanceof Error ? err : { message: String(err) });
    res.status(503).json({
      status: "degraded",
      database: "down",
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
});

app.use("/api", routes);

if (!isProd) {
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
} else if (process.env.ENABLE_SWAGGER === "true") {
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  logger.info(`Server in ascolto su http://localhost:${env.PORT}`, {
    env: env.NODE_ENV,
    docs: !isProd || process.env.ENABLE_SWAGGER === "true" ? `http://localhost:${env.PORT}/docs` : "disabled",
    publicRegister: env.ALLOW_PUBLIC_REGISTER,
  });
});

export default server;
