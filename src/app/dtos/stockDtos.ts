export interface StockQuery {
  warehouseId?: string;
  productId?: string;
  productVariantId?: string;
}

export interface StockLevelResponse {
  id: string;
  warehouseId: string;
  productId: string;
  productVariantId: string | null;
  quantity: string;
  minQuantity: string;
  warehouseName?: string;
  productName?: string;
  productSku?: string;
  variantCode?: string;
  isLowStock?: boolean;
  createdAt: string;
  updatedAt: string;
}
