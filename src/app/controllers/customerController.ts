import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { CustomerService } from "../services/customerService";
import { requireCompanyId } from "../utils/tenant";

function toCustomerResponse(row: { createdAt: Date; updatedAt: Date; [k: string]: unknown }) {
  return {
    ...row,
    createdAt: (row.createdAt as Date).toISOString(),
    updatedAt: (row.updatedAt as Date).toISOString(),
  };
}

export function createCustomerController(customerService: CustomerService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const list = await customerService.list(companyId);
      res.json(list.map(toCustomerResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const c = await customerService.getById(req.params.id, companyId);
      res.json(toCustomerResponse(c));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const created = await customerService.create(req.body, companyId);
      res.status(201).json(toCustomerResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const updated = await customerService.update(req.params.id, req.body, companyId);
      res.json(toCustomerResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      await customerService.delete(req.params.id, companyId);
      res.status(204).send();
    },
  };
}
