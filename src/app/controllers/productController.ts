import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware";
import type { ProductService } from "../services/productService";
import { requireCompanyId } from "../utils/tenant";

function toProductResponse(row: any) {
  return {
    ...row,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
  };
}

export function createProductController(productService: ProductService) {
  return {
    async list(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const list = await productService.list(companyId);
      res.json(list.map(toProductResponse));
    },
    async getById(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const product = await productService.getById(req.params.id, companyId);
      const out = toProductResponse(product);
      if (Array.isArray((product as { variants?: unknown[] }).variants)) {
        (out as { variants?: unknown[] }).variants = (product as { variants: unknown[] }).variants.map((v: any) => ({
          ...v,
          createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : v.createdAt,
          updatedAt: v.updatedAt instanceof Date ? v.updatedAt.toISOString() : v.updatedAt,
        }));
      }
      res.json(out);
    },
    async create(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const created = await productService.create(req.body, companyId);
      res.status(201).json(toProductResponse(created));
    },
    async update(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const updated = await productService.update(req.params.id, req.body, companyId);
      res.json(toProductResponse(updated));
    },
    async delete(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      await productService.delete(req.params.id, companyId);
      res.status(204).send();
    },
    async createVariant(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const { productId } = req.params;
      const { variantCode, barcode } = req.body;
      const created = await productService.createVariant(productId, variantCode, barcode, companyId);
      res.status(201).json({
        ...created,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      });
    },
    async updateVariant(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      const { productId, variantId } = req.params;
      const updated = await productService.updateVariant(productId, variantId, req.body, companyId);
      res.json({
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      });
    },
    async deleteVariant(req: AuthRequest, res: Response): Promise<void> {
      const companyId = requireCompanyId(req.user);
      await productService.deleteVariant(req.params.productId, req.params.variantId, companyId);
      res.status(204).send();
    },
  };
}
