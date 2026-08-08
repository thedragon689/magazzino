import { randomUUID } from "node:crypto";
import { eq, or, inArray } from "drizzle-orm";
import { db } from "../../src/config/db";
import {
  users,
  companies,
  warehouses,
  products,
  stockLevels,
  movements,
  orders,
  orderItems,
} from "../../src/db/schema";
import { hashPassword } from "../../src/utils/password";
import { createWarehouseRepository } from "../../src/app/repositories/warehouseRepository";
import { createProductRepository } from "../../src/app/repositories/productRepository";
import { createStockRepository } from "../../src/app/repositories/stockRepository";
import { createMovementRepository } from "../../src/app/repositories/movementRepository";
import { createOrderRepository } from "../../src/app/repositories/orderRepository";
import { createSupplierRepository } from "../../src/app/repositories/supplierRepository";
import { createCustomerRepository } from "../../src/app/repositories/customerRepository";
import { createCompanyRepository } from "../../src/app/repositories/companyRepository";
import { createMovementService } from "../../src/app/services/movementService";
import { createOrderService } from "../../src/app/services/orderService";

export type ConcurrencyFixtures = {
  userId: string;
  companyId: string;
  warehouseAId: string;
  warehouseBId: string;
  productId: string;
  movementService: ReturnType<typeof createMovementService>;
  orderService: ReturnType<typeof createOrderService>;
  stockRepo: ReturnType<typeof createStockRepository>;
  suffix: string;
};

export async function createConcurrencyFixtures(): Promise<ConcurrencyFixtures> {
  const suffix = randomUUID().slice(0, 8);
  const email = `concurrency_${suffix}@test.local`;
  const passwordHash = await hashPassword(`TestPass_${suffix}!x`);

  const companyRepo = createCompanyRepository(db);
  const company = await companyRepo.create({ name: `Company ${suffix}` });

  const [user] = await db
    .insert(users)
    .values({ email, passwordHash, role: "ADMIN", companyId: company.id })
    .returning();
  if (!user) throw new Error("Failed to create test user");

  const warehouseRepo = createWarehouseRepository(db);
  const productRepo = createProductRepository(db);
  const stockRepo = createStockRepository(db);
  const movementRepo = createMovementRepository(db);
  const orderRepo = createOrderRepository(db);
  const supplierRepo = createSupplierRepository(db);
  const customerRepo = createCustomerRepository(db);

  const warehouseA = await warehouseRepo.create({
    name: `WH-A-${suffix}`,
    code: `A${suffix}`,
    address: null,
    companyId: company.id,
  });
  const warehouseB = await warehouseRepo.create({
    name: `WH-B-${suffix}`,
    code: `B${suffix}`,
    address: null,
    companyId: company.id,
  });
  const product = await productRepo.create({
    sku: `SKU-${suffix}`,
    name: `Product ${suffix}`,
    description: null,
    category: null,
    unitOfMeasure: "pz",
    hasVariants: false,
    companyId: company.id,
  });

  const movementService = createMovementService(
    movementRepo,
    stockRepo,
    warehouseRepo,
    productRepo
  );
  const orderService = createOrderService(
    orderRepo,
    stockRepo,
    movementRepo,
    warehouseRepo,
    productRepo,
    supplierRepo,
    customerRepo
  );

  return {
    userId: user.id,
    companyId: company.id,
    warehouseAId: warehouseA.id,
    warehouseBId: warehouseB.id,
    productId: product.id,
    movementService,
    orderService,
    stockRepo,
    suffix,
  };
}

export async function seedStock(
  fixtures: ConcurrencyFixtures,
  warehouseId: string,
  quantity: string
): Promise<void> {
  await db.transaction(async (tx) => {
    const stockRepoTx = createStockRepository(tx);
    await stockRepoTx.incrementQuantity(warehouseId, fixtures.productId, null, quantity);
  });
}

export async function qty(
  fixtures: ConcurrencyFixtures,
  warehouseId: string
): Promise<number> {
  const level = await fixtures.stockRepo.findLevel(warehouseId, fixtures.productId, null);
  return level ? parseFloat(level.quantity) : 0;
}

export async function cleanupConcurrencyFixtures(
  fixtures: ConcurrencyFixtures
): Promise<void> {
  const { warehouseAId, warehouseBId, productId, userId, companyId } = fixtures;

  const itemsForProduct = await db
    .select({ orderId: orderItems.orderId })
    .from(orderItems)
    .where(eq(orderItems.productId, productId));
  const orderIds = [...new Set(itemsForProduct.map((r) => r.orderId))];

  await db
    .delete(movements)
    .where(
      or(
        eq(movements.warehouseId, warehouseAId),
        eq(movements.warehouseId, warehouseBId),
        eq(movements.createdBy, userId)
      )
    );
  if (orderIds.length > 0) {
    await db.delete(movements).where(inArray(movements.relatedOrderId, orderIds));
  }

  if (orderIds.length > 0) {
    await db.delete(orderItems).where(inArray(orderItems.orderId, orderIds));
    await db.delete(orders).where(inArray(orders.id, orderIds));
  }

  await db
    .delete(stockLevels)
    .where(
      or(eq(stockLevels.warehouseId, warehouseAId), eq(stockLevels.warehouseId, warehouseBId))
    );
  await db.delete(products).where(eq(products.id, productId));
  await db.delete(warehouses).where(inArray(warehouses.id, [warehouseAId, warehouseBId]));
  await db.delete(users).where(eq(users.id, userId));
  await db.delete(companies).where(eq(companies.id, companyId));
}
