import { eq, and, desc, inArray } from "drizzle-orm";
import type { DbOrTx } from "../../config/db";
import {
  orders,
  orderItems,
  products,
  productVariants,
  suppliers,
  customers,
} from "../../db/schema";
import type { NewOrder, NewOrderItem } from "../../db/schema";

const FULFILLABLE_STATUSES = ["DRAFT", "CONFIRMED", "PARTIALLY_FULFILLED"] as const;

export function createOrderRepository(database: DbOrTx) {
  return {
    async findById(id: string, companyId: string) {
      const [row] = await database
        .select()
        .from(orders)
        .where(and(eq(orders.id, id), eq(orders.companyId, companyId)))
        .limit(1);
      return row ?? null;
    },

    /** SELECT … FOR UPDATE — must run inside an open transaction. */
    async findByIdForUpdate(id: string, companyId?: string) {
      const where = companyId
        ? and(eq(orders.id, id), eq(orders.companyId, companyId))
        : eq(orders.id, id);
      const [row] = await database.select().from(orders).where(where).limit(1).for("update");
      return row ?? null;
    },

    async findAll(filters: {
      companyId: string;
      type?: "PURCHASE" | "SALE";
      status?: string;
    }) {
      const conditions = [eq(orders.companyId, filters.companyId)];
      if (filters.type) conditions.push(eq(orders.type, filters.type));
      if (filters.status)
        conditions.push(
          eq(
            orders.status,
            filters.status as
              | "DRAFT"
              | "CONFIRMED"
              | "PARTIALLY_FULFILLED"
              | "FULFILLED"
              | "CANCELLED"
          )
        );

      return database
        .select()
        .from(orders)
        .where(and(...conditions))
        .orderBy(desc(orders.createdAt));
    },

    async findItemsByOrderId(orderId: string) {
      return database
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          productId: orderItems.productId,
          productVariantId: orderItems.productVariantId,
          quantity: orderItems.quantity,
          unitPrice: orderItems.unitPrice,
          createdAt: orderItems.createdAt,
          updatedAt: orderItems.updatedAt,
          productName: products.name,
          productSku: products.sku,
          variantCode: productVariants.variantCode,
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .leftJoin(productVariants, eq(orderItems.productVariantId, productVariants.id))
        .where(eq(orderItems.orderId, orderId));
    },

    async create(data: NewOrder) {
      const [inserted] = await database.insert(orders).values(data).returning();
      if (!inserted) throw new Error("Insert order failed");
      return inserted;
    },

    async update(id: string, data: Partial<NewOrder>, companyId?: string) {
      const where = companyId
        ? and(eq(orders.id, id), eq(orders.companyId, companyId))
        : eq(orders.id, id);
      const [updated] = await database
        .update(orders)
        .set({ ...data, updatedAt: new Date() })
        .where(where)
        .returning();
      return updated ?? null;
    },

    /**
     * Atomically set FULFILLED only if still fulfillable.
     * Returns null if status was already FULFILLED/CANCELLED (or row missing).
     */
    async markFulfilledIfEligible(id: string) {
      const [updated] = await database
        .update(orders)
        .set({ status: "FULFILLED", updatedAt: new Date() })
        .where(and(eq(orders.id, id), inArray(orders.status, [...FULFILLABLE_STATUSES])))
        .returning();
      return updated ?? null;
    },

    async createItem(data: NewOrderItem) {
      const [inserted] = await database.insert(orderItems).values(data).returning();
      if (!inserted) throw new Error("Insert order item failed");
      return inserted;
    },

    async deleteItemsByOrderId(orderId: string) {
      await database.delete(orderItems).where(eq(orderItems.orderId, orderId));
    },

    async getOrderWithDetails(id: string, companyId: string) {
      const [order] = await database
        .select({
          id: orders.id,
          type: orders.type,
          status: orders.status,
          supplierId: orders.supplierId,
          customerId: orders.customerId,
          companyId: orders.companyId,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
          supplierName: suppliers.name,
          customerName: customers.name,
        })
        .from(orders)
        .leftJoin(suppliers, eq(orders.supplierId, suppliers.id))
        .leftJoin(customers, eq(orders.customerId, customers.id))
        .where(and(eq(orders.id, id), eq(orders.companyId, companyId)))
        .limit(1);
      return order ?? null;
    },
  };
}

export type OrderRepository = ReturnType<typeof createOrderRepository>;
export { FULFILLABLE_STATUSES };
