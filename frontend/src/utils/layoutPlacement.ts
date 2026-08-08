import type { StockLevel } from "../types/api";

export type MapCell = {
  aisle: number;
  shelf: number;
  stock: StockLevel | null;
  label: string;
};

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

export type LayoutConfig = {
  aisles: number;
  shelvesPerAisle: number;
};

/** Dimensiona la griglia in base al numero di livelli stock. */
export function suggestLayout(stockCount: number): LayoutConfig {
  const n = Math.max(stockCount, 1);
  const aisles = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(n / 2))));
  const shelvesPerAisle = Math.min(14, Math.max(4, Math.ceil(n / aisles) + 1));
  return { aisles, shelvesPerAisle };
}

/**
 * Assegna ogni stock a una cella stabile (hash) evitando collisioni
 * con probing lineare sulla griglia.
 */
export function placeStockOnGrid(
  levels: StockLevel[],
  config?: LayoutConfig
): { config: LayoutConfig; cells: MapCell[][] } {
  const cfg = config ?? suggestLayout(levels.length);
  const total = cfg.aisles * cfg.shelvesPerAisle;
  const slots: (StockLevel | null)[] = Array.from({ length: total }, () => null);

  const sorted = [...levels].sort((a, b) => a.id.localeCompare(b.id));
  for (const stock of sorted) {
    let idx = hashId(stock.id) % total;
    let probes = 0;
    while (slots[idx] != null && probes < total) {
      idx = (idx + 1) % total;
      probes++;
    }
    if (slots[idx] == null) slots[idx] = stock;
  }

  const cells: MapCell[][] = [];
  for (let a = 0; a < cfg.aisles; a++) {
    const row: MapCell[] = [];
    for (let s = 0; s < cfg.shelvesPerAisle; s++) {
      const stock = slots[a * cfg.shelvesPerAisle + s] ?? null;
      row.push({
        aisle: a,
        shelf: s,
        stock,
        label: stock
          ? (stock.productSku ?? stock.productName ?? "?").slice(0, 8)
          : "—",
      });
    }
    cells.push(row);
  }
  return { config: cfg, cells };
}
