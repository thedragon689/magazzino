export interface CreateSupplierBody {
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface UpdateSupplierBody {
  name?: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface SupplierResponse {
  id: string;
  name: string;
  vatNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}
