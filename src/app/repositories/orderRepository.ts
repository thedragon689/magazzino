import { eq, and, desc } from "drizzle-orm";
import type { Db } from "../../config/db";
import {
  orders,
  orderItems,
  products,
  productVariants,
  suppliers,
  customers,
} from "../../db/schema";
import type { NewOrder, NewOrderItem } from "../../db/schema";

export function createOrderRepository(database: Db) {
  return {
    async findById(id: string) {
      const [row] = await database.select().from(orders).where(eq(orders.id, id)).limit(1);
      return row ?? null;
    },

    async findAll(filters?: {
      type?: "PURCHASE" | "SALE";
      status?: string;
      companyId?: string | null;
    }) {
      const conditions = [];
      if (filters?.type) conditions.push(eq(orders.type, filters.type));
      if (filters?.status)
        conditions.push(eq(orders.status, filters.status as "DRAFT" | "CONFIRMED" | "PARTIALLY_FULFILLED" | "FULFILLED" | "CANCELLED"));
      if (filters?.companyId !== undefined) conditions.push(eq(orders.companyId, filters.companyId));

      const query = database.select().from(orders).orderBy(desc(orders.createdAt));
      if (conditions.length > 0) {
        return query.where(and(...conditions));
      }
      return query;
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

    async update(id: string, data: Partial<NewOrder>) {
      const [updated] = await database
        .update(orders)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(orders.id, id))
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

    async getOrderWithDetails(id: string) {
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
        .where(eq(orders.id, id))
        .limit(1);
      return order ?? null;
    },
  };
}

export type OrderRepository = ReturnType<typeof createOrderRepository>;
