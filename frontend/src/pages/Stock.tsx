import { useEffect, useState } from "react";
import { useSearchParams, useLocation } from "react-router-dom";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import ResponsiveDataList, { type Column } from "../components/ResponsiveDataList";
import StockStatusBadge from "../components/StockStatusBadge";
import RingProgress from "../components/RingProgress";
import Sparkline from "../components/Sparkline";
import { SkeletonTable } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";
import { stockApi, warehousesApi, productsApi, movementsApi } from "../services/api";
import type { Movement, MovementReason, Product, StockLevel, Warehouse } from "../types/api";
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
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const lowOnly =
    searchParams.get("low") === "1" || location.pathname.endsWith("/stock/low");
  const [list, setList] = useState<StockLevel[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouseId, setWarehouseId] = useState("");
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    warehouseId: "",
    productId: "",
    quantity: 1,
    reason: "PURCHASE" as MovementReason,
  });

  useEffect(() => {
    warehousesApi
      .list()
      .then(setWarehouses)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Errore"));
    productsApi
      .list()
      .then(setProducts)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Errore"));
    movementsApi
      .list({ limit: 100 })
      .then(setMovements)
      .catch(() => undefined);
  }, []);

  const loadList = () => {
    setLoading(true);
    const load = lowOnly
      ? stockApi.low(warehouseId || undefined)
      : stockApi.list(warehouseId ? { warehouseId } : undefined);
    load
      .then(setList)
      .catch((e) => setError(e instanceof Error ? e.message : "Errore"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadList();
  }, [lowOnly, warehouseId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!form.warehouseId || !form.productId) {
      setFormError("Seleziona magazzino e prodotto.");
      return;
    }
    setSubmitting(true);
    try {
      await movementsApi.create({
        warehouseId: form.warehouseId,
        productId: form.productId,
        type: "IN",
        quantity: Number(form.quantity) || 1,
        reason: form.reason,
      });
      setShowForm(false);
      setForm({ warehouseId: "", productId: "", quantity: 1, reason: "PURCHASE" });
      toast.success("Merce caricata con successo");
      loadList();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && list.length === 0) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-48" />
        <SkeletonTable rows={8} cols={5} />
      </div>
    );
  }

  if (error && list.length === 0) {
    return (
      <div className="card border-red-800 bg-red-900/20 text-red-200">{error}</div>
    );
  }

  const pageRows = list.slice((page - 1) * perPage, page * perPage);

  const columns: Column<StockLevel>[] = [
    {
      key: "product",
      header: "Prodotto",
      render: (row) => (
        <div>
          <div className="font-medium">{row.productName ?? "—"}</div>
          <div className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
            {row.productSku}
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
      render: (row) => <span className="tabular">{row.minQuantity}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">
          {lowOnly ? "Prodotti sotto scorta minima" : "Giacenze"}
        </h1>
        <div className="flex gap-2 flex-wrap items-center">
          <label htmlFor="stock-filter-warehouse" className="sr-only">
            Filtra magazzino
          </label>
          <select
            id="stock-filter-warehouse"
            className="input w-auto max-w-[200px]"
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
          <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
            Carica merce
          </button>
        </div>
      </div>

      <Modal
        open={showForm}
        title="Carica merce (movimento in entrata)"
        onClose={() => setShowForm(false)}
        closeDisabled={submitting}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
          )}
          <div>
            <label
              htmlFor="stock-form-warehouse"
              className="block text-sm font-medium text-slate-400 mb-1"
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
                  {w.name ?? w.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="stock-form-product"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Prodotto *
            </label>
            <select
              id="stock-form-product"
              className="input"
              value={form.productId}
              onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
              required
            >
              <option value="">Seleziona...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name ?? p.sku ?? p.id}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="stock-form-quantity"
              className="block text-sm font-medium text-slate-400 mb-1"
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
              className="block text-sm font-medium text-slate-400 mb-1"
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
              {submitting ? "Salvataggio..." : "Salva"}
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

      <Pagination
        total={list.length}
        perPage={perPage}
        page={page}
        onPerPageChange={setPerPage}
        onPageChange={setPage}
      />
      <ResponsiveDataList
        rows={pageRows}
        columns={columns}
        rowKey={(row) => row.id}
        cardTitle={(row) => row.productName ?? row.productSku ?? "—"}
        cardSubtitle={(row) => row.warehouseName ?? "—"}
        empty={
          <p className="text-center py-8" style={{ color: "var(--text-muted)" }}>
            {lowOnly ? "Nessun prodotto sotto scorta." : "Nessuna giacenza."}
          </p>
        }
      />
    </div>
  );
}
