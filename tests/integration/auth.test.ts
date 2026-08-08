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

describe("Auth API", () => {
  it("POST /api/auth/login returns 400 when body invalid", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "x" });
    expect(res.status).toBe(400);
  });
  it("POST /api/auth/login returns 401 when credentials wrong", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nope@test.com", password: "x" });
    expect(res.status).toBe(401);
  });
});
