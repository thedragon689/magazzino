/** Tipi allineati alle response/DTO del backend (JSON ISO dates). */

export type UserRole = "ADMIN" | "OPERATOR" | "WAREHOUSE" | "VIEWER";

export type OrderType = "PURCHASE" | "SALE";

export type OrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "PARTIALLY_FULFILLED"
  | "FULFILLED"
  | "CANCELLED";

export type MovementType = "IN" | "OUT" | "TRANSFER";

export type MovementReason =
  | "PURCHASE"
  | "SALE"
  | "ADJUSTMENT"
  | "WASTE"
  | "TRANSFER"
  | "RETURN"
  | "OTHER";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole | string;
  companyId: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface Product {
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
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  productId: string;
  variantCode: string;
  barcode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductBody {
  sku: string;
  name: string;
  description?: string;
  category?: string;
  unitOfMeasure?: string;
  hasVariants?: boolean;
}

export type UpdateProductBody = Partial<CreateProductBody>;

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string | null;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWarehouseBody {
  name: string;
  code: string;
  address?: string;
}

export type UpdateWarehouseBody = Partial<CreateWarehouseBody>;

export interface Supplier {
  id: string;
  name: string;
  vatNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierBody {
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export type UpdateSupplierBody = Partial<CreateSupplierBody>;

export interface Customer {
  id: string;
  name: string;
  vatNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  companyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockLevel {
  id: string;
  warehouseId: string;
  productId: string;
  productVariantId: string | null;
  quantity: string;
  minQuantity: string;
  warehouseName?: string | null;
  productName?: string | null;
  productSku?: string | null;
  variantCode?: string | null;
  isLowStock?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Movement {
  id: string;
  warehouseId: string;
  productId: string;
  productVariantId: string | null;
  type: MovementType | string;
  quantity: string;
  reason: MovementReason | string;
  relatedOrderId: string | null;
  fromWarehouseId: string | null;
  toWarehouseId: string | null;
  createdAt: string;
  createdBy: string;
  warehouseName?: string | null;
  productName?: string | null;
  productSku?: string | null;
}

export interface CreateMovementBody {
  warehouseId: string;
  productId: string;
  productVariantId?: string | null;
  type: MovementType;
  quantity: number;
  reason: MovementReason | string;
  relatedOrderId?: string | null;
  fromWarehouseId?: string | null;
  toWarehouseId?: string | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productVariantId: string | null;
  quantity: string;
  unitPrice: string | null;
  productName?: string | null;
  productSku?: string | null;
  variantCode?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  type: OrderType | string;
  status: OrderStatus | string;
  supplierId: string | null;
  customerId: string | null;
  companyId: string;
  items?: OrderItem[];
  supplierName?: string | null;
  customerName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItemInput {
  productId: string;
  productVariantId?: string | null;
  quantity: number;
  unitPrice?: number | null;
}

export interface CreateOrderBody {
  type: OrderType;
  supplierId?: string | null;
  customerId?: string | null;
  items: OrderItemInput[];
}

export interface UpdateOrderBody {
  status?: "CONFIRMED" | "CANCELLED";
  supplierId?: string | null;
  customerId?: string | null;
  items?: OrderItemInput[];
}
