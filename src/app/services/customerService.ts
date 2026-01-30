import type { CustomerRepository } from "../repositories/customerRepository";
import { NotFoundError } from "../utils/errors";
import type { CreateCustomerInput, UpdateCustomerInput } from "../validators/customerValidators";

export function createCustomerService(customerRepo: CustomerRepository) {
  return {
    async list(companyId?: string | null) {
      return customerRepo.findAll(companyId);
    },
    async getById(id: string) {
      const c = await customerRepo.findById(id);
      if (!c) throw new NotFoundError("Cliente", id);
      return c;
    },
    async create(input: CreateCustomerInput, companyId?: string | null) {
      return customerRepo.create({
        name: input.name,
        vatNumber: input.vatNumber ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        companyId: input.companyId ?? companyId ?? null,
      });
    },
    async update(id: string, input: UpdateCustomerInput) {
      const c = await customerRepo.findById(id);
      if (!c) throw new NotFoundError("Cliente", id);
      const updated = await customerRepo.update(id, {
        ...input,
        companyId: input.companyId ?? c.companyId,
      });
      if (!updated) throw new NotFoundError("Cliente", id);
      return updated;
    },
    async delete(id: string) {
      const c = await customerRepo.findById(id);
      if (!c) throw new NotFoundError("Cliente", id);
      await customerRepo.delete(id);
      return { deleted: true };
    },
  };
}

export type CustomerService = ReturnType<typeof createCustomerService>;
