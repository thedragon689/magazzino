import type { CustomerRepository } from "../repositories/customerRepository";
import { NotFoundError } from "../utils/errors";
import type { CreateCustomerInput, UpdateCustomerInput } from "../validators/customerValidators";

export function createCustomerService(customerRepo: CustomerRepository) {
  return {
    async list(companyId: string) {
      return customerRepo.findAll(companyId);
    },
    async getById(id: string, companyId: string) {
      const c = await customerRepo.findById(id, companyId);
      if (!c) throw new NotFoundError("Cliente", id);
      return c;
    },
    async create(input: CreateCustomerInput, companyId: string) {
      return customerRepo.create({
        name: input.name,
        vatNumber: input.vatNumber ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        companyId,
      });
    },
    async update(id: string, input: UpdateCustomerInput, companyId: string) {
      const c = await customerRepo.findById(id, companyId);
      if (!c) throw new NotFoundError("Cliente", id);
      const updated = await customerRepo.update(id, companyId, {
        name: input.name,
        vatNumber: input.vatNumber,
        email: input.email,
        phone: input.phone,
        address: input.address,
      });
      if (!updated) throw new NotFoundError("Cliente", id);
      return updated;
    },
    async delete(id: string, companyId: string) {
      const c = await customerRepo.findById(id, companyId);
      if (!c) throw new NotFoundError("Cliente", id);
      await customerRepo.delete(id, companyId);
      return { deleted: true };
    },
  };
}

export type CustomerService = ReturnType<typeof createCustomerService>;
