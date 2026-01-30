import { useEffect, useState } from "react";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { movementsApi, warehousesApi, productsApi } from "../services/api";

const REASON_LABELS: Record<string, string> = {
  PURCHASE: "Acquisto",
  SALE: "Vendita",
  ADJUSTMENT: "Rettifica",
  WASTE: "Spreco",
  TRANSFER: "Trasferimento",
  RETURN: "Reso",
  OTHER: "Altro",
};

const TYPE_LABELS: Record<string, string> = {
  IN: "Entrata",
  OUT: "Uscita",
  TRANSFER: "Trasferimento",
};

export default function Movements() {
  const [list, setList] = useState<Array<Record<string, unknown>>>([]);
  const [warehouses, setWarehouses] = useState<Array<Record<string, unknown>>>([]);
  const [products, setProducts] = useState<Array<Record<string, unknown>>>([]);
  const [perPage, setPerPage] = useState(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    warehouseId: "",
    productId: "",
    type: "IN" as "IN" | "OUT" | "TRANSFER",
    quantity: 1,
    reason: "PURCHASE",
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

  useEffect(() => {
    loadList();
    warehousesApi.list().then(setWarehouses).catch(() => {});
    productsApi.list().then(setProducts).catch(() => {});
  }, []);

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
      const body: Parameters<typeof movementsApi.create>[0] = {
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
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          Nuovo movimento
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => !submitting && setShowForm(false)}>
          <div className="card w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-100 mb-4">Nuovo movimento</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Tipo *</label>
                <select
                  className="input"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as "IN" | "OUT" | "TRANSFER" }))}
                >
                  {Object.entries(TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              {form.type === "TRANSFER" ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Magazzino origine *</label>
                    <select
                      className="input"
                      value={form.fromWarehouseId}
                      onChange={(e) => setForm((f) => ({ ...f, fromWarehouseId: e.target.value }))}
                      required
                    >
                      <option value="">Seleziona...</option>
                      {warehouses.map((w) => (
                        <option key={String(w.id)} value={String(w.id)}>{String(w.name ?? w.code)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Magazzino destinazione *</label>
                    <select
                      className="input"
                      value={form.toWarehouseId}
                      onChange={(e) => setForm((f) => ({ ...f, toWarehouseId: e.target.value }))}
                      required
                    >
                      <option value="">Seleziona...</option>
                      {warehouses.map((w) => (
                        <option key={String(w.id)} value={String(w.id)}>{String(w.name ?? w.code)}</option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Magazzino *</label>
                  <select
                    className="input"
                    value={form.warehouseId}
                    onChange={(e) => setForm((f) => ({ ...f, warehouseId: e.target.value }))}
                    required
                  >
                    <option value="">Seleziona...</option>
                    {warehouses.map((w) => (
                      <option key={String(w.id)} value={String(w.id)}>{String(w.name ?? w.code)}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Prodotto *</label>
                <select
                  className="input"
                  value={form.productId}
                  onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
                  required
                >
                  <option value="">Seleziona...</option>
                  {products.map((p) => (
                    <option key={String(p.id)} value={String(p.id)}>{String(p.name ?? p.sku ?? p.id)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Quantità *</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  className="input"
                  value={form.quantity}
                  onChange={(e) => setForm((f) => ({ ...f, quantity: parseInt(e.target.value, 10) || 1 }))}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Motivo</label>
                <select
                  className="input"
                  value={form.reason}
                  onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                >
                  {Object.entries(REASON_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary flex-1" disabled={submitting}>
                  {submitting ? "Salvataggio..." : "Salva"}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)} disabled={submitting}>
                  Annulla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
            {list.slice((page - 1) * perPage, page * perPage).map((row, i) => (
              <tr key={(row.id as string) ?? i}>
                <td className="text-slate-400 text-sm">
                  {row.createdAt
                    ? new Date(row.createdAt as string).toLocaleString("it")
                    : "—"}
                </td>
                <td>{String(row.warehouseName ?? "—")}</td>
                <td className="text-slate-200">
                  {String(row.productName ?? row.productSku ?? "—")}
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
                    {String(row.type)}
                  </span>
                </td>
                <td>{String(row.quantity)}</td>
                <td className="text-slate-500">{String(row.reason ?? "—")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && (
        <p className="text-slate-500 text-center py-8">Nessun movimento.</p>
      )}
    </div>
  );
}
