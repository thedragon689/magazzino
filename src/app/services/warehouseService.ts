import type { WarehouseRepository } from "../repositories/warehouseRepository";
import { NotFoundError, ConflictError } from "../utils/errors";
import type { CreateWarehouseInput, UpdateWarehouseInput } from "../validators/warehouseValidators";

export function createWarehouseService(warehouseRepo: WarehouseRepository) {
  return {
    async list(companyId: string) {
      return warehouseRepo.findAll(companyId);
    },

    async getById(id: string, companyId: string) {
      const wh = await warehouseRepo.findById(id, companyId);
      if (!wh) throw new NotFoundError("Magazzino", id);
      return wh;
    },

    async create(input: CreateWarehouseInput, companyId: string) {
      const existing = await warehouseRepo.findByCode(input.code, companyId);
      if (existing) throw new ConflictError("Codice magazzino già esistente");
      return warehouseRepo.create({
        name: input.name,
        code: input.code,
        address: input.address ?? null,
        companyId,
      });
    },

    async update(id: string, input: UpdateWarehouseInput, companyId: string) {
      const wh = await warehouseRepo.findById(id, companyId);
      if (!wh) throw new NotFoundError("Magazzino", id);
      if (input.code !== undefined) {
        const existing = await warehouseRepo.findByCode(input.code, companyId);
        if (existing && existing.id !== id) throw new ConflictError("Codice magazzino già esistente");
      }
      const updated = await warehouseRepo.update(id, companyId, {
        name: input.name,
        code: input.code,
        address: input.address,
      });
      if (!updated) throw new NotFoundError("Magazzino", id);
      return updated;
    },

    async delete(id: string, companyId: string) {
      const wh = await warehouseRepo.findById(id, companyId);
      if (!wh) throw new NotFoundError("Magazzino", id);
      await warehouseRepo.delete(id, companyId);
      return { deleted: true };
    },
  };
}

export type WarehouseService = ReturnType<typeof createWarehouseService>;
