import { createMovementRepository } from "../repositories/movementRepository";
import { createStockRepository } from "../repositories/stockRepository";
import type { MovementRepository } from "../repositories/movementRepository";
import type { StockRepository } from "../repositories/stockRepository";
import type { WarehouseRepository } from "../repositories/warehouseRepository";
import type { ProductRepository } from "../repositories/productRepository";
import { NotFoundError, BadRequestError } from "../utils/errors";
import type { CreateMovementInput } from "../validators/movementValidators";
import { db } from "../../config/db";

export function createMovementService(
  movementRepo: MovementRepository,
  _stockRepo: StockRepository,
  warehouseRepo: WarehouseRepository,
  productRepo: ProductRepository
) {
  return {
    async create(input: CreateMovementInput, userId: string, companyId: string) {
      const warehouse = await warehouseRepo.findById(input.warehouseId, companyId);
      if (!warehouse) throw new NotFoundError("Magazzino", input.warehouseId);
      const product = await productRepo.findById(input.productId, companyId);
      if (!product) throw new NotFoundError("Prodotto", input.productId);
      if (input.productVariantId) {
        const variant = await productRepo.findVariantById(input.productVariantId);
        if (!variant || variant.productId !== input.productId)
          throw new NotFoundError("Variante", input.productVariantId);
      }

      const quantityStr = input.quantity.toString();
      const variantId = input.productVariantId ?? null;
      const reason = input.reason as
        | "PURCHASE"
        | "SALE"
        | "ADJUSTMENT"
        | "WASTE"
        | "TRANSFER"
        | "RETURN"
        | "OTHER";

      if (input.type === "TRANSFER") {
        const fromId = input.fromWarehouseId ?? undefined;
        const toId = input.toWarehouseId ?? undefined;
        if (!fromId || !toId)
          throw new BadRequestError("TRANSFER richiede fromWarehouseId e toWarehouseId");
        if (fromId === toId)
          throw new BadRequestError("Magazzino origine e destinazione devono essere diversi");

        const fromWh = await warehouseRepo.findById(fromId, companyId);
        if (!fromWh) throw new NotFoundError("Magazzino", fromId);
        const toWh = await warehouseRepo.findById(toId, companyId);
        if (!toWh) throw new NotFoundError("Magazzino", toId);

        return db.transaction(async (tx) => {
          const movementRepoTx = createMovementRepository(tx);
          const stockRepoTx = createStockRepository(tx);

          // Stable lock order to avoid deadlocks between concurrent transfers
          if (fromId < toId) {
            await stockRepoTx.findLevelForUpdate(fromId, input.productId, variantId);
            await stockRepoTx.findLevelForUpdate(toId, input.productId, variantId);
          } else {
            await stockRepoTx.findLevelForUpdate(toId, input.productId, variantId);
            await stockRepoTx.findLevelForUpdate(fromId, input.productId, variantId);
          }

          const decremented = await stockRepoTx.decrementQuantity(
            fromId,
            input.productId,
            variantId,
            quantityStr
          );
          if (!decremented) {
            throw new BadRequestError("Giacenza insufficiente per il trasferimento");
          }

          await stockRepoTx.incrementQuantity(toId, input.productId, variantId, quantityStr);

          const outMovement = await movementRepoTx.create({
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

          return outMovement;
        });
      }

      return db.transaction(async (tx) => {
        const movementRepoTx = createMovementRepository(tx);
        const stockRepoTx = createStockRepository(tx);

        if (input.type === "IN") {
          await stockRepoTx.incrementQuantity(
            input.warehouseId,
            input.productId,
            variantId,
            quantityStr
          );
        } else if (input.type === "OUT") {
          const decremented = await stockRepoTx.decrementQuantity(
            input.warehouseId,
            input.productId,
            variantId,
            quantityStr
          );
          if (!decremented) throw new BadRequestError("Giacenza insufficiente");
        }

        return movementRepoTx.create({
          warehouseId: input.warehouseId,
          productId: input.productId,
          productVariantId: variantId,
          type: input.type,
          quantity: quantityStr,
          reason,
          relatedOrderId: input.relatedOrderId ?? null,
          fromWarehouseId: input.fromWarehouseId ?? null,
          toWarehouseId: input.toWarehouseId ?? null,
          createdBy: userId,
        });
      });
    },

    async getRecent(
      limit: number,
      filters: { warehouseId?: string; productId?: string },
      companyId: string
    ) {
      return movementRepo.findRecent(limit, { ...filters, companyId });
    },
  };
}

export type MovementService = ReturnType<typeof createMovementService>;
