import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { CustomerService } from "../services/customerService";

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
      const companyId = (req.query.companyId as string) ?? undefined;
      const list = await customerService.list(companyId || undefined);
      res.json(list.map(toCustomerResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const c = await customerService.getById(req.params.id);
      res.json(toCustomerResponse(c));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const created = await customerService.create(req.body, undefined);
      res.status(201).json(toCustomerResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const updated = await customerService.update(req.params.id, req.body);
      res.json(toCustomerResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      await customerService.delete(req.params.id);
      res.status(204).send();
    },
  };
}
