import type {
  AuthResponse,
  CreateMovementBody,
  CreateOrderBody,
  CreateProductBody,
  CreateSupplierBody,
  CreateWarehouseBody,
  Customer,
  Movement,
  Order,
  Product,
  StockLevel,
  Supplier,
  UpdateOrderBody,
  UpdateProductBody,
  UpdateSupplierBody,
  UpdateWarehouseBody,
  Warehouse,
} from "../types/api";

const API_BASE = "/api";

export const AUTH_LOGOUT_EVENT = "auth:logout";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getToken(): string | null {
  return localStorage.getItem("token");
}

function clearSession(): void {
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
}

function toQuery(params?: Record<string, string | number | undefined | null>): string {
  if (!params) return "";
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    q.set(key, String(value));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  opts?: { skipAuthClear?: boolean }
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Non cancellare la sessione su login/register falliti (401 credenziali)
    if (res.status === 401 && !opts?.skipAuthClear) {
      clearSession();
    }
    const payload = data as {
      message?: string;
      details?: Record<string, string[] | undefined> | { body?: Record<string, string[] | undefined> };
    };
    let message = payload.message || `Errore ${res.status}`;
    const details = payload.details;
    if (details && typeof details === "object") {
      const flat =
        "body" in details && details.body && typeof details.body === "object"
          ? details.body
          : (details as Record<string, string[] | undefined>);
      const parts = Object.entries(flat)
        .flatMap(([, msgs]) => (Array.isArray(msgs) ? msgs : []))
        .filter(Boolean);
      if (parts.length) message = parts.join(" · ");
    }
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export const authApi = {
  config: () =>
    api<{ publicRegistration: boolean }>("/auth/config", {}, { skipAuthClear: true }),
  login: (email: string, password: string) =>
    api<AuthResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      { skipAuthClear: true }
    ),
  register: (email: string, password: string) =>
    api<AuthResponse>(
      "/auth/register/public",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
      { skipAuthClear: true }
    ),
};

export const productsApi = {
  list: () => api<Product[]>("/products"),
  get: (id: string) => api<Product>(`/products/${id}`),
  create: (body: CreateProductBody) =>
    api<Product>("/products", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: UpdateProductBody) =>
    api<Product>(`/products/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => api<void>(`/products/${id}`, { method: "DELETE" }),
};

export const warehousesApi = {
  list: () => api<Warehouse[]>("/warehouses"),
  get: (id: string) => api<Warehouse>(`/warehouses/${id}`),
  create: (body: CreateWarehouseBody) =>
    api<Warehouse>("/warehouses", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: UpdateWarehouseBody) =>
    api<Warehouse>(`/warehouses/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => api<void>(`/warehouses/${id}`, { method: "DELETE" }),
};

export const stockApi = {
  list: (params?: { warehouseId?: string; productId?: string; productVariantId?: string }) =>
    api<StockLevel[]>(`/stock${toQuery(params)}`),
  low: (warehouseId?: string) =>
    api<StockLevel[]>(`/stock/low${toQuery({ warehouseId })}`),
};

export const movementsApi = {
  list: (params?: { limit?: number; warehouseId?: string; productId?: string }) =>
    api<Movement[]>(`/movements${toQuery(params)}`),
  create: (body: CreateMovementBody) =>
    api<Movement>("/movements", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const ordersApi = {
  list: (params?: { type?: string; status?: string }) =>
    api<Order[]>(`/orders${toQuery(params)}`),
  get: (id: string) => api<Order>(`/orders/${id}`),
  create: (body: CreateOrderBody) =>
    api<Order>("/orders", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: UpdateOrderBody) =>
    api<Order>(`/orders/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  fulfill: (id: string, warehouseId: string) =>
    api<Order>(`/orders/${id}/fulfill`, {
      method: "POST",
      body: JSON.stringify({ warehouseId }),
    }),
};

export const suppliersApi = {
  list: () => api<Supplier[]>("/suppliers"),
  get: (id: string) => api<Supplier>(`/suppliers/${id}`),
  create: (body: CreateSupplierBody) =>
    api<Supplier>("/suppliers", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: UpdateSupplierBody) =>
    api<Supplier>(`/suppliers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => api<void>(`/suppliers/${id}`, { method: "DELETE" }),
};

export const customersApi = {
  list: () => api<Customer[]>("/customers"),
};

export type {
  AuthResponse,
  AuthUser,
  CreateMovementBody,
  CreateOrderBody,
  CreateProductBody,
  CreateSupplierBody,
  CreateWarehouseBody,
  Customer,
  Movement,
  Order,
  Product,
  StockLevel,
  Supplier,
  Warehouse,
} from "../types/api";
