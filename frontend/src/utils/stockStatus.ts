export type StockStatus = "ok" | "reorder" | "critical";

/** Semaforo: critical < min, reorder < 1.5×min, altrimenti ok. */
export function getStockStatus(quantity: number, minQuantity: number): StockStatus {
  if (minQuantity <= 0) {
    if (quantity <= 0) return "critical";
    return "ok";
  }
  if (quantity < minQuantity) return "critical";
  if (quantity < minQuantity * 1.5) return "reorder";
  return "ok";
}

export function parseQty(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (value == null || value === "") return 0;
  // Accetta "12,5" (locale IT) oltre a "12.5"
  const n = parseFloat(String(value).trim().replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** Visualizzazione quantità senza zeri inutili (es. 25.0000 → 25, 1.2500 → 1,25). */
export function formatQty(value: string | number | null | undefined): string {
  const n = parseQty(value);
  return new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: 4,
    minimumFractionDigits: 0,
  }).format(n);
}

/** Parsing sicuro da input number: evita NaN e quantità ≤ 0. */
export function parsePositiveQty(raw: string, fallback = 1): number {
  const n = parseQty(raw);
  return n > 0 ? n : fallback;
}

/** Fill 0–1 relative to a soft capacity of max(2×min, qty, 1). */
export function getFillRatio(quantity: number, minQuantity: number): number {
  const capacity = Math.max(minQuantity * 2, quantity, 1);
  return Math.min(1, Math.max(0, quantity / capacity));
}

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  ok: "Ottimale",
  reorder: "Da riordinare",
  critical: "Sotto scorta",
};
