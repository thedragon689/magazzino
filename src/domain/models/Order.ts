export type OrderType = "PURCHASE" | "SALE";

export type OrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "PARTIALLY_FULFILLED"
  | "FULFILLED"
  | "CANCELLED";

export interface Order {
  id: string;
  companyId: string | null;
  type: OrderType;
  supplierId: string | null;
  customerId: string | null;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productVariantId: string | null;
  quantity: string;
  unitPrice: string | null;
  createdAt: Date;
  updatedAt: Date;
}
