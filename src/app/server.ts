import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import { env } from "../config/env";
import routes from "./routes";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFoundHandler";
import { logger } from "../utils/logger";
import { swaggerSpec } from "./swagger";

const app = express();

app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Gestionale Magazzino API",
    docs: "/docs",
    api: "/api",
    health: "/health",
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", routes);
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  logger.info(`Server in ascolto su http://localhost:${env.PORT}`, {
    env: env.NODE_ENV,
    docs: `http://localhost:${env.PORT}/docs`,
  });
});

export default server;
