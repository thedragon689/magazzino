import type { OrderRepository } from "../repositories/orderRepository";
import type { StockRepository } from "../repositories/stockRepository";
import type { ProductRepository } from "../repositories/productRepository";
import type { MovementRepository } from "../repositories/movementRepository";
import type { WarehouseRepository } from "../repositories/warehouseRepository";
import { NotFoundError, BadRequestError } from "../utils/errors";
import type { CreateOrderInput, UpdateOrderInput } from "../validators/orderValidators";

export function createOrderService(
  orderRepo: OrderRepository,
  stockRepo: StockRepository,
  movementRepo: MovementRepository,
  warehouseRepo: WarehouseRepository,
  productRepo: ProductRepository
) {
  return {
    async list(filters?: { type?: "PURCHASE" | "SALE"; status?: string; companyId?: string | null }) {
      return orderRepo.findAll(filters);
    },

    async getById(id: string) {
      const order = await orderRepo.getOrderWithDetails(id);
      if (!order) throw new NotFoundError("Ordine", id);
      const items = await orderRepo.findItemsByOrderId(id);
      return { ...order, items };
    },

    async create(input: CreateOrderInput, companyId?: string | null) {
      const order = await orderRepo.create({
        type: input.type,
        supplierId: input.supplierId ?? null,
        customerId: input.customerId ?? null,
        companyId: input.companyId ?? companyId ?? null,
        status: "DRAFT",
      });
      for (const item of input.items) {
        await orderRepo.createItem({
          orderId: order.id,
          productId: item.productId,
          productVariantId: item.productVariantId ?? null,
          quantity: item.quantity.toString(),
          unitPrice: item.unitPrice?.toString() ?? null,
        });
      }
      return this.getById(order.id);
    },

    async update(id: string, input: UpdateOrderInput) {
      const order = await orderRepo.findById(id);
      if (!order) throw new NotFoundError("Ordine", id);
      if (order.status !== "DRAFT") {
        throw new BadRequestError("Solo gli ordini in bozza possono essere modificati");
      }
      if (input.status !== undefined) {
        await orderRepo.update(id, { status: input.status });
      }
      if (input.supplierId !== undefined) await orderRepo.update(id, { supplierId: input.supplierId });
      if (input.customerId !== undefined) await orderRepo.update(id, { customerId: input.customerId });
      if (input.items !== undefined) {
        await orderRepo.deleteItemsByOrderId(id);
        const fullOrder = await orderRepo.findById(id);
        if (fullOrder) {
          for (const item of input.items) {
            await orderRepo.createItem({
              orderId: id,
              productId: item.productId,
              productVariantId: item.productVariantId ?? null,
              quantity: item.quantity.toString(),
              unitPrice: item.unitPrice?.toString() ?? null,
            });
          }
        }
      }
      return this.getById(id);
    },

    async fulfill(id: string, warehouseId: string, userId: string) {
      const order = await orderRepo.findById(id);
      if (!order) throw new NotFoundError("Ordine", id);
      if (order.status === "FULFILLED") throw new BadRequestError("Ordine già evaso");
      const warehouse = await warehouseRepo.findById(warehouseId);
      if (!warehouse) throw new NotFoundError("Magazzino", warehouseId);

      const items = await orderRepo.findItemsByOrderId(order.id);

      if (order.type === "PURCHASE") {
        for (const item of items) {
          const product = await productRepo.findById(item.productId);
          if (!product) continue;
          const variantId = item.productVariantId ?? null;
          const minQty = "0";
          await stockRepo.addQuantity(warehouseId, item.productId, variantId, item.quantity, minQty);
          await movementRepo.create({
            warehouseId,
            productId: item.productId,
            productVariantId: variantId,
            type: "IN",
            quantity: item.quantity,
            reason: "PURCHASE",
            relatedOrderId: order.id,
            createdBy: userId,
          });
        }
      } else {
        for (const item of items) {
          const level = await stockRepoTx.findLevel(warehouseId, item.productId, item.productVariantId ?? null);
          const currentQty = level ? parseFloat(level.quantity) : 0;
          const required = parseFloat(item.quantity);
          if (currentQty < required) {
            throw new BadRequestError(
              `Giacenza insufficiente per prodotto ${item.productId} nel magazzino (richiesto: ${required}, disponibile: ${currentQty})`
            );
          }
          const newQty = (currentQty - required).toString();
          await stockRepo.setQuantity(
            warehouseId,
            item.productId,
            item.productVariantId ?? null,
            newQty,
            level?.minQuantity ?? "0"
          );
          await movementRepo.create({
            warehouseId,
            productId: item.productId,
            productVariantId: item.productVariantId ?? null,
            type: "OUT",
            quantity: item.quantity,
            reason: "SALE",
            relatedOrderId: order.id,
            createdBy: userId,
          });
        }
      }

      await orderRepo.update(id, { status: "FULFILLED" });
      return this.getById(id);
    },
  };
}

export type OrderService = ReturnType<typeof createOrderService>;
