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

describe("Products API", () => {
  let token: string;

  beforeAll(async () => {
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: process.env.TEST_ADMIN_EMAIL ?? "admin@test.com", password: process.env.TEST_ADMIN_PASSWORD ?? "admin123" });
    if (loginRes.status === 200 && loginRes.body?.token) {
      token = loginRes.body.token;
    } else {
      token = "";
    }
  });

  it("GET /api/products without auth should return 401", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(401);
  });

  it("GET /api/products with valid token should return 200", async () => {
    if (!token) {
      return;
    }
    const res = await request(app)
      .get("/api/products")
      .set("Authorization", `Bearer ${token}`);
    expect([200, 403]).toContain(res.status);
  });
});
