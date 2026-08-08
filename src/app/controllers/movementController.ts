import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { MovementService } from "../services/movementService";
import { requireCompanyId } from "../utils/tenant";

export function createMovementController(movementService: MovementService) {
  const toResp = (r: Record<string, unknown>) => {
    const o = { ...r };
    if (o.createdAt) o.createdAt = (o.createdAt as Date).toISOString();
    return o;
  };
  return {
    async create(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const userId = req.user?.sub;
      if (!userId) {
        res.status(401).json({ message: "Non autorizzato" });
        return;
      }
      const movement = await movementService.create(req.body, userId, companyId);
      res.status(201).json(toResp(movement as Record<string, unknown>));
    },
    async getRecent(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const limit = Math.min(parseInt((req.query.limit as string) || "50", 10) || 50, 100);
      const warehouseId = req.query.warehouseId as string | undefined;
      const productId = req.query.productId as string | undefined;
      const list = await movementService.getRecent(limit, { warehouseId, productId }, companyId);
      res.json(list.map(toResp));
    },
  };
}
