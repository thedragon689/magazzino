import { createMovementRepository } from "../repositories/movementRepository";
import { createStockRepository } from "../repositories/stockRepository";
import type { MovementRepository } from "../repositories/movementRepository";
import type { StockRepository } from "../repositories/stockRepository";
import type { WarehouseRepository } from "../repositories/warehouseRepository";
import type { ProductRepository } from "../repositories/productRepository";
import { NotFoundError, BadRequestError } from "../utils/errors";
import type { CreateMovementInput } from "../validators/movementValidators";
import { db } from "../../config/db";
import type { Db } from "../../config/db";

export function createMovementService(
  movementRepo: MovementRepository,
  stockRepo: StockRepository,
  warehouseRepo: WarehouseRepository,
  productRepo: ProductRepository
) {
  return {
    async create(input: CreateMovementInput, userId: string) {
      const warehouse = await warehouseRepo.findById(input.warehouseId);
      if (!warehouse) throw new NotFoundError("Magazzino", input.warehouseId);
      const product = await productRepo.findById(input.productId);
      if (!product) throw new NotFoundError("Prodotto", input.productId);
      if (input.productVariantId) {
        const variant = await productRepo.findVariantById(input.productVariantId);
        if (!variant || variant.productId !== input.productId)
          throw new NotFoundError("Variante", input.productVariantId);
      }

      const quantityStr = input.quantity.toString();
      const variantId = input.productVariantId ?? null;

      if (input.type === "TRANSFER") {
        const fromId = input.fromWarehouseId ?? undefined;
        const toId = input.toWarehouseId ?? undefined;
        if (!fromId || !toId) throw new BadRequestError("TRANSFER richiede fromWarehouseId e toWarehouseId");
        if (fromId === toId) throw new BadRequestError("Magazzino origine e destinazione devono essere diversi");

        const currentLevel = await stockRepo.findLevel(fromId, input.productId, variantId);
        const currentQty = currentLevel ? parseFloat(currentLevel.quantity) : 0;
        if (currentQty < input.quantity) {
          throw new BadRequestError("Giacenza insufficiente per il trasferimento");
        }

        await db.transaction(async (tx: Db) => {
          const movementRepoTx = createMovementRepository(tx);
          const stockRepoTx = createStockRepository(tx);
          await movementRepoTx.create({
            warehouseId: fromId,
            productId: input.productId,
            productVariantId: variantId,
            type: "OUT",
            quantity: quantityStr,
            reason: "TRANSFER",
            fromWarehouseId: fromId,
            toWarehouseId: toId,
            createdBy: userId,
          });
          await movementRepoTx.create({
            warehouseId: toId,
            productId: input.productId,
            productVariantId: variantId,
            type: "IN",
            quantity: quantityStr,
            reason: "TRANSFER",
            fromWarehouseId: fromId,
            toWarehouseId: toId,
            createdBy: userId,
          });
          const newFromQty = (currentQty - input.quantity).toString();
          const toLevel = await stockRepoTx.findLevel(toId, input.productId, variantId);
          const toCurrent = toLevel ? parseFloat(toLevel.quantity) : 0;
          const newToQty = (toCurrent + input.quantity).toString();
          await stockRepoTx.setQuantity(fromId, input.productId, variantId, newFromQty, currentLevel?.minQuantity ?? "0");
          await stockRepoTx.setQuantity(toId, input.productId, variantId, newToQty, toLevel?.minQuantity ?? "0");
        });

        const list = await movementRepo.findRecent(1, { warehouseId: fromId });
        return list[0] ?? null;
      }

      const existingLevel = await stockRepo.findLevel(input.warehouseId, input.productId, variantId);
      const minQty = existingLevel?.minQuantity ?? "0";

      if (input.type === "IN") {
        await stockRepo.addQuantity(input.warehouseId, input.productId, variantId, quantityStr, minQty);
      } else if (input.type === "OUT") {
        const current = await stockRepo.findLevel(input.warehouseId, input.productId, variantId);
        const currentQty = current ? parseFloat(current.quantity) : 0;
        if (currentQty < input.quantity) throw new BadRequestError("Giacenza insufficiente");
        const newQty = (currentQty - input.quantity).toString();
        await stockRepo.setQuantity(input.warehouseId, input.productId, variantId, newQty, minQty);
      }

      const movement = await movementRepo.create({
        warehouseId: input.warehouseId,
        productId: input.productId,
        productVariantId: variantId,
        type: input.type,
        quantity: quantityStr,
        reason: input.reason as "PURCHASE" | "SALE" | "ADJUSTMENT" | "WASTE" | "TRANSFER" | "RETURN" | "OTHER",
        relatedOrderId: input.relatedOrderId ?? null,
        fromWarehouseId: input.fromWarehouseId ?? null,
        toWarehouseId: input.toWarehouseId ?? null,
        createdBy: userId,
      });
      return movement;
    },

    async getRecent(limit: number, filters?: { warehouseId?: string; productId?: string }) {
      return movementRepo.findRecent(limit, filters);
    },
  };
}

export type MovementService = ReturnType<typeof createMovementService>;
