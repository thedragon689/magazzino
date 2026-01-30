export interface Warehouse {
  id: string;
  companyId: string | null;
  name: string;
  code: string;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}
