import { useEffect, useMemo, useState } from "react";
import WarehouseMap from "../components/WarehouseMap";
import WarehouseMap3D from "../components/WarehouseMap3D";
import RingProgress from "../components/RingProgress";
import Sparkline from "../components/Sparkline";
import StockStatusBadge from "../components/StockStatusBadge";
import { SkeletonTable } from "../components/Skeleton";
import { movementsApi, stockApi, warehousesApi } from "../services/api";
import type { Movement, StockLevel, Warehouse } from "../types/api";
import { placeStockOnGrid } from "../utils/layoutPlacement";
import { pickFrequencyByProduct, sparklineSeriesForProduct } from "../utils/pickHeat";
import { getFillRatio, parseQty, formatQty } from "../utils/stockStatus";
import type { MapViewMode } from "../utils/shelfColor";

const LAYOUTS: {
  id: "3d" | "2d";
  title: string;
  blurb: string;
}[] = [
  {
    id: "3d",
    title: "Corridoi 3D",
    blurb: "Percorri le corsie in prospettiva. Trascina per ruotare, scroll per zoom, clic sullo scaffale.",
  },
  {
    id: "2d",
    title: "Griglia 2D",
    blurb: "Pianta sintetica a corsie × scaffali. Ideale per confrontare rapidamente i colori.",
  },
];

const MODES: {
  id: MapViewMode;
  title: string;
  blurb: string;
}[] = [
  {
    id: "status",
    title: "Stato scorta",
    blurb: "Verde = ok, giallo = da riordinare, rosso = sotto scorta minima.",
  },
  {
    id: "heat",
    title: "Heatmap prelievi",
    blurb: "Più il colore vira al rosso, più il prodotto è prelevato di frequente.",
  },
  {
    id: "fill",
    title: "Riempimento",
    blurb: "Intensità in base a quanto lo scaffale è pieno rispetto alla scorta di riferimento.",
  },
];

type LayoutKind = "2d" | "3d";

function pickDefaultWarehouse(list: Warehouse[]): string {
  const nord = list.find((w) => w.code === "DEMO-NORD" || /nord/i.test(w.name));
  if (nord) return nord.id;
  return list[0]?.id ?? "";
}

