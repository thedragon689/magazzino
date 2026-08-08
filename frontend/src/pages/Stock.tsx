import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import ResponsiveDataList, { type Column } from "../components/ResponsiveDataList";
import StockStatusBadge from "../components/StockStatusBadge";
import RingProgress from "../components/RingProgress";
import Sparkline from "../components/Sparkline";
import { SkeletonTable } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";
import { stockApi, warehousesApi, productsApi, movementsApi } from "../services/api";
import type {
  Movement,
  MovementReason,
  Product,
  ProductVariant,
  StockLevel,
  Warehouse,
} from "../types/api";
import { getFillRatio, parseQty, formatQty, parsePositiveQty } from "../utils/stockStatus";
import { sparklineSeriesForProduct } from "../utils/pickHeat";

const REASON_LABELS: Record<MovementReason, string> = {
  PURCHASE: "Acquisto",
  SALE: "Vendita",
  ADJUSTMENT: "Rettifica",
  WASTE: "Spreco",
  TRANSFER: "Trasferimento",
  RETURN: "Reso",
  OTHER: "Altro",
};

export default function Stock() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const lowOnly =
    searchParams.get("low") === "1" || location.pathname.endsWith("/stock/low");
  const loadParam = searchParams.get("load") === "1";
  const warehouseFromUrl = searchParams.get("warehouseId") ?? "";

  const [list, setList] = useState<StockLevel[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [warehouseId, setWarehouseId] = useState(warehouseFromUrl);
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    warehouseId: warehouseFromUrl,
    productId: "",
    productVariantId: "",
    quantity: 1,
    reason: "PURCHASE" as MovementReason,
  });

  const refreshLookups = async () => {
    const [wh, prod, mov] = await Promise.all([
      warehousesApi.list(),
      productsApi.list(),
      movementsApi.list({ limit: 100 }).catch(() => [] as Movement[]),
    ]);
    setWarehouses(wh);
    setProducts(prod);
    setMovements(mov);
    return wh;
  };

  useEffect(() => {
    refreshLookups().catch((e) =>
      toast.error(e instanceof Error ? e.message : "Errore caricamento anagrafiche")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (warehouseFromUrl) setWarehouseId(warehouseFromUrl);
  }, [warehouseFromUrl]);

  const loadList = async () => {
    setLoading(true);
    setError("");
    try {
      const data = lowOnly
        ? await stockApi.low(warehouseId || undefined)
        : await stockApi.list(warehouseId ? { warehouseId } : undefined);
      setList(data);
      setPage(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lowOnly, warehouseId]);

  const openLoadForm = async (preselectWarehouseId?: string) => {
    setFormError("");
    try {
      const wh = await refreshLookups();
      const wid = preselectWarehouseId || warehouseId || wh[0]?.id || "";
      setForm({
        warehouseId: wid,
        productId: "",
        productVariantId: "",
        quantity: 10,
        reason: "PURCHASE",
      });
      setVariants([]);
      setShowForm(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Impossibile aprire il form");
    }
  };

  useEffect(() => {
    if (loadParam) {
      void openLoadForm(warehouseFromUrl || undefined);
      const next = new URLSearchParams(searchParams);
      next.delete("load");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadParam]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === form.productId),
    [products, form.productId]
  );

  const onProductChange = async (productId: string) => {
    setForm((f) => ({ ...f, productId, productVariantId: "" }));
    setVariants([]);
    const p = products.find((x) => x.id === productId);
    if (!p?.hasVariants) return;
    try {
      const full = await productsApi.get(productId);
      setVariants(full.variants ?? []);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Errore varianti prodotto");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!form.warehouseId || !form.productId) {
      setFormError("Seleziona magazzino e prodotto.");
      return;
    }
    if (selectedProduct?.hasVariants && !form.productVariantId) {
      setFormError("Questo prodotto ha varianti: seleziona taglia/codice variante.");
      return;
    }
    const qty = Number(form.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError("Inserisci una quantità maggiore di zero.");
      return;
    }
    setSubmitting(true);
    try {
      await movementsApi.create({
        warehouseId: form.warehouseId,
        productId: form.productId,
        productVariantId: form.productVariantId || null,
        type: "IN",
        quantity: qty,
        reason: form.reason,
      });
      setShowForm(false);
      setWarehouseId(form.warehouseId);
      toast.success("Merce caricata nel magazzino");
      await loadList();
      const mov = await movementsApi.list({ limit: 100 }).catch(() => [] as Movement[]);
      setMovements(mov);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageRows = list.slice((currentPage - 1) * perPage, currentPage * perPage);

  const columns: Column<StockLevel>[] = [
    {
      key: "product",
      header: "Prodotto",
      render: (row) => (
        <div>
          <div className="font-medium">{row.productName ?? "—"}</div>
          <div className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
            {row.productSku}
            {row.variantCode ? ` · ${row.variantCode}` : ""}
          </div>
        </div>
      ),
    },
    {
      key: "warehouse",
      header: "Magazzino",
      render: (row) => row.warehouseName ?? "—",
    },
    {
      key: "status",
      header: "Stato",
      render: (row) => (
        <StockStatusBadge quantity={row.quantity} minQuantity={row.minQuantity} />
      ),
    },
    {
      key: "fill",
      header: "Riempimento",
      hideOnCard: true,
      render: (row) => (
        <RingProgress
          value={getFillRatio(parseQty(row.quantity), parseQty(row.minQuantity))}
          size={44}
          strokeWidth={5}
        />
      ),
    },
    {
      key: "trend",
      header: "Trend",
      hideOnCard: true,
      render: (row) => (
        <Sparkline values={sparklineSeriesForProduct(movements, row.productId)} />
      ),
    },
    {
      key: "qty",
      header: "Quantità",
      render: (row) => <span className="tabular font-semibold">{formatQty(row.quantity)}</span>,
    },
    {
      key: "min",
      header: "Min",
      render: (row) => <span className="tabular">{formatQty(row.minQuantity)}</span>,
    },
  ];

  const warehouseLabel =
    warehouses.find((w) => w.id === warehouseId)?.name ??
    warehouses.find((w) => w.id === warehouseId)?.code;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {lowOnly ? "Prodotti sotto scorta minima" : "Giacenze"}
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Per mettere merce in un magazzino usa <strong>Carica merce</strong> (movimento IN).
          </p>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <label htmlFor="stock-filter-warehouse" className="sr-only">
            Filtra magazzino
          </label>
          <select
            id="stock-filter-warehouse"
            className="input w-auto max-w-[220px]"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
          >
            <option value="">Tutti i magazzini</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name ?? w.code}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-primary"
            onClick={() => void openLoadForm(warehouseId || undefined)}
          >
            Carica merce
          </button>
        </div>
      </div>

      {error && (
        <div className="card border-red-800 bg-red-900/20 text-red-200 text-sm">{error}</div>
      )}

      <Modal
        open={showForm}
        title="Carica merce nel magazzino"
        onClose={() => !submitting && setShowForm(false)}
        closeDisabled={submitting}
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              className="p-3 rounded-lg text-sm border"
              role="alert"
              style={{
                background: "color-mix(in srgb, #dc2626 12%, var(--bg-elevated))",
                borderColor: "#f87171",
                color: "var(--text)",
              }}
            >
              {formError}
            </div>
          )}
          <div>
            <label
              htmlFor="stock-form-warehouse"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
            >
              Magazzino *
            </label>
            <select
              id="stock-form-warehouse"
              className="input"
              value={form.warehouseId}
              onChange={(e) => setForm((f) => ({ ...f, warehouseId: e.target.value }))}
              required
            >
              <option value="">Seleziona...</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
            {warehouses.length === 0 && (
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                Nessun magazzino. Creane uno in{" "}
                <Link to="/warehouses" className="underline">
                  Magazzini
                </Link>
                .
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="stock-form-product"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
            >
              Prodotto *
            </label>
            <select
              id="stock-form-product"
              className="input"
              value={form.productId}
              onChange={(e) => void onProductChange(e.target.value)}
              required
            >
              <option value="">Seleziona...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                  {p.hasVariants ? " (varianti)" : ""}
                </option>
              ))}
            </select>
            {products.length === 0 && (
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                Nessun prodotto. Creane uno in{" "}
                <Link to="/products" className="underline">
                  Prodotti
                </Link>
                .
              </p>
            )}
          </div>
          {selectedProduct?.hasVariants && (
            <div>
              <label
                htmlFor="stock-form-variant"
                className="block text-sm font-medium mb-1"
                style={{ color: "var(--text-muted)" }}
              >
                Variante *
              </label>
              <select
                id="stock-form-variant"
                className="input"
                value={form.productVariantId}
                onChange={(e) => setForm((f) => ({ ...f, productVariantId: e.target.value }))}
                required
              >
                <option value="">Seleziona variante...</option>
                {variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.variantCode}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label
              htmlFor="stock-form-quantity"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
            >
              Quantità *
            </label>
            <input
              id="stock-form-quantity"
              type="number"
              min={0.0001}
              step="any"
              inputMode="decimal"
              className="input"
              value={form.quantity}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  quantity: parsePositiveQty(e.target.value),
                }))
              }
              required
            />
          </div>
          <div>
            <label
              htmlFor="stock-form-reason"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
            >
              Motivo
            </label>
            <select
              id="stock-form-reason"
              className="input"
              value={form.reason}
              onChange={(e) =>
                setForm((f) => ({ ...f, reason: e.target.value as MovementReason }))
              }
            >
              {Object.entries(REASON_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn-primary flex-1" disabled={submitting}>
              {submitting ? "Salvataggio..." : "Carica nel magazzino"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowForm(false)}
              disabled={submitting}
            >
              Annulla
            </button>
          </div>
        </form>
      </Modal>

      {loading ? (
        <SkeletonTable rows={6} cols={5} />
      ) : (
        <>
          <Pagination
            total={list.length}
            perPage={perPage}
            page={currentPage}
            onPerPageChange={(n) => {
              setPerPage(n);
              setPage(1);
            }}
            onPageChange={setPage}
          />
          <ResponsiveDataList
            rows={pageRows}
            columns={columns}
            rowKey={(row) => row.id}
            cardTitle={(row) => row.productName ?? row.productSku ?? "—"}
            cardSubtitle={(row) => row.warehouseName ?? "—"}
            empty={
              <div className="card text-center space-y-3 py-10">
                <p style={{ color: "var(--text-muted)" }}>
                  {lowOnly
                    ? "Nessun prodotto sotto scorta."
                    : warehouseId
                      ? `Nessuna giacenza in ${warehouseLabel ?? "questo magazzino"}.`
                      : "Nessuna giacenza."}
                </p>
                {!lowOnly && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void openLoadForm(warehouseId || undefined)}
                  >
                    Carica la prima merce
                  </button>
                )}
              </div>
            }
          />
        </>
      )}
    </div>
  );
}
