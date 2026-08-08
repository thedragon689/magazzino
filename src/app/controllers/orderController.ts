import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { OrderService } from "../services/orderService";
import { requireCompanyId } from "../utils/tenant";

function toOrderResponse(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row };
  if (out.createdAt instanceof Date) out.createdAt = out.createdAt.toISOString();
  if (out.updatedAt instanceof Date) out.updatedAt = out.updatedAt.toISOString();
  if (Array.isArray(out.items)) {
    out.items = (out.items as Array<Record<string, unknown>>).map((i) => {
      const item: Record<string, unknown> = { ...i };
      if (item.createdAt instanceof Date) item.createdAt = item.createdAt.toISOString();
      if (item.updatedAt instanceof Date) item.updatedAt = item.updatedAt.toISOString();
      return item;
    });
  }
  return out;
}

export function createOrderController(orderService: OrderService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const type = req.query.type as "PURCHASE" | "SALE" | undefined;
      const status = req.query.status as string | undefined;
      const list = await orderService.list({ type, status, companyId });
      res.json(list.map((o) => toOrderResponse({ ...o, items: undefined })));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const order = await orderService.getById(req.params.id, companyId);
      res.json(toOrderResponse(order as Record<string, unknown>));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const order = await orderService.create(req.body, companyId);
      res.status(201).json(toOrderResponse(order as Record<string, unknown>));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const order = await orderService.update(req.params.id, req.body, companyId);
      res.json(toOrderResponse(order as Record<string, unknown>));
    },
    async fulfill(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const userId = req.user?.sub;
      if (!userId) {
        res.status(401).json({ message: "Non autorizzato" });
        return;
      }
      const warehouseId = req.body?.warehouseId ?? req.params.warehouseId;
      const order = await orderService.fulfill(req.params.id, warehouseId, userId, companyId);
      res.json(toOrderResponse(order as Record<string, unknown>));
    },
  };
}
