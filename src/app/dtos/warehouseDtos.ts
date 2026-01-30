export interface CreateWarehouseBody {
  name: string;
  code: string;
  address?: string;
  companyId?: string | null;
}

export interface UpdateWarehouseBody {
  name?: string;
  code?: string;
  address?: string;
  companyId?: string | null;
}

export interface WarehouseResponse {
  id: string;
  name: string;
  code: string;
  address: string | null;
  companyId: string | null;
  createdAt: string;
  updatedAt: string;
}
