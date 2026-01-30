import type { SupplierRepository } from "../repositories/supplierRepository";
import { NotFoundError } from "../utils/errors";
import type { CreateSupplierInput, UpdateSupplierInput } from "../validators/supplierValidators";

export function createSupplierService(supplierRepo: SupplierRepository) {
  return {
    async list(companyId?: string | null) {
      return supplierRepo.findAll(companyId);
    },
    async getById(id: string) {
      const s = await supplierRepo.findById(id);
      if (!s) throw new NotFoundError("Fornitore", id);
      return s;
    },
    async create(input: CreateSupplierInput, companyId?: string | null) {
      return supplierRepo.create({
        name: input.name,
        vatNumber: input.vatNumber ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        companyId: input.companyId ?? companyId ?? null,
      });
    },
    async update(id: string, input: UpdateSupplierInput) {
      const s = await supplierRepo.findById(id);
      if (!s) throw new NotFoundError("Fornitore", id);
      const updated = await supplierRepo.update(id, {
        ...input,
        companyId: input.companyId ?? s.companyId,
      });
      if (!updated) throw new NotFoundError("Fornitore", id);
      return updated;
    },
    async delete(id: string) {
      const s = await supplierRepo.findById(id);
      if (!s) throw new NotFoundError("Fornitore", id);
      await supplierRepo.delete(id);
      return { deleted: true };
    },
  };
}

export type SupplierService = ReturnType<typeof createSupplierService>;
