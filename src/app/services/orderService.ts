import type { OrderRepository } from "../repositories/orderRepository";
import type { StockRepository } from "../repositories/stockRepository";
import type { ProductRepository } from "../repositories/productRepository";
import type { MovementRepository } from "../repositories/movementRepository";
import type { WarehouseRepository } from "../repositories/warehouseRepository";
import type { SupplierRepository } from "../repositories/supplierRepository";
import type { CustomerRepository } from "../repositories/customerRepository";
import { createOrderRepository, FULFILLABLE_STATUSES } from "../repositories/orderRepository";
import { createStockRepository } from "../repositories/stockRepository";
import { createMovementRepository } from "../repositories/movementRepository";
import { createProductRepository } from "../repositories/productRepository";
import { db } from "../../config/db";
import { NotFoundError, BadRequestError } from "../utils/errors";
import type { CreateOrderInput, UpdateOrderInput } from "../validators/orderValidators";

export function createOrderService(
  orderRepo: OrderRepository,
  _stockRepo: StockRepository,
  _movementRepo: MovementRepository,
  warehouseRepo: WarehouseRepository,
  productRepo: ProductRepository,
  supplierRepo: SupplierRepository,
  customerRepo: CustomerRepository
) {
  return {
    async list(filters: { companyId: string; type?: "PURCHASE" | "SALE"; status?: string }) {
      return orderRepo.findAll(filters);
    },

    async getById(id: string, companyId: string) {
      const order = await orderRepo.getOrderWithDetails(id, companyId);
      if (!order) throw new NotFoundError("Ordine", id);
      const items = await orderRepo.findItemsByOrderId(id);
      return { ...order, items };
    },

    async create(input: CreateOrderInput, companyId: string) {
      if (input.supplierId) {
        const supplier = await supplierRepo.findById(input.supplierId, companyId);
        if (!supplier) throw new NotFoundError("Fornitore", input.supplierId);
      }
      if (input.customerId) {
        const customer = await customerRepo.findById(input.customerId, companyId);
        if (!customer) throw new NotFoundError("Cliente", input.customerId);
      }
      for (const item of input.items) {
        const product = await productRepo.findById(item.productId, companyId);
        if (!product) throw new NotFoundError("Prodotto", item.productId);
        if (item.productVariantId) {
          const variant = await productRepo.findVariantById(item.productVariantId);
          if (!variant || variant.productId !== item.productId) {
            throw new NotFoundError("Variante", item.productVariantId);
          }
        }
      }

      const orderId = await db.transaction(async (tx) => {
        const orderRepoTx = createOrderRepository(tx);
        const order = await orderRepoTx.create({
          type: input.type,
          supplierId: input.supplierId ?? null,
          customerId: input.customerId ?? null,
          companyId,
          status: "DRAFT",
        });
        for (const item of input.items) {
          await orderRepoTx.createItem({
            orderId: order.id,
            productId: item.productId,
            productVariantId: item.productVariantId ?? null,
            quantity: item.quantity.toString(),
            unitPrice: item.unitPrice?.toString() ?? null,
          });
        }
        return order.id;
      });
      return this.getById(orderId, companyId);
    },

    async update(id: string, input: UpdateOrderInput, companyId: string) {
      if (input.supplierId) {
        const supplier = await supplierRepo.findById(input.supplierId, companyId);
        if (!supplier) throw new NotFoundError("Fornitore", input.supplierId);
      }
      if (input.customerId) {
        const customer = await customerRepo.findById(input.customerId, companyId);
        if (!customer) throw new NotFoundError("Cliente", input.customerId);
      }
      if (input.items) {
        for (const item of input.items) {
          const product = await productRepo.findById(item.productId, companyId);
          if (!product) throw new NotFoundError("Prodotto", item.productId);
          if (item.productVariantId) {
            const variant = await productRepo.findVariantById(item.productVariantId);
            if (!variant || variant.productId !== item.productId) {
              throw new NotFoundError("Variante", item.productVariantId);
            }
          }
        }
      }

      await db.transaction(async (tx) => {
        const orderRepoTx = createOrderRepository(tx);
        const order = await orderRepoTx.findByIdForUpdate(id, companyId);
        if (!order) throw new NotFoundError("Ordine", id);
        if (order.status !== "DRAFT") {
          throw new BadRequestError("Solo gli ordini in bozza possono essere modificati");
        }
        if (input.status !== undefined) {
          if (input.status !== "CONFIRMED" && input.status !== "CANCELLED") {
            throw new BadRequestError(
              "In aggiornamento sono consentiti solo status CONFIRMED o CANCELLED"
            );
          }
          await orderRepoTx.update(id, { status: input.status }, companyId);
        }
        if (input.supplierId !== undefined) {
          await orderRepoTx.update(id, { supplierId: input.supplierId }, companyId);
        }
        if (input.customerId !== undefined) {
          await orderRepoTx.update(id, { customerId: input.customerId }, companyId);
        }
        if (input.items !== undefined) {
          await orderRepoTx.deleteItemsByOrderId(id);
          for (const item of input.items) {
            await orderRepoTx.createItem({
              orderId: id,
              productId: item.productId,
              productVariantId: item.productVariantId ?? null,
              quantity: item.quantity.toString(),
              unitPrice: item.unitPrice?.toString() ?? null,
            });
          }
        }
      });
      return this.getById(id, companyId);
    },

    async fulfill(id: string, warehouseId: string, userId: string, companyId: string) {
      const warehouse = await warehouseRepo.findById(warehouseId, companyId);
      if (!warehouse) throw new NotFoundError("Magazzino", warehouseId);

      await db.transaction(async (tx) => {
        const orderRepoTx = createOrderRepository(tx);
        const stockRepoTx = createStockRepository(tx);
        const movementRepoTx = createMovementRepository(tx);
        const productRepoTx = createProductRepository(tx);

        const order = await orderRepoTx.findByIdForUpdate(id, companyId);
        if (!order) throw new NotFoundError("Ordine", id);
        if (order.companyId !== companyId) {
          throw new NotFoundError("Ordine", id);
        }

        if (!(FULFILLABLE_STATUSES as readonly string[]).includes(order.status)) {
          if (order.status === "FULFILLED") {
            throw new BadRequestError("Ordine già evaso");
          }
          if (order.status === "CANCELLED") {
            throw new BadRequestError("Ordine annullato: non può essere evaso");
          }
          throw new BadRequestError(`Stato ordine non evadibile: ${order.status}`);
        }

        const items = await orderRepoTx.findItemsByOrderId(order.id);
        if (items.length === 0) {
          throw new BadRequestError("Ordine senza righe: impossibile evadere");
        }

        for (const item of items) {
          const product = await productRepoTx.findById(item.productId, companyId);
          if (!product) {
            throw new NotFoundError("Prodotto", item.productId);
          }
          const variantId = item.productVariantId ?? null;
          if (variantId) {
            const variant = await productRepoTx.findVariantById(variantId);
            if (!variant || variant.productId !== item.productId) {
              throw new NotFoundError("Variante", variantId);
            }
          }
        }

        if (order.type === "PURCHASE") {
          for (const item of items) {
            const variantId = item.productVariantId ?? null;
            await stockRepoTx.incrementQuantity(
              warehouseId,
              item.productId,
              variantId,
              item.quantity
            );
            await movementRepoTx.create({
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
            const variantId = item.productVariantId ?? null;
            const decremented = await stockRepoTx.decrementQuantity(
              warehouseId,
              item.productId,
              variantId,
              item.quantity
            );
            if (!decremented) {
              throw new BadRequestError(
                `Giacenza insufficiente per prodotto ${item.productId} nel magazzino (richiesto: ${item.quantity})`
              );
            }
            await movementRepoTx.create({
              warehouseId,
              productId: item.productId,
              productVariantId: variantId,
              type: "OUT",
              quantity: item.quantity,
              reason: "SALE",
              relatedOrderId: order.id,
              createdBy: userId,
            });
          }
        }

        const marked = await orderRepoTx.markFulfilledIfEligible(id);
        if (!marked) {
          throw new BadRequestError("Ordine non più evadibile (stato cambiato durante l'operazione)");
        }
      });

      return this.getById(id, companyId);
    },
  };
}

export type OrderService = ReturnType<typeof createOrderService>;
