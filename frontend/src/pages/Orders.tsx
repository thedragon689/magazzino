import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import InvoiceView from "../components/InvoiceView";
import PulseBadge from "../components/PulseBadge";
import { SkeletonTable } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";
import {
  ordersApi,
  productsApi,
  suppliersApi,
  customersApi,
  warehousesApi,
} from "../services/api";
import type {
  Customer,
  Order,
  OrderType,
  Product,
  Supplier,
  Warehouse,
} from "../types/api";
import { parsePositiveQty } from "../utils/stockStatus";

type OrderItemRow = { productId: string; quantity: number; unitPrice: string };

function canFulfill(status: string): boolean {
  return status === "DRAFT" || status === "CONFIRMED" || status === "PARTIALLY_FULFILLED";
}

export default function Orders() {
  const toast = useToast();
  const [invoiceOrderId, setInvoiceOrderId] = useState<string | null>(null);
  const [fulfillOrderId, setFulfillOrderId] = useState<string | null>(null);
  const [fulfillWarehouseId, setFulfillWarehouseId] = useState("");
  const [list, setList] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [filter, setFilter] = useState<"all" | OrderType>("all");
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fulfilling, setFulfilling] = useState(false);
  const [formError, setFormError] = useState("");
  const [fulfillError, setFulfillError] = useState("");
  const [form, setForm] = useState({
    type: "PURCHASE" as OrderType,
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
          (o) => o.status !== "FULFILLED" && o.status !== "CANCELLED"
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload on filter only
  }, [filter]);

  useEffect(() => {
    const fail = (label: string) => (e: unknown) =>
      toast.error(
        `Impossibile caricare ${label}: ${e instanceof Error ? e.message : "errore"}`
      );
    productsApi.list().then(setProducts).catch(fail("prodotti"));
    suppliersApi.list().then(setSuppliers).catch(fail("fornitori"));
    customersApi.list().then(setCustomers).catch(fail("clienti"));
    warehousesApi.list().then(setWarehouses).catch(fail("magazzini"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      items: f.items.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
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

  const handleFulfill = async (e: React.FormEvent) => {
    e.preventDefault();
    setFulfillError("");
    if (!fulfillOrderId || !fulfillWarehouseId) {
      setFulfillError("Seleziona un magazzino.");
      return;
    }
    setFulfilling(true);
    try {
      await ordersApi.fulfill(fulfillOrderId, fulfillWarehouseId);
      setFulfillOrderId(null);
      setFulfillWarehouseId("");
      toast.success("Ordine evaso con successo");
      loadList();
    } catch (err) {
      setFulfillError(err instanceof Error ? err.message : "Errore evasione");
    } finally {
      setFulfilling(false);
    }
  };

  if (loading && list.length === 0) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-36" />
        <SkeletonTable rows={8} cols={5} />
      </div>
    );
  }

  if (error && list.length === 0) {
    return (
      <div className="card border-red-800 bg-red-900/20 text-red-200">{error}</div>
    );
  }

  const statusColor = (s: string) => {
    if (s === "FULFILLED") return "stock-ok";
    if (s === "CANCELLED") return "stock-critical";
    if (s === "DRAFT") return "text-[var(--text-muted)]";
    return "stock-reorder";
  };

  const pendingCount = list.filter((o) => canFulfill(o.status)).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">Ordini</h1>
          {pendingCount > 0 && (
            <PulseBadge tone="warning">{pendingCount} da evadere</PulseBadge>
          )}
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          {(["all", "PURCHASE", "SALE"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={filter === f ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
            >
              {f === "all" ? "Tutti" : f === "PURCHASE" ? "Acquisti" : "Vendite"}
            </button>
          ))}
          <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
            Nuovo ordine
          </button>
        </div>
      </div>

      <Modal
        open={showForm}
        title="Nuovo ordine"
        onClose={() => setShowForm(false)}
        closeDisabled={submitting}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
          )}
          <div>
            <label htmlFor="order-type" className="block text-sm font-medium text-slate-400 mb-1">
              Tipo *
            </label>
            <select
              id="order-type"
              className="input"
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({ ...f, type: e.target.value as OrderType }))
              }
            >
              <option value="PURCHASE">Acquisto</option>
              <option value="SALE">Vendita</option>
            </select>
          </div>
          {form.type === "PURCHASE" && (
            <div>
              <label
                htmlFor="order-supplier"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Fornitore
              </label>
              <select
                id="order-supplier"
                className="input"
                value={form.supplierId}
                onChange={(e) => setForm((f) => ({ ...f, supplierId: e.target.value }))}
              >
                <option value="">Nessuno</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {form.type === "SALE" && (
            <div>
              <label
                htmlFor="order-customer"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Cliente
              </label>
              <select
                id="order-customer"
                className="input"
                value={form.customerId}
                onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}
              >
                <option value="">Nessuno</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="block text-sm font-medium text-slate-400">Righe ordine *</span>
              <button
                type="button"
                className="text-sm text-primary-400 hover:underline"
                onClick={addItem}
              >
                + Aggiungi riga
              </button>
            </div>
            <div className="space-y-2 rounded-lg border border-slate-700 p-3 bg-slate-800/50">
              {form.items.map((row, index) => (
                <div key={index} className="flex gap-2 flex-wrap items-end">
                  <div className="flex-1 min-w-[140px]">
                    <label
                      htmlFor={`order-item-product-${index}`}
                      className="block text-xs text-slate-400 mb-1"
                    >
                      Prodotto
                    </label>
                    <select
                      id={`order-item-product-${index}`}
                      className="input"
                      value={row.productId}
                      onChange={(e) => updateItem(index, "productId", e.target.value)}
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
                      htmlFor={`order-item-qty-${index}`}
                      className="block text-xs text-slate-400 mb-1"
                    >
                      Quantità
                    </label>
                    <input
                      id={`order-item-qty-${index}`}
                      type="number"
                      min={0.0001}
                      step="any"
                      inputMode="decimal"
                      className="input w-28"
                      value={row.quantity}
                      onChange={(e) =>
                        updateItem(index, "quantity", parsePositiveQty(e.target.value))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`order-item-price-${index}`}
                      className="block text-xs text-slate-400 mb-1"
                    >
                      Prezzo
                    </label>
                    <input
                      id={`order-item-price-${index}`}
                      type="number"
                      min={0}
                      step={0.01}
                      className="input w-28"
                      value={row.unitPrice}
                      onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-secondary px-2 py-1 text-sm"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length <= 1}
                    aria-label={`Rimuovi riga ${index + 1}`}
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

      <Modal
        open={!!fulfillOrderId}
        title="Evadi ordine"
        onClose={() => {
          setFulfillOrderId(null);
          setFulfillWarehouseId("");
          setFulfillError("");
        }}
        closeDisabled={fulfilling}
      >
        <form onSubmit={handleFulfill} className="space-y-4">
          {fulfillError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{fulfillError}</div>
          )}
          <p className="text-sm text-slate-400">
            Seleziona il magazzino da cui prelevare (vendita) o in cui caricare (acquisto).
          </p>
          <div>
            <label
              htmlFor="fulfill-warehouse"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Magazzino *
            </label>
            <select
              id="fulfill-warehouse"
              className="input"
              value={fulfillWarehouseId}
              onChange={(e) => setFulfillWarehouseId(e.target.value)}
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
          <div className="flex gap-2 pt-2">
            <button type="submit" className="btn-primary flex-1" disabled={fulfilling}>
              {fulfilling ? "Evasione..." : "Conferma evasione"}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={fulfilling}
              onClick={() => {
                setFulfillOrderId(null);
                setFulfillWarehouseId("");
                setFulfillError("");
              }}
            >
              Annulla
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!invoiceOrderId}
        title="Fattura / Documento ordine"
        onClose={() => setInvoiceOrderId(null)}
        size="xl"
      >
        {invoiceOrderId && (
          <InvoiceView orderId={invoiceOrderId} onClose={() => setInvoiceOrderId(null)} />
        )}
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
              <th>Tipo</th>
              <th>Stato</th>
              <th>Creato</th>
              <th className="text-right">Azioni</th>
            </tr>
          </thead>
          <tbody>
            {list.slice((page - 1) * perPage, page * perPage).map((row) => (
              <tr key={row.id}>
                <td className="text-sm tabular" style={{ color: "var(--text-muted)" }}>
                  {row.createdAt ? new Date(row.createdAt).toLocaleString("it") : "—"}
                </td>
                <td>
                  <span
                    className={
                      row.type === "PURCHASE" ? "text-sky-400" : "text-emerald-400"
                    }
                  >
                    {row.type}
                  </span>
                </td>
                <td>
                  <span className={`font-medium ${statusColor(row.status)}`}>
                    {row.status || "—"}
                  </span>
                  {canFulfill(row.status) && (
                    <PulseBadge tone="warning" className="ml-2" pulse>
                      urgente
                    </PulseBadge>
                  )}
                </td>
                <td className="text-sm tabular" style={{ color: "var(--text-muted)" }}>
                  {row.updatedAt
                    ? new Date(row.updatedAt).toLocaleDateString("it")
                    : "—"}
                </td>
                <td className="text-right">
                  <div className="flex gap-2 justify-end flex-wrap">
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setInvoiceOrderId(row.id)}
                    >
                      Fattura
                    </button>
                    {canFulfill(row.status) && (
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => {
                          setFulfillError("");
                          setFulfillWarehouseId("");
                          setFulfillOrderId(row.id);
                        }}
                      >
                        Evadi
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {list.length === 0 && (
        <p className="text-center py-8" style={{ color: "var(--text-muted)" }}>
          Nessun ordine.
        </p>
      )}
    </div>
  );
}
