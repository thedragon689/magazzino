import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { SupplierService } from "../services/supplierService";
import { requireCompanyId } from "../utils/tenant";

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
      const companyId = requireCompanyId(req.user);
      const list = await supplierService.list(companyId);
      res.json(list.map(toSupplierResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const s = await supplierService.getById(req.params.id, companyId);
      res.json(toSupplierResponse(s));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const created = await supplierService.create(req.body, companyId);
      res.status(201).json(toSupplierResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const updated = await supplierService.update(req.params.id, req.body, companyId);
      res.json(toSupplierResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      await supplierService.delete(req.params.id, companyId);
      res.status(204).send();
    },
  };
}
