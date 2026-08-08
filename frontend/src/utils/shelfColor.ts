import type { MapCell } from "./layoutPlacement";
import { getFillRatio, getStockStatus, parseQty } from "./stockStatus";
import { heatColor } from "./pickHeat";

export type MapViewMode = "heat" | "fill" | "status";

/** Colore scaffale condiviso tra mappa 2D e 3D (hex/rgb per Three.js). */
export function shelfColor(
  cell: MapCell,
  mode: MapViewMode,
  heatByProduct: Map<string, number>
): string {
  if (!cell.stock) return "#334155";
  const qty = parseQty(cell.stock.quantity);
  const min = parseQty(cell.stock.minQuantity);
  if (mode === "heat") {
    return heatColor(heatByProduct.get(cell.stock.productId) ?? 0);
  }
  if (mode === "fill") {
    return heatColor(1 - getFillRatio(qty, min));
  }
  const status = getStockStatus(qty, min);
  if (status === "critical") return "#f87171";
  if (status === "reorder") return "#fbbf24";
  return "#34d399";
}
