import {
  createTestApp,
  createDualTenantFixture,
  api,
  type DualTenantFixture,
} from "../helpers/tenantFixtures";

describe("RBAC matrix", () => {
  const app = createTestApp();
  let fx: DualTenantFixture;

  beforeAll(async () => {
    fx = await createDualTenantFixture();
  }, 60000);

  it("unauthenticated requests get 401", async () => {
    const res = await api(app, "get", "/products");
    expect(res.status).toBe(401);
  });

  it("VIEWER can read products but cannot create", async () => {
    const get = await api(app, "get", "/products", fx.users.VIEWER.token);
    expect(get.status).toBe(200);

    const post = await api(app, "post", "/products", fx.users.VIEWER.token, {
      sku: `V-${fx.suffix}`,
      name: "No",
    });
    expect(post.status).toBe(403);
  });

  it("VIEWER cannot create movements", async () => {
    const res = await api(app, "post", "/movements", fx.users.VIEWER.token, {
      warehouseId: fx.warehouseAId,
      productId: fx.productAId,
      type: "IN",
      quantity: 1,
      reason: "ADJUSTMENT",
    });
    expect(res.status).toBe(403);
  });

  it("WAREHOUSE can create products and movements, cannot delete products", async () => {
    const create = await api(app, "post", "/products", fx.users.WAREHOUSE.token, {
      sku: `WH-${fx.suffix}`,
      name: "WH product",
    });
    expect(create.status).toBe(201);
    const productId = create.body.id as string;

    const movement = await api(app, "post", "/movements", fx.users.WAREHOUSE.token, {
      warehouseId: fx.warehouseAId,
      productId,
      type: "IN",
      quantity: 3,
      reason: "ADJUSTMENT",
    });
    expect(movement.status).toBe(201);

    const del = await api(app, "delete", `/products/${productId}`, fx.users.WAREHOUSE.token);
    expect(del.status).toBe(403);
  });

  it("WAREHOUSE cannot create warehouses", async () => {
    const res = await api(app, "post", "/warehouses", fx.users.WAREHOUSE.token, {
      name: "Nope",
      code: `N${fx.suffix}`,
    });
    expect(res.status).toBe(403);
  });

  it("OPERATOR can create warehouses and suppliers", async () => {
    const wh = await api(app, "post", "/warehouses", fx.users.OPERATOR.token, {
      name: `Op WH ${fx.suffix}`,
      code: `OP${fx.suffix}`,
    });
    expect(wh.status).toBe(201);

    const sup = await api(app, "post", "/suppliers", fx.users.OPERATOR.token, {
      name: `Supplier ${fx.suffix}`,
    });
    expect(sup.status).toBe(201);
  });

  it("OPERATOR cannot delete products", async () => {
    const res = await api(app, "delete", `/products/${fx.productAId}`, fx.users.OPERATOR.token);
    expect(res.status).toBe(403);
  });

  it("ADMIN can delete products", async () => {
    const created = await api(app, "post", "/products", fx.users.ADMIN.token, {
      sku: `DEL-${fx.suffix}`,
      name: "To delete",
    });
    expect(created.status).toBe(201);
    const del = await api(
      app,
      "delete",
      `/products/${created.body.id}`,
      fx.users.ADMIN.token
    );
    expect(del.status).toBe(204);
  });

  it("ADMIN can register users in same company only", async () => {
    const email = `invite_${fx.suffix}@test.local`;
    const res = await api(app, "post", "/auth/register", fx.users.ADMIN.token, {
      email,
      password: "InvitePass1!",
      role: "VIEWER",
    });
    expect(res.status).toBe(201);
    expect(res.body.user.companyId).toBe(fx.companyAId);
    expect(res.body.user.role).toBe("VIEWER");
  });

  it("VIEWER cannot invite users", async () => {
    const res = await api(app, "post", "/auth/register", fx.users.VIEWER.token, {
      email: `nope_${fx.suffix}@test.local`,
      password: "InvitePass1!",
      role: "VIEWER",
    });
    expect(res.status).toBe(403);
  });
});
