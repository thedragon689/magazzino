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
      const code = input.code.trim().toUpperCase();
      const existing = await warehouseRepo.findByCode(code, companyId);
      if (existing) throw new ConflictError(`Codice magazzino già esistente: ${code}`);
      return warehouseRepo.create({
        name: input.name.trim(),
        code,
        address: input.address?.trim() ? input.address.trim() : null,
        companyId,
      });
    },

    async update(id: string, input: UpdateWarehouseInput, companyId: string) {
      const wh = await warehouseRepo.findById(id, companyId);
      if (!wh) throw new NotFoundError("Magazzino", id);
      const code =
        input.code !== undefined ? input.code.trim().toUpperCase() : undefined;
      if (code !== undefined) {
        const existing = await warehouseRepo.findByCode(code, companyId);
        if (existing && existing.id !== id) {
          throw new ConflictError(`Codice magazzino già esistente: ${code}`);
        }
      }
      const updated = await warehouseRepo.update(id, companyId, {
        name: input.name !== undefined ? input.name.trim() : undefined,
        code,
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
