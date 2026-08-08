export interface Warehouse {
  id: string;
  companyId: string;
  name: string;
  code: string;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}
