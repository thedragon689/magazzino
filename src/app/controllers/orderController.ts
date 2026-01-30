import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { OrderService } from "../services/orderService";

function toOrderResponse(row: Record<string, unknown> & { createdAt?: Date; updatedAt?: Date }) {
  const out = { ...row };
  if (out.createdAt) out.createdAt = (out.createdAt as Date).toISOString();
  if (out.updatedAt) out.updatedAt = (out.updatedAt as Date).toISOString();
  if (Array.isArray(out.items)) {
    out.items = (out.items as Array<Record<string, unknown> & { createdAt?: Date; updatedAt?: Date }>).map((i) => {
      const item = { ...i };
      if (item.createdAt) item.createdAt = (item.createdAt as Date).toISOString();
      if (item.updatedAt) item.updatedAt = (item.updatedAt as Date).toISOString();
      return item;
    });
  }
  return out;
}

export function createOrderController(orderService: OrderService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const type = req.query.type as "PURCHASE" | "SALE" | undefined;
      const status = req.query.status as string | undefined;
      const companyId = req.query.companyId as string | undefined;
      const list = await orderService.list({ type, status, companyId });
      res.json(list.map((o) => toOrderResponse({ ...o, items: undefined })));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const order = await orderService.getById(req.params.id);
      res.json(toOrderResponse(order as Record<string, unknown> & { createdAt?: Date; updatedAt?: Date }));
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const order = await orderService.create(req.body, undefined);
      res.status(201).json(toOrderResponse(order as Record<string, unknown> & { createdAt?: Date; updatedAt?: Date }));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const order = await orderService.update(req.params.id, req.body);
      res.json(toOrderResponse(order as Record<string, unknown> & { createdAt?: Date; updatedAt?: Date }));
    },
    async fulfill(req: AuthRequest, res: Response): Promise<void> {
      const userId = req.user?.sub;
      if (!userId) {
        res.status(401).json({ message: "Non autorizzato" });
        return;
      }
      const warehouseId = req.body?.warehouseId ?? req.params.warehouseId;
      const order = await orderService.fulfill(req.params.id, warehouseId, userId);
      res.json(toOrderResponse(order as Record<string, unknown> & { createdAt?: Date; updatedAt?: Date }));
    },
  };
}
