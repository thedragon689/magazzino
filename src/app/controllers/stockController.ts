import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { StockService } from "../services/stockService";
import { requireCompanyId } from "../utils/tenant";

export function createStockController(stockService: StockService) {
  const toResp = (r: Record<string, unknown>) => {
    const o = { ...r };
    if (o.createdAt) o.createdAt = (o.createdAt as Date).toISOString();
    if (o.updatedAt) o.updatedAt = (o.updatedAt as Date).toISOString();
    return o;
  };
  return {
    async getLevels(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const filters = {
        warehouseId: req.query.warehouseId as string | undefined,
        productId: req.query.productId as string | undefined,
        productVariantId: req.query.productVariantId as string | undefined,
      };
      const list = await stockService.getLevels(filters, companyId);
      res.json(list.map(toResp));
    },
    async getLowStock(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const warehouseId = req.query.warehouseId as string | undefined;
      const list = await stockService.getLowStock(companyId, warehouseId);
      res.json(list.map(toResp));
    },
    async getByWarehouse(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const list = await stockService.getStockByWarehouse(req.params.warehouseId, companyId);
      res.json(list.map(toResp));
    },
  };
}
