import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import ResponsiveDataList, { type Column } from "../components/ResponsiveDataList";
import Sparkline from "../components/Sparkline";
import { SkeletonTable } from "../components/Skeleton";
import { useToast } from "../context/ToastContext";
import { productsApi, movementsApi } from "../services/api";
import type { Movement, Product } from "../types/api";
import { sparklineSeriesForProduct } from "../utils/pickHeat";

export default function Products() {
  const toast = useToast();
  const [list, setList] = useState<Product[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    sku: "",
    name: "",
    description: "",
    category: "",
    unitOfMeasure: "pz",
    hasVariants: false,
  });

  const loadList = () => {
    setLoading(true);
    productsApi
      .list()
      .then(setList)
      .catch((e) => setError(e instanceof Error ? e.message : "Errore"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadList();
    movementsApi
      .list({ limit: 100 })
      .then(setMovements)
      .catch(() => undefined);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      await productsApi.create({
        sku: form.sku.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        category: form.category.trim() || undefined,
        unitOfMeasure: form.unitOfMeasure || "pz",
        hasVariants: form.hasVariants,
      });
      setShowForm(false);
      setForm({
        sku: "",
        name: "",
        description: "",
        category: "",
        unitOfMeasure: "pz",
        hasVariants: false,
      });
      toast.success("Prodotto inserito con successo");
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
        <div className="skeleton h-8 w-40" />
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
  const columns: Column<Product>[] = [
    {
      key: "sku",
      header: "SKU",
      render: (row) => <span className="font-mono tabular text-sm">{row.sku}</span>,
    },
    {
      key: "name",
      header: "Nome",
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: "category",
      header: "Categoria",
      render: (row) => row.category ?? "—",
    },
    {
      key: "trend",
      header: "Prelievi",
      hideOnCard: true,
      render: (row) => <Sparkline values={sparklineSeriesForProduct(movements, row.id)} />,
    },
    {
      key: "uom",
      header: "UdM",
      render: (row) => row.unitOfMeasure,
    },
    {
      key: "variants",
      header: "Varianti",
      render: (row) => (row.hasVariants ? "Sì" : "No"),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Prodotti</h1>
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          Nuovo prodotto
        </button>
      </div>

      <Modal
        open={showForm}
        title="Nuovo prodotto"
        onClose={() => setShowForm(false)}
        closeDisabled={submitting}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
          )}
          <div>
            <label htmlFor="product-sku" className="block text-sm font-medium text-slate-400 mb-1">
              SKU *
            </label>
            <input
              id="product-sku"
              type="text"
              className="input"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
              required
              maxLength={100}
              placeholder="es. ART-001"
            />
          </div>
          <div>
            <label htmlFor="product-name" className="block text-sm font-medium text-slate-400 mb-1">
              Nome *
            </label>
            <input
              id="product-name"
              type="text"
              className="input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              maxLength={255}
            />
          </div>
          <div>
            <label
              htmlFor="product-description"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Descrizione
            </label>
            <textarea
              id="product-description"
              className="input min-h-[80px]"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              maxLength={2000}
            />
          </div>
          <div>
            <label
              htmlFor="product-category"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Categoria
            </label>
            <input
              id="product-category"
              type="text"
              className="input"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              maxLength={100}
            />
          </div>
          <div>
            <label htmlFor="product-uom" className="block text-sm font-medium text-slate-400 mb-1">
              Unità di misura
            </label>
            <input
              id="product-uom"
              type="text"
              className="input"
              value={form.unitOfMeasure}
              onChange={(e) => setForm((f) => ({ ...f, unitOfMeasure: e.target.value }))}
              maxLength={20}
              placeholder="pz"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="hasVariants"
              checked={form.hasVariants}
              onChange={(e) => setForm((f) => ({ ...f, hasVariants: e.target.checked }))}
              className="rounded border-slate-600 bg-slate-800 text-primary-600"
            />
            <label htmlFor="hasVariants" className="text-sm text-slate-400">
              Ha varianti
            </label>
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
        cardTitle={(row) => row.name}
        cardSubtitle={(row) => row.sku}
        empty={
          <p className="text-center py-8" style={{ color: "var(--text-muted)" }}>
            Nessun prodotto.
          </p>
        }
      />
    </div>
  );
}
