import type { Movement } from "../types/api";

/** Conta prelievi (OUT) per prodotto e normalizza 0–1. */
export function pickFrequencyByProduct(
  movements: Movement[],
  options?: { onlySale?: boolean }
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const m of movements) {
    if (m.type !== "OUT") continue;
    if (options?.onlySale && m.reason !== "SALE") continue;
    const qty = Math.abs(parseFloat(m.quantity) || 0);
    counts.set(m.productId, (counts.get(m.productId) ?? 0) + (qty || 1));
  }
  let max = 0;
  for (const v of counts.values()) max = Math.max(max, v);
  const normalized = new Map<string, number>();
  for (const [id, v] of counts) {
    normalized.set(id, max > 0 ? v / max : 0);
  }
  return normalized;
}

/** Serie temporale OUT per sparkline (più recenti a destra). */
export function sparklineSeriesForProduct(
  movements: Movement[],
  productId: string,
  maxPoints = 12
): number[] {
  const outs = movements
    .filter((m) => m.productId === productId && m.type === "OUT")
    .slice()
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((m) => Math.abs(parseFloat(m.quantity) || 0));
  if (outs.length === 0) return [0];
  return outs.slice(-maxPoints);
}

/** Interpola heat 0–1 → verde / ambra / rosso (CSS rgb). */
export function heatColor(t: number): string {
  const x = Math.min(1, Math.max(0, t));
  if (x < 0.5) {
    const u = x / 0.5;
    const r = Math.round(52 + u * (251 - 52));
    const g = Math.round(211 + u * (191 - 211));
    const b = Math.round(153 + u * (36 - 153));
    return `rgb(${r},${g},${b})`;
  }
  const u = (x - 0.5) / 0.5;
  const r = Math.round(251 + u * (248 - 251));
  const g = Math.round(191 + u * (113 - 191));
  const b = Math.round(36 + u * (113 - 36));
  return `rgb(${r},${g},${b})`;
}
