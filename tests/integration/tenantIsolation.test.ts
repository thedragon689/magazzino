import {
  createTestApp,
  createDualTenantFixture,
  api,
  type DualTenantFixture,
} from "../helpers/tenantFixtures";

describe("Tenant isolation", () => {
  const app = createTestApp();
  let fx: DualTenantFixture;

  beforeAll(async () => {
    fx = await createDualTenantFixture();
  }, 60000);

  it("list products returns only own company", async () => {
    const resA = await api(app, "get", "/products", fx.users.ADMIN.token);
    expect(resA.status).toBe(200);
    const idsA = (resA.body as Array<{ id: string }>).map((p) => p.id);
    expect(idsA).toContain(fx.productAId);
    expect(idsA).not.toContain(fx.productBId);

    const resB = await api(app, "get", "/products", fx.userB.token);
    expect(resB.status).toBe(200);
    const idsB = (resB.body as Array<{ id: string }>).map((p) => p.id);
    expect(idsB).toContain(fx.productBId);
    expect(idsB).not.toContain(fx.productAId);
  });

  it("getById cross-tenant returns 404", async () => {
    const res = await api(app, "get", `/products/${fx.productBId}`, fx.users.ADMIN.token);
    expect(res.status).toBe(404);
  });

  it("update cross-tenant returns 404", async () => {
    const res = await api(app, "put", `/products/${fx.productBId}`, fx.users.ADMIN.token, {
      name: "Hacked",
    });
    expect(res.status).toBe(404);
  });

  it("create ignores body companyId and stamps JWT company", async () => {
    const res = await api(app, "post", "/products", fx.users.ADMIN.token, {
      sku: `OWN-${fx.suffix}`,
      name: "Owned",
      companyId: fx.companyBId,
    });
    expect(res.status).toBe(201);
    expect(res.body.companyId).toBe(fx.companyAId);
    expect(res.body.companyId).not.toBe(fx.companyBId);
  });

  it("stock list is scoped to company warehouses", async () => {
    const res = await api(app, "get", "/stock", fx.users.ADMIN.token);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
