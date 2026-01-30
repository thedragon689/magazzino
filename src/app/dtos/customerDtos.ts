export interface CreateCustomerBody {
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  companyId?: string | null;
}

export interface UpdateCustomerBody {
  name?: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  companyId?: string | null;
}

export interface CustomerResponse {
  id: string;
  name: string;
  vatNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  companyId: string | null;
  createdAt: string;
  updatedAt: string;
}
