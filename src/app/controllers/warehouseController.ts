import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { WarehouseService } from "../services/warehouseService";

function toWarehouseResponse(row: { createdAt: Date; updatedAt: Date; [k: string]: unknown }) {
  return { ...row, createdAt: (row.createdAt as Date).toISOString(), updatedAt: (row.updatedAt as Date).toISOString() };
}

export function createWarehouseController(warehouseService: WarehouseService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const companyId = (req.query.companyId as string) ?? undefined;
      const list = await warehouseService.list(companyId || undefined);
      res.json(list.map(toWarehouseResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const wh = await warehouseService.getById(req.params.id);
      res.json(toWarehouseResponse(wh));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const created = await warehouseService.create(req.body, undefined);
      res.status(201).json(toWarehouseResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const updated = await warehouseService.update(req.params.id, req.body);
      res.json(toWarehouseResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      await warehouseService.delete(req.params.id);
      res.status(204).send();
    },
  };
}
