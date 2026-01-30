import type { StockRepository } from "../repositories/stockRepository";
import type { StockQueryInput } from "../validators/stockValidators";

export function createStockService(stockRepo: StockRepository) {
  return {
    async getLevels(filters: StockQueryInput) {
      const rows = await stockRepo.findLevels({
        warehouseId: filters.warehouseId,
        productId: filters.productId,
        productVariantId: filters.productVariantId,
      });
      return rows.map((r) => ({
        ...r,
        isLowStock: parseFloat(r.quantity) < parseFloat(r.minQuantity),
      }));
    },

    async getLowStock(warehouseId?: string) {
      return stockRepo.findLowStock(warehouseId);
    },

    async getStockByWarehouse(warehouseId: string) {
      return stockRepo.findLevels({ warehouseId });
    },
  };
}

export type StockService = ReturnType<typeof createStockService>;
