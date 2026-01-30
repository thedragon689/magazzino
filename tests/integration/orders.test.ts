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

describe("Orders API", () => {
  it("GET /api/orders without auth should return 401", async () => {
    const res = await request(app).get("/api/orders");
    expect(res.status).toBe(401);
  });

  it("POST /api/orders without auth should return 401", async () => {
    const res = await request(app)
      .post("/api/orders")
      .send({
        type: "PURCHASE",
        items: [{ productId: "00000000-0000-0000-0000-000000000001", quantity: 1 }],
      });
    expect(res.status).toBe(401);
  });
});
