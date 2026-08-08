import type { SupplierRepository } from "../repositories/supplierRepository";
import { NotFoundError } from "../utils/errors";
import type { CreateSupplierInput, UpdateSupplierInput } from "../validators/supplierValidators";

export function createSupplierService(supplierRepo: SupplierRepository) {
  return {
    async list(companyId: string) {
      return supplierRepo.findAll(companyId);
    },
    async getById(id: string, companyId: string) {
      const s = await supplierRepo.findById(id, companyId);
      if (!s) throw new NotFoundError("Fornitore", id);
      return s;
    },
    async create(input: CreateSupplierInput, companyId: string) {
      return supplierRepo.create({
        name: input.name,
        vatNumber: input.vatNumber ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        companyId,
      });
    },
    async update(id: string, input: UpdateSupplierInput, companyId: string) {
      const s = await supplierRepo.findById(id, companyId);
      if (!s) throw new NotFoundError("Fornitore", id);
      const updated = await supplierRepo.update(id, companyId, {
        name: input.name,
        vatNumber: input.vatNumber,
        email: input.email,
        phone: input.phone,
        address: input.address,
      });
      if (!updated) throw new NotFoundError("Fornitore", id);
      return updated;
    },
    async delete(id: string, companyId: string) {
      const s = await supplierRepo.findById(id, companyId);
      if (!s) throw new NotFoundError("Fornitore", id);
      await supplierRepo.delete(id, companyId);
      return { deleted: true };
    },
  };
}

export type SupplierService = ReturnType<typeof createSupplierService>;