export default function WarehouseMapPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [stock, setStock] = useState<StockLevel[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [mode, setMode] = useState<MapViewMode>("status");
  const [layout, setLayout] = useState<LayoutKind>("3d");
  const [selected, setSelected] = useState<StockLevel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    warehousesApi
      .list()
      .then((list) => {
        setWarehouses(list);
        setWarehouseId((prev) => prev || pickDefaultWarehouse(list));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Errore"));
  }, []);

  useEffect(() => {
    if (!warehouseId) return;
    setLoading(true);
    setSelected(null);
    Promise.all([
      stockApi.list({ warehouseId }),
      movementsApi.list({ warehouseId, limit: 200 }),
    ])
      .then(([levels, movs]) => {
        setStock(levels);
        setMovements(movs);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Errore"))
      .finally(() => setLoading(false));
  }, [warehouseId]);

  const heat = useMemo(() => pickFrequencyByProduct(movements), [movements]);
  const { cells, config } = useMemo(() => placeStockOnGrid(stock), [stock]);
  const activeLayout = LAYOUTS.find((l) => l.id === layout)!;
  const activeMode = MODES.find((m) => m.id === mode)!;

  const spark = useMemo(
    () => (selected ? sparklineSeriesForProduct(movements, selected.productId) : []),
    [selected, movements]
  );

  const warehouseName = warehouses.find((w) => w.id === warehouseId)?.name ?? "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Mappa magazzino</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-xl">
            Visualizza scaffali e corridoi del magazzino selezionato. Scegli la vista (3D o 2D) e
            la colorazione per capire scorte, prelievi e riempimento.
          </p>
        </div>
        <div>
          <label htmlFor="map-warehouse" className="block text-sm text-[var(--text-muted)] mb-1">
            Magazzino
          </label>
          <select
            id="map-warehouse"
            className="input w-auto min-w-[220px]"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
          >
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sezione Vista — controlli espliciti */}
      <section
        className="card space-y-4"
        aria-labelledby="map-vista-heading"
      >
        <div>
          <h2 id="map-vista-heading" className="text-lg font-semibold">
            Vista
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Come vuoi vedere il magazzino. Attiva: <strong>{activeLayout.title}</strong>
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Tipo di vista">
          {LAYOUTS.map((l) => {
            const on = layout === l.id;
            return (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setLayout(l.id)}
                className="text-left rounded-xl border p-4 transition min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                style={{
                  borderColor: on ? "var(--primary-400, #60a5fa)" : "var(--border)",
                  background: on
                    ? "color-mix(in srgb, var(--primary-500, #3b82f6) 12%, var(--bg-elevated))"
                    : "var(--bg-elevated)",
                }}
              >
                <span className="font-semibold block">{l.title}</span>
                <span className="text-sm text-[var(--text-muted)] mt-1 block">{l.blurb}</span>
              </button>
            );
          })}
        </div>

        <div className="border-t pt-4" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-sm font-semibold mb-1">Colorazione scaffali</h3>
          <p className="text-sm text-[var(--text-muted)] mb-3">
            Attiva: <strong>{activeMode.title}</strong> — {activeMode.blurb}
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colorazione">
            {MODES.map((m) => {
              const on = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  title={m.blurb}
                  onClick={() => setMode(m.id)}
                  className={on ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                >
                  {m.title}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--text-muted)] items-center">
            <span className="font-medium text-[var(--text)]">Legenda</span>
            {mode === "heat" && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-6 rounded" style={{ background: "rgb(52,211,153)" }} />{" "}
                  Pochi prelievi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-6 rounded" style={{ background: "rgb(251,191,36)" }} />{" "}
                  Medi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-6 rounded" style={{ background: "rgb(248,113,113)" }} />{" "}
                  Molti prelievi
                </span>
              </>
            )}
            {mode === "status" && (
              <>
                <span className="stock-ok">● Ottimale</span>
                <span className="stock-reorder">● Da riordinare</span>
                <span className="stock-critical">● Sotto scorta</span>
              </>
            )}
            {mode === "fill" && (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-6 rounded" style={{ background: "rgb(52,211,153)" }} />{" "}
                  Più vuoto
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-6 rounded" style={{ background: "rgb(248,113,113)" }} />{" "}
                  Più pieno
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div className="card border-red-800 bg-red-900/20 text-red-200">{error}</div>
      )}

      {/* Area visualizzazione */}
      <section aria-labelledby="map-canvas-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="map-canvas-heading" className="text-lg font-semibold">
            Visualizzazione — {activeLayout.title}
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            {warehouseName}
            {!loading && stock.length > 0
              ? ` · ${stock.length} giacenze · ${config.aisles} corsie × ${config.shelvesPerAisle} scaffali`
              : null}
          </p>
        </div>

        {loading ? (
          <SkeletonTable rows={6} cols={5} />
        ) : stock.length === 0 ? (
          <div className="card text-[var(--text-muted)]">
            Nessuna giacenza in <strong className="text-[var(--text)]">{warehouseName}</strong>.
            Seleziona un magazzino con stock (es. Magazzino Nord) oppure carica merce da Giacenze.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-6">
            <div className="min-w-0 min-h-[420px]">
              {layout === "3d" ? (
                <WarehouseMap3D
                  cells={cells}
                  mode={mode}
                  heatByProduct={heat}
                  selectedId={selected?.id ?? null}
                  onSelect={setSelected}
                />
              ) : (
                <WarehouseMap
                  cells={cells}
                  mode={mode}
                  heatByProduct={heat}
                  selectedId={selected?.id ?? null}
                  onSelect={setSelected}
                />
              )}
            </div>
            <aside className="card space-y-4 h-fit sticky top-20">
              <h2 className="text-lg font-semibold">Dettaglio scaffale</h2>
              {!selected ? (
                <p className="text-sm text-[var(--text-muted)]">
                  {layout === "3d"
                    ? "Clicca uno scaffale colorato nel corridoio 3D per vedere prodotto, quantità e trend."
                    : "Seleziona una cella colorata sulla griglia per il dettaglio."}
                </p>
              ) : (
                <>
                  <div>
                    <p className="font-semibold">{selected.productName ?? "—"}</p>
                    <p className="text-sm text-[var(--text-muted)] font-mono">
                      {selected.productSku}
                    </p>
                  </div>
                  <StockStatusBadge
                    quantity={selected.quantity}
                    minQuantity={selected.minQuantity}
                  />
                  <div className="flex items-center gap-4">
                    <RingProgress
                      value={getFillRatio(
                        parseQty(selected.quantity),
                        parseQty(selected.minQuantity)
                      )}
                      label="Riempimento"
                    />
                    <div className="text-sm space-y-1">
                      <p>
                        Qty:{" "}
                        <span className="tabular font-semibold">
                          {formatQty(selected.quantity)}
                        </span>
                      </p>
                      <p>
                        Min: <span className="tabular">{formatQty(selected.minQuantity)}</span>
                      </p>
                      <p className="text-[var(--text-muted)]">
                        Intensità prelievi:{" "}
                        {Math.round((heat.get(selected.productId) ?? 0) * 100)}%
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-muted)] mb-1">Trend prelievi</p>
                    <Sparkline values={spark} width={200} height={40} />
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
