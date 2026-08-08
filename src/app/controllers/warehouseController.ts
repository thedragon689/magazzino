import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { WarehouseService } from "../services/warehouseService";
import { requireCompanyId } from "../utils/tenant";

function toWarehouseResponse(row: { createdAt: Date; updatedAt: Date; [k: string]: unknown }) {
  return { ...row, createdAt: (row.createdAt as Date).toISOString(), updatedAt: (row.updatedAt as Date).toISOString() };
}

export function createWarehouseController(warehouseService: WarehouseService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const list = await warehouseService.list(companyId);
      res.json(list.map(toWarehouseResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const wh = await warehouseService.getById(req.params.id, companyId);
      res.json(toWarehouseResponse(wh));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const created = await warehouseService.create(req.body, companyId);
      res.status(201).json(toWarehouseResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const updated = await warehouseService.update(req.params.id, req.body, companyId);
      res.json(toWarehouseResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      await warehouseService.delete(req.params.id, companyId);
      res.status(204).send();
    },
  };
}
