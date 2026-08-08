export interface CreateProductBody {
  sku: string;
  name: string;
  description?: string;
  category?: string;
  unitOfMeasure?: string;
  hasVariants?: boolean;
}

export type UpdateProductBody = Partial<CreateProductBody>;

export interface CreateProductVariantBody {
  variantCode: string;
  barcode?: string;
}

export interface UpdateProductVariantBody {
  variantCode?: string;
  barcode?: string;
}

export interface ProductResponse {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  unitOfMeasure: string;
  hasVariants: boolean;
  companyId: string;
  createdAt: string;
  updatedAt: string;
  variants?: ProductVariantResponse[];
}

export interface ProductVariantResponse {
  id: string;
  productId: string;
  variantCode: string;
  barcode: string | null;
  createdAt: string;
  updatedAt: string;
}
