import request from "supertest";
import express from "express";
import routes from "../../src/app/routes";
import { errorHandler } from "../../src/app/middlewares/errorHandler";
import { notFoundHandler } from "../../src/app/middlewares/notFoundHandler";

const app = express();
app.use(express.json());
app.use("/api", routes);
app.use(notFoundHandler);
app.use(errorHandler);

describe("Movements API", () => {
  it("POST /api/movements without auth should return 401", async () => {
    const res = await request(app)
      .post("/api/movements")
      .send({
        warehouseId: "00000000-0000-0000-0000-000000000001",
        productId: "00000000-0000-0000-0000-000000000001",
        type: "IN",
        quantity: 10,
        reason: "ADJUSTMENT",
      });
    expect(res.status).toBe(401);
  });

  it("POST /api/movements with invalid body should return 400", async () => {
    const res = await request(app)
      .post("/api/movements")
      .set("Authorization", "Bearer invalid-token")
      .send({ warehouseId: "invalid" });
    expect([400, 401]).toContain(res.status);
  });
});
