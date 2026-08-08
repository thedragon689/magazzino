export interface CreateWarehouseBody {
  name: string;
  code: string;
  address?: string;
}

export interface UpdateWarehouseBody {
  name?: string;
  code?: string;
  address?: string;
}

export interface WarehouseResponse {
  id: string;
  name: string;
  code: string;
  address: string | null;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}
