import type { StockRepository } from "../repositories/stockRepository";
import type { StockQueryInput } from "../validators/stockValidators";

export function createStockService(stockRepo: StockRepository) {
  return {
    async getLevels(filters: StockQueryInput, companyId: string) {
      const rows = await stockRepo.findLevels({
        companyId,
        warehouseId: filters.warehouseId,
        productId: filters.productId,
        productVariantId: filters.productVariantId,
      });
      return rows.map((r) => ({
        ...r,
        isLowStock: parseFloat(r.quantity) < parseFloat(r.minQuantity),
      }));
    },

    async getLowStock(companyId: string, warehouseId?: string) {
      return stockRepo.findLowStock(companyId, warehouseId);
    },

    async getStockByWarehouse(warehouseId: string, companyId: string) {
      return stockRepo.findLevels({ companyId, warehouseId });
    },
  };
}

export type StockService = ReturnType<typeof createStockService>;
