import type { StockLevel } from "../types/api";
import type { MapCell } from "../utils/layoutPlacement";
import { shelfColor, type MapViewMode } from "../utils/shelfColor";
import { formatQty } from "../utils/stockStatus";

export type { MapViewMode };

type Props = {
  cells: MapCell[][];
  mode: MapViewMode;
  heatByProduct: Map<string, number>;
  selectedId: string | null;
  onSelect: (stock: StockLevel | null) => void;
};

function cellFill(
  cell: MapCell,
  mode: MapViewMode,
  heatByProduct: Map<string, number>
): string {
  if (!cell.stock) return "color-mix(in srgb, var(--border) 35%, transparent)";
  return shelfColor(cell, mode, heatByProduct);
}

export default function WarehouseMap({
  cells,
  mode,
  heatByProduct,
  selectedId,
  onSelect,
}: Props) {
  const aisleCount = cells.length;
  const shelfCount = cells[0]?.length ?? 0;

  return (
    <div className="space-y-3">
      <div
        className="overflow-x-auto rounded-xl border p-3 sm:p-4"
        style={{ borderColor: "var(--border)", background: "var(--bg-elevated)" }}
      >
        <div className="min-w-[320px]">
          <div className="flex gap-2 mb-2 text-xs text-[var(--text-muted)]">
            <span className="w-10 shrink-0" />
            {Array.from({ length: shelfCount }, (_, s) => (
              <div key={s} className="flex-1 text-center tabular">
                S{s + 1}
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {cells.map((row, a) => (
              <div key={a} className="flex gap-2 items-stretch">
                <div className="w-10 shrink-0 flex items-center text-xs font-medium text-[var(--text-muted)] tabular">
                  C{a + 1}
                </div>
                {row.map((cell) => {
                  const selected = cell.stock?.id === selectedId;
                  const bg = cellFill(cell, mode, heatByProduct);
                  return (
                    <button
                      key={`${cell.aisle}-${cell.shelf}`}
                      type="button"
                      onClick={() => onSelect(cell.stock)}
                      className={`flex-1 min-h-[48px] min-w-[48px] rounded-md border text-[10px] sm:text-xs font-mono transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                        selected ? "ring-2 ring-primary-400 scale-[1.03]" : "hover:brightness-110"
                      }`}
                      style={{
                        background: bg,
                        borderColor: selected ? "var(--primary-400, #60a5fa)" : "transparent",
                        color: cell.stock ? "#0f172a" : "var(--text-muted)",
                        fontWeight: 600,
                      }}
                      title={
                        cell.stock
                          ? `${cell.stock.productName ?? cell.stock.productSku} · qty ${formatQty(cell.stock.quantity)}`
                          : "Scaffale vuoto"
                      }
                      aria-pressed={selected}
                      aria-label={
                        cell.stock
                          ? `Corsia ${a + 1} scaffale ${cell.shelf + 1}: ${cell.label}`
                          : `Corsia ${a + 1} scaffale ${cell.shelf + 1}: vuoto`
                      }
                    >
                      {cell.label}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            Layout sintetico · {aisleCount} corsie × {shelfCount} scaffali (posizioni stabili per
            prodotto)
          </p>
        </div>
      </div>
    </div>
  );
}
