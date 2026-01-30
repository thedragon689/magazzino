const API_BASE = "/api";

function getToken(): string | null {
  return localStorage.getItem("token");
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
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
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || `Errore ${res.status}`);
  }
  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    api<{ token: string; user: { id: string; email: string; role: string } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string) =>
    api<{ token: string; user: { id: string; email: string; role: string } }>("/auth/register/public", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
};

export const productsApi = {
  list: () => api<Array<Record<string, unknown>>>("/products"),
  get: (id: string) => api<Record<string, unknown>>(`/products/${id}`),
  create: (body: Record<string, unknown>) =>
    api<Record<string, unknown>>("/products", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, unknown>) =>
    api<Record<string, unknown>>(`/products/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => api<unknown>(`/products/${id}`, { method: "DELETE" }),
};

export const warehousesApi = {
  list: () => api<Array<Record<string, unknown>>>("/warehouses"),
  get: (id: string) => api<Record<string, unknown>>(`/warehouses/${id}`),
  create: (body: Record<string, unknown>) =>
    api<Record<string, unknown>>("/warehouses", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, unknown>) =>
    api<Record<string, unknown>>(`/warehouses/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => api<unknown>(`/warehouses/${id}`, { method: "DELETE" }),
};

export const stockApi = {
  list: (params?: { warehouseId?: string; productId?: string }) => {
    const q = new URLSearchParams(params as Record<string, string>).toString();
    return api<Array<Record<string, unknown>>>(`/stock${q ? `?${q}` : ""}`);
  },
  low: (warehouseId?: string) =>
    api<Array<Record<string, unknown>>>(`/stock/low${warehouseId ? `?warehouseId=${warehouseId}` : ""}`),
};

export const movementsApi = {
  list: (params?: { limit?: number; warehouseId?: string }) => {
    const q = new URLSearchParams(
      params as unknown as Record<string, string>
    ).toString();
    return api<Array<Record<string, unknown>>>(`/movements${q ? `?${q}` : ""}`);
  },
  create: (body: {
    warehouseId: string;
    productId: string;
    productVariantId?: string | null;
    type: "IN" | "OUT" | "TRANSFER";
    quantity: number;
    reason: string;
    fromWarehouseId?: string | null;
    toWarehouseId?: string | null;
  }) =>
    api<Record<string, unknown>>("/movements", {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const ordersApi = {
  list: (params?: { type?: string; status?: string }) => {
    const q = new URLSearchParams(params as Record<string, string>).toString();
    return api<Array<Record<string, unknown>>>(`/orders${q ? `?${q}` : ""}`);
  },
  get: (id: string) => api<Record<string, unknown>>(`/orders/${id}`),
  create: (body: Record<string, unknown>) =>
    api<Record<string, unknown>>("/orders", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, unknown>) =>
    api<Record<string, unknown>>(`/orders/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  fulfill: (id: string, warehouseId: string) =>
    api<Record<string, unknown>>(`/orders/${id}/fulfill`, {
      method: "POST",
      body: JSON.stringify({ warehouseId }),
    }),
};

export const suppliersApi = {
  list: () => api<Array<Record<string, unknown>>>("/suppliers"),
  get: (id: string) => api<Record<string, unknown>>(`/suppliers/${id}`),
  create: (body: Record<string, unknown>) =>
    api<Record<string, unknown>>("/suppliers", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, unknown>) =>
    api<Record<string, unknown>>(`/suppliers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => api<unknown>(`/suppliers/${id}`, { method: "DELETE" }),
};

export const customersApi = {
  list: () => api<Array<Record<string, unknown>>>("/customers"),
};
