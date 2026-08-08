import { randomUUID } from "node:crypto";
import request from "supertest";
import express from "express";
import { db } from "../../src/config/db";
import { users, products, warehouses } from "../../src/db/schema";
import { hashPassword } from "../../src/utils/password";
import { signToken } from "../../src/utils/jwt";
import { createCompanyRepository } from "../../src/app/repositories/companyRepository";
import routes from "../../src/app/routes";
import { errorHandler } from "../../src/app/middlewares/errorHandler";
import { notFoundHandler } from "../../src/app/middlewares/notFoundHandler";
import { requestIdMiddleware } from "../../src/app/middlewares/requestId";
import type { AllowedRole } from "../../src/app/middlewares/authMiddleware";

export function createTestApp() {
  const app = express();
  app.use(requestIdMiddleware);
  app.use(express.json());
  app.use("/api", routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export type TenantUser = {
  id: string;
  email: string;
  role: AllowedRole;
  companyId: string;
  token: string;
};

export type DualTenantFixture = {
  suffix: string;
  companyAId: string;
  companyBId: string;
  productAId: string;
  productBId: string;
  warehouseAId: string;
  users: Record<AllowedRole, TenantUser>;
  userB: TenantUser;
};

function tokenFor(user: { id: string; email: string; role: string; companyId: string }) {
  return signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    companyId: user.companyId,
  });
}

async function createUser(
  companyId: string,
  role: AllowedRole,
  suffix: string
): Promise<TenantUser> {
  const email = `${role.toLowerCase()}_${suffix}@test.local`;
  const passwordHash = await hashPassword(`Pass_${suffix}_ok!`);
  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, role, companyId })
    .returning();
  if (!user) throw new Error("user insert failed");
  return {
    id: user.id,
    email: user.email,
    role,
    companyId,
    token: tokenFor(user),
  };
}

/** Two companies: A has all roles; B has one ADMIN + a product only B can see. */
export async function createDualTenantFixture(): Promise<DualTenantFixture> {
  const suffix = randomUUID().slice(0, 8);
  const companyRepo = createCompanyRepository(db);
  const companyA = await companyRepo.create({ name: `TenantA ${suffix}` });
  const companyB = await companyRepo.create({ name: `TenantB ${suffix}` });

  const roles: AllowedRole[] = ["ADMIN", "OPERATOR", "WAREHOUSE", "VIEWER"];
  const usersA = {} as Record<AllowedRole, TenantUser>;
  for (const role of roles) {
    usersA[role] = await createUser(companyA.id, role, `${suffix}_a`);
  }
  const userB = await createUser(companyB.id, "ADMIN", `${suffix}_b`);

  const [productA] = await db
    .insert(products)
    .values({
      sku: `A-${suffix}`,
      name: `Product A ${suffix}`,
      unitOfMeasure: "pz",
      companyId: companyA.id,
    })
    .returning();
  const [productB] = await db
    .insert(products)
    .values({
      sku: `B-${suffix}`,
      name: `Product B ${suffix}`,
      unitOfMeasure: "pz",
      companyId: companyB.id,
    })
    .returning();
  const [warehouseA] = await db
    .insert(warehouses)
    .values({
      name: `WH-A-${suffix}`,
      code: `WA${suffix}`,
      companyId: companyA.id,
    })
    .returning();

  if (!productA || !productB || !warehouseA) throw new Error("fixture seed failed");

  return {
    suffix,
    companyAId: companyA.id,
    companyBId: companyB.id,
    productAId: productA.id,
    productBId: productB.id,
    warehouseAId: warehouseA.id,
    users: usersA,
    userB,
  };
}

export async function api(
  app: express.Express,
  method: "get" | "post" | "put" | "delete",
  path: string,
  token?: string,
  body?: Record<string, unknown>
) {
  let req = request(app)[method](`/api${path}`);
  if (token) req = req.set("Authorization", `Bearer ${token}`);
  if (body !== undefined) req = req.send(body);
  return req;
}
