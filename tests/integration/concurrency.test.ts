import { BadRequestError } from "../../src/app/utils/errors";
import { closeDb } from "../../src/config/db";
import {
  cleanupConcurrencyFixtures,
  createConcurrencyFixtures,
  qty,
  seedStock,
  type ConcurrencyFixtures,
} from "../helpers/concurrencyFixtures";

describe("Stock concurrency", () => {
  let fx: ConcurrencyFixtures;

  afterAll(async () => {
    await closeDb();
  });

  beforeEach(async () => {
    fx = await createConcurrencyFixtures();
  });

  afterEach(async () => {
    if (fx) await cleanupConcurrencyFixtures(fx);
  });

  it("parallel OUT of full stock: only one succeeds, quantity stays 0", async () => {
    await seedStock(fx, fx.warehouseAId, "10");

    const out = {
      warehouseId: fx.warehouseAId,
      productId: fx.productId,
      type: "OUT" as const,
      quantity: 10,
      reason: "ADJUSTMENT" as const,
    };

    const results = await Promise.allSettled([
      fx.movementService.create(out, fx.userId, fx.companyId),
      fx.movementService.create(out, fx.userId, fx.companyId),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(BadRequestError);
    expect(await qty(fx, fx.warehouseAId)).toBe(0);
  });

  it("parallel OUT that together equal stock: both succeed, quantity 0", async () => {
    await seedStock(fx, fx.warehouseAId, "10");

    const mk = (quantity: number) => ({
      warehouseId: fx.warehouseAId,
      productId: fx.productId,
      type: "OUT" as const,
      quantity,
      reason: "ADJUSTMENT" as const,
    });

    const results = await Promise.allSettled([
      fx.movementService.create(mk(5), fx.userId, fx.companyId),
      fx.movementService.create(mk(5), fx.userId, fx.companyId),
    ]);

    expect(results.every((r) => r.status === "fulfilled")).toBe(true);
    expect(await qty(fx, fx.warehouseAId)).toBe(0);
  });

  it("parallel TRANSFER of full stock: only one succeeds, no negative source", async () => {
    await seedStock(fx, fx.warehouseAId, "10");

    const transfer = {
      warehouseId: fx.warehouseAId,
      productId: fx.productId,
      type: "TRANSFER" as const,
      quantity: 10,
      reason: "TRANSFER" as const,
      fromWarehouseId: fx.warehouseAId,
      toWarehouseId: fx.warehouseBId,
    };

    const results = await Promise.allSettled([
      fx.movementService.create(transfer, fx.userId, fx.companyId),
      fx.movementService.create(transfer, fx.userId, fx.companyId),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(await qty(fx, fx.warehouseAId)).toBe(0);
    expect(await qty(fx, fx.warehouseBId)).toBe(10);
  });

  it("parallel fulfill of same SALE order: only one succeeds, stock decremented once", async () => {
    await seedStock(fx, fx.warehouseAId, "7");

    const order = await fx.orderService.create(
      {
        type: "SALE",
        items: [{ productId: fx.productId, quantity: 7 }],
      },
      fx.companyId
    );

    const results = await Promise.allSettled([
      fx.orderService.fulfill(order.id, fx.warehouseAId, fx.userId, fx.companyId),
      fx.orderService.fulfill(order.id, fx.warehouseAId, fx.userId, fx.companyId),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const final = await fx.orderService.getById(order.id, fx.companyId);
    expect(final.status).toBe("FULFILLED");
    expect(await qty(fx, fx.warehouseAId)).toBe(0);
  });

  it("fulfill CANCELLED order is rejected", async () => {
    await seedStock(fx, fx.warehouseAId, "5");
    const order = await fx.orderService.create(
      {
        type: "SALE",
        items: [{ productId: fx.productId, quantity: 5 }],
      },
      fx.companyId
    );
    await fx.orderService.update(order.id, { status: "CANCELLED" }, fx.companyId);

    await expect(
      fx.orderService.fulfill(order.id, fx.warehouseAId, fx.userId, fx.companyId)
    ).rejects.toBeInstanceOf(BadRequestError);

    expect(await qty(fx, fx.warehouseAId)).toBe(5);
  });

  it("update rejects FULFILLED status; Zod also rejects it", async () => {
    const order = await fx.orderService.create(
      {
        type: "PURCHASE",
        items: [{ productId: fx.productId, quantity: 1 }],
      },
      fx.companyId
    );

    await expect(
      fx.orderService.update(
        order.id,
        {
          status: "FULFILLED" as unknown as "CONFIRMED",
        },
        fx.companyId
      )
    ).rejects.toBeInstanceOf(BadRequestError);

    const { updateOrderSchema } = await import("../../src/app/validators/orderValidators");
    const parsed = updateOrderSchema.safeParse({
      params: { id: order.id },
      body: { status: "FULFILLED" },
    });
    expect(parsed.success).toBe(false);

    const after = await fx.orderService.getById(order.id, fx.companyId);
    expect(after.status).toBe("DRAFT");
  });
});
