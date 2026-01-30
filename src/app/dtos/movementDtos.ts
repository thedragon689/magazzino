export interface CreateMovementBody {
  warehouseId: string;
  productId: string;
  productVariantId?: string | null;
  type: "IN" | "OUT" | "TRANSFER";
  quantity: number;
  reason: string;
  relatedOrderId?: string | null;
  fromWarehouseId?: string | null;
  toWarehouseId?: string | null;
}

export interface MovementResponse {
  id: string;
  warehouseId: string;
  productId: string;
  productVariantId: string | null;
  type: string;
  quantity: string;
  reason: string;
  relatedOrderId: string | null;
  fromWarehouseId: string | null;
  toWarehouseId: string | null;
  createdAt: string;
  createdBy: string;
  warehouseName?: string;
  productName?: string;
  productSku?: string;
}
