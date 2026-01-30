import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { SupplierService } from "../services/supplierService";

function toSupplierResponse(row: { createdAt: Date; updatedAt: Date; [k: string]: unknown }) {
  return {
    ...row,
    createdAt: (row.createdAt as Date).toISOString(),
    updatedAt: (row.updatedAt as Date).toISOString(),
  };
}

export function createSupplierController(supplierService: SupplierService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const companyId = (req.query.companyId as string) ?? undefined;
      const list = await supplierService.list(companyId || undefined);
      res.json(list.map(toSupplierResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const s = await supplierService.getById(req.params.id);
      res.json(toSupplierResponse(s));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const created = await supplierService.create(req.body, undefined);
      res.status(201).json(toSupplierResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const updated = await supplierService.update(req.params.id, req.body);
      res.json(toSupplierResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      await supplierService.delete(req.params.id);
      res.status(204).send();
    },
  };
}
