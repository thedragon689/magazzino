export type MovementType = "IN" | "OUT" | "TRANSFER";

export type MovementReason =
  | "PURCHASE"
  | "SALE"
  | "ADJUSTMENT"
  | "WASTE"
  | "TRANSFER"
  | "RETURN"
  | "OTHER";

export interface Movement {
  id: string;
  warehouseId: string;
  productId: string;
  productVariantId: string | null;
  type: MovementType;
  quantity: string;
  reason: MovementReason;
  relatedOrderId: string | null;
  fromWarehouseId: string | null;
  toWarehouseId: string | null;
  createdAt: Date;
  createdBy: string;
}
