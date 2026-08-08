export interface StockLevel {
  id: string;
  warehouseId: string;
  productId: string;
  productVariantId: string | null;
  quantity: string;
  minQuantity: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockLevelWithDetails extends StockLevel {
  productName?: string;
  productSku?: string;
  variantCode?: string;
  warehouseName?: string;
  isLowStock?: boolean;
}
