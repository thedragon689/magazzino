import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { movementsApi, warehousesApi, productsApi } from "../services/api";
import type {
  CreateMovementBody,
  Movement,
  MovementReason,
  MovementType,
  Product,
  Warehouse,
} from "../types/api";
import { formatQty, parsePositiveQty } from "../utils/stockStatus";

const REASON_LABELS: Record<MovementReason, string> = {
  PURCHASE: "Acquisto",
  SALE: "Vendita",
  ADJUSTMENT: "Rettifica",
  WASTE: "Spreco",
  TRANSFER: "Trasferimento",
  RETURN: "Reso",
  OTHER: "Altro",
};

const TYPE_LABELS: Record<MovementType, string> = {
  IN: "Entrata",
  OUT: "Uscita",
  TRANSFER: "Trasferimento",
};

export default function Movements() {
  const toast = useToast();
  const [list, setList] = useState<Movement[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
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
    type: "IN" as MovementType,
    quantity: 1,
    reason: "PURCHASE" as MovementReason,
    fromWarehouseId: "",
    toWarehouseId: "",
  });

  const loadList = () => {
    setLoading(true);
    movementsApi
      .list({ limit: 100 })
      .then(setList)
      .catch((e) => setError(e instanceof Error ? e.message : "Errore"))
      .finally(() => setLoading(false));
  };

  const refreshLookups = async () => {
    const [wh, prod] = await Promise.all([warehousesApi.list(), productsApi.list()]);
    setWarehouses(wh);
    setProducts(prod);
    return wh;
  };

  useEffect(() => {
    loadList();
    refreshLookups().catch((e) =>
      toast.error(e instanceof Error ? e.message : "Errore caricamento anagrafiche")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openForm = async () => {
    setFormError("");
    try {
      const wh = await refreshLookups();
      setForm((f) => ({
        ...f,
        warehouseId: f.warehouseId || wh[0]?.id || "",
        fromWarehouseId: f.fromWarehouseId || wh[0]?.id || "",
        toWarehouseId: f.toWarehouseId || wh[1]?.id || wh[0]?.id || "",
      }));
      setShowForm(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Impossibile aprire il form");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!form.warehouseId || !form.productId) {
      setFormError("Seleziona magazzino e prodotto.");
      return;
    }
    if (form.type === "TRANSFER" && (!form.fromWarehouseId || !form.toWarehouseId)) {
      setFormError("Per il trasferimento servono magazzino origine e destinazione.");
      return;
    }
    setSubmitting(true);
    try {
      const body: CreateMovementBody = {
        warehouseId: form.type === "TRANSFER" ? form.fromWarehouseId : form.warehouseId,
        productId: form.productId,
        type: form.type,
        quantity: Number(form.quantity) || 1,
        reason: form.reason,
      };
      if (form.type === "TRANSFER") {
        body.fromWarehouseId = form.fromWarehouseId;
        body.toWarehouseId = form.toWarehouseId;
      }
      await movementsApi.create(body);
      setShowForm(false);
      setForm({
        warehouseId: "",
        productId: "",
        type: "IN",
        quantity: 1,
        reason: "PURCHASE",
        fromWarehouseId: "",
        toWarehouseId: "",
      });
      toast.success("Movimento registrato con successo");
      loadList();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-slate-400">Caricamento...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-red-800 bg-red-900/20 text-red-200">{error}</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-slate-100">Movimenti</h1>
        <button type="button" className="btn-primary" onClick={() => void openForm()}>
          Nuovo movimento
        </button>
      </div>

      <Modal
        open={showForm}
        title="Nuovo movimento"
        onClose={() => setShowForm(false)}
        closeDisabled={submitting}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
          )}
          <div>
            <label
              htmlFor="movement-type"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Tipo *
            </label>
            <select
              id="movement-type"
              className="input"
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({ ...f, type: e.target.value as MovementType }))
              }
            >
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          {form.type === "TRANSFER" ? (
            <>
              <div>
                <label
                  htmlFor="movement-from-warehouse"
                  className="block text-sm font-medium text-slate-400 mb-1"
                >
                  Magazzino origine *
                </label>
                <select
                  id="movement-from-warehouse"
                  className="input"
                  value={form.fromWarehouseId}
                  onChange={(e) => setForm((f) => ({ ...f, fromWarehouseId: e.target.value }))}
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
                  htmlFor="movement-to-warehouse"
                  className="block text-sm font-medium text-slate-400 mb-1"
                >
                  Magazzino destinazione *
                </label>
                <select
                  id="movement-to-warehouse"
                  className="input"
                  value={form.toWarehouseId}
                  onChange={(e) => setForm((f) => ({ ...f, toWarehouseId: e.target.value }))}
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
            </>
          ) : (
            <div>
              <label
                htmlFor="movement-warehouse"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Magazzino *
              </label>
              <select
                id="movement-warehouse"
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
          )}
          <div>
            <label
              htmlFor="movement-product"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Prodotto *
            </label>
            <select
              id="movement-product"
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
              htmlFor="movement-quantity"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Quantità *
            </label>
            <input
              id="movement-quantity"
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
              htmlFor="movement-reason"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Motivo
            </label>
            <select
              id="movement-reason"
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
      <div className="table-container">
        <table className="table w-full">
          <thead>
            <tr>
              <th>Data</th>
              <th>Magazzino</th>
              <th>Prodotto</th>
              <th>Tipo</th>
              <th>Quantità</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {list.slice((page - 1) * perPage, page * perPage).map((row) => (
              <tr key={row.id}>
                <td className="text-slate-400 text-sm">
                  {row.createdAt ? new Date(row.createdAt).toLocaleString("it") : "—"}
                </td>
                <td>{row.warehouseName ?? "—"}</td>
                <td className="text-slate-200">
                  {row.productName ?? row.productSku ?? "—"}
                </td>
                <td>
                  <span
                    className={
                      row.type === "IN"
                        ? "text-emerald-400"
                        : row.type === "OUT"
                          ? "text-red-400"
                          : "text-sky-400"
                    }
                  >
                    {row.type}
                  </span>
                </td>
                <td className="tabular">{formatQty(row.quantity)}</td>
                <td className="text-slate-400">{row.reason ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && (
        <p className="text-slate-400 text-center py-8">Nessun movimento.</p>
      )}
    </div>
  );
}
