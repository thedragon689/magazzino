export interface Product {
  id: string;
  companyId: string | null;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  unitOfMeasure: string;
  hasVariants: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariant {
  id: string;
  productId: string;
  variantCode: string;
  barcode: string | null;
  createdAt: Date;
  updatedAt: Date;
}
