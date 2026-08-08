export interface OrderItemInput {
  productId: string;
  productVariantId?: string | null;
  quantity: number;
  unitPrice?: number | null;
}

export interface CreateOrderBody {
  type: "PURCHASE" | "SALE";
  supplierId?: string | null;
  customerId?: string | null;
  items: OrderItemInput[];
}

export interface UpdateOrderBody {
  /** Solo CONFIRMED | CANCELLED da DRAFT. FULFILLED solo via POST /orders/:id/fulfill */
  status?: "CONFIRMED" | "CANCELLED";
  supplierId?: string | null;
  customerId?: string | null;
  items?: OrderItemInput[];
}

export interface OrderItemResponse {
  id: string;
  orderId: string;
  productId: string;
  productVariantId: string | null;
  quantity: string;
  unitPrice: string | null;
  productName?: string;
  productSku?: string;
  variantCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderResponse {
  id: string;
  type: string;
  status: string;
  supplierId: string | null;
  customerId: string | null;
  companyId: string;
  items?: OrderItemResponse[];
  supplierName?: string;
  customerName?: string;
  createdAt: string;
  updatedAt: string;
}
