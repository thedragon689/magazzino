import { useEffect, useState } from "react";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { ordersApi, productsApi, suppliersApi, customersApi } from "../services/api";

type OrderItemRow = { productId: string; quantity: number; unitPrice: string };

export default function Orders() {
  const toast = useToast();
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [list, setList] = useState<Array<Record<string, unknown>>>([]);
  const [products, setProducts] = useState<Array<Record<string, unknown>>>([]);
  const [suppliers, setSuppliers] = useState<Array<Record<string, unknown>>>([]);
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [filter, setFilter] = useState<"all" | "PURCHASE" | "SALE">("all");
  const [perPage, setPerPage] = useState(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    type: "PURCHASE" as "PURCHASE" | "SALE",
    supplierId: "",
    customerId: "",
    items: [{ productId: "", quantity: 1, unitPrice: "" }] as OrderItemRow[],
  });

  const loadList = () => {
    const params = filter === "all" ? undefined : { type: filter };
    setLoading(true);
    ordersApi
      .list(params)
      .then((data) => {
        setList(data);
        const pending = data.filter(
          (o: Record<string, unknown>) =>
            (o.status as string) !== "FULFILLED" && (o.status as string) !== "CANCELLED"
        );
        if (pending.length > 0) {
          toast.info(`${pending.length} ordine/i in attesa di evasione`);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Errore"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadList();
  }, [filter]);

  useEffect(() => {
    productsApi.list().then(setProducts).catch(() => {});
    suppliersApi.list().then(setSuppliers).catch(() => {});
    customersApi.list().then(setCustomers).catch(() => {});
  }, []);

  const addItem = () => {
    setForm((f) => ({
      ...f,
      items: [...f.items, { productId: "", quantity: 1, unitPrice: "" }],
    }));
  };

  const removeItem = (index: number) => {
    if (form.items.length <= 1) return;
    setForm((f) => ({
      ...f,
      items: f.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: keyof OrderItemRow, value: string | number) => {
    setForm((f) => ({
      ...f,
      items: f.items.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      ),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const validItems = form.items.filter((row) => row.productId && row.quantity > 0);
    if (validItems.length === 0) {
      setFormError("Aggiungi almeno una riga con prodotto e quantità.");
      return;
    }
    setSubmitting(true);
    try {
      await ordersApi.create({
        type: form.type,
        supplierId: form.supplierId.trim() || undefined,
        customerId: form.customerId.trim() || undefined,
        items: validItems.map((row) => ({
          productId: row.productId,
          quantity: row.quantity,
          unitPrice: row.unitPrice ? parseFloat(row.unitPrice) : undefined,
        })),
      });
      setShowForm(false);
      setForm({
        type: "PURCHASE",
        supplierId: "",
        customerId: "",
        items: [{ productId: "", quantity: 1, unitPrice: "" }],
      });
      toast.success("Ordine creato con successo");
      loadList();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && list.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-slate-400">Caricamento...</div>
      </div>
    );
  }

  if (error && list.length === 0) {
    return (
      <div className="card border-red-800 bg-red-900/20 text-red-200">{error}</div>
    );
  }

  const statusColor = (s: string) => {
    if (s === "FULFILLED") return "text-emerald-400";
    if (s === "CANCELLED") return "text-red-400";
    if (s === "DRAFT") return "text-slate-500";
    return "text-amber-400";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-slate-100">Ordini</h1>
        <div className="flex gap-2 flex-wrap items-center">
          {(["all", "PURCHASE", "SALE"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={filter === f ? "btn-primary" : "btn-secondary"}
            >
              {f === "all" ? "Tutti" : f === "PURCHASE" ? "Acquisti" : "Vendite"}
            </button>
          ))}
          <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
            Nuovo ordine
          </button>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto" onClick={() => !submitting && setShowForm(false)}>
          <div className="card w-full max-w-2xl shadow-2xl my-8" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-100 mb-4">Nuovo ordine</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Tipo *</label>
                <select
                  className="input"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as "PURCHASE" | "SALE" }))}
                >
                  <option value="PURCHASE">Acquisto</option>
                  <option value="SALE">Vendita</option>
                </select>
              </div>
              {form.type === "PURCHASE" && (
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Fornitore</label>
                  <select
                    className="input"
                    value={form.supplierId}
                    onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
                  >
                    <option value="">Nessuno</option>
                    {suppliers.map((s) => (
                      <option key={String(s.id)} value={String(s.id)}>
                        {String((s as { name?: string }).name ?? s.id)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {form.type === "SALE" && (
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Cliente</label>
                  <select
                    className="input"
                    value={form.customerId}
                    onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}
                  >
                    <option value="">Nessuno</option>
                    {customers.map((c) => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {String((c as { name?: string }).name ?? c.id)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-slate-400">Righe ordine *</label>
                  <button type="button" className="text-sm text-primary-400 hover:underline" onClick={addItem}>
                    + Aggiungi riga
                  </button>
                </div>
                <div className="space-y-2 rounded-lg border border-slate-700 p-3 bg-slate-800/50">
                  {form.items.map((row, index) => (
                    <div key={index} className="flex gap-2 flex-wrap items-center">
                      <select
                        className="input flex-1 min-w-[140px]"
                        value={row.productId}
                        onChange={(e) => updateItem(index, "productId", e.target.value)}
                        required
                      >
                        <option value="">Prodotto...</option>
                        {products.map((p) => (
                          <option key={String(p.id)} value={String(p.id)}>
                            {String(p.name ?? p.sku ?? p.id)}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        className="input w-24"
                        placeholder="Qtà"
                        value={row.quantity}
                        onChange={(e) => updateItem(index, "quantity", parseInt(e.target.value, 10) || 1)}
                        required
                      />
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        className="input w-28"
                        placeholder="Prezzo"
                        value={row.unitPrice}
                        onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-secondary px-2 py-1 text-sm"
                        onClick={() => removeItem(index)}
                        disabled={form.items.length <= 1}
                      >
                        Rimuovi
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="btn-primary flex-1" disabled={submitting}>
                  {submitting ? "Salvataggio..." : "Salva ordine"}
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
              <th>Tipo</th>
              <th>Stato</th>
              <th>Creato</th>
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
                <td>
                  <span
                    className={
                      row.type === "PURCHASE" ? "text-sky-400" : "text-emerald-400"
                    }
                  >
                    {String(row.type ?? "—")}
                  </span>
                </td>
                <td className={statusColor(String(row.status ?? ""))}>
                  {String(row.status ?? "—")}
                </td>
                <td className="text-slate-500 text-sm">
                  {row.updatedAt
                    ? new Date(row.updatedAt as string).toLocaleDateString("it")
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {invoiceOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto" onClick={() => setInvoiceOrderId(null)}>
          <div className="card w-full max-w-2xl shadow-2xl my-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <InvoiceView orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />
          </div>
        </div>
      )}

      {list.length === 0 && (
        <p className="text-slate-500 text-center py-8">Nessun ordine.</p>
      )}
    </div>
  );
}
