import { useEffect, useState } from "react";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { productsApi } from "../services/api";

export default function Products() {
  const toast = useToast();
  const [list, setList] = useState<Array<Record<string, unknown>>>([]);
  const [perPage, setPerPage] = useState(PER_PAGE_OPTIONS[1]);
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
      setForm({ sku: "", name: "", description: "", category: "", unitOfMeasure: "pz", hasVariants: false });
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-slate-100">Prodotti</h1>
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          Nuovo prodotto
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => !submitting && setShowForm(false)}>
          <div className="card w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-100 mb-4">Nuovo prodotto</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">SKU *</label>
                <input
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
                <label className="block text-sm font-medium text-slate-400 mb-1">Nome *</label>
                <input
                  type="text"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                  maxLength={255}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Descrizione</label>
                <textarea
                  className="input min-h-[80px]"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  maxLength={2000}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Categoria</label>
                <input
                  type="text"
                  className="input"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  maxLength={100}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1">Unità di misura</label>
                <input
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
                <label htmlFor="hasVariants" className="text-sm text-slate-400">Ha varianti</label>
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
              <th>SKU</th>
              <th>Nome</th>
              <th>Categoria</th>
              <th>UdM</th>
              <th>Varianti</th>
            </tr>
          </thead>
          <tbody>
            {list.slice((page - 1) * perPage, page * perPage).map((row, i) => (
              <tr key={(row.id as string) ?? i}>
                <td className="font-mono text-slate-300">{String(row.sku ?? "—")}</td>
                <td className="text-slate-200">{String(row.name ?? "—")}</td>
                <td className="text-slate-400">{String(row.category ?? "—")}</td>
                <td>{String(row.unitOfMeasure ?? "pz")}</td>
                <td>{row.hasVariants ? "Sì" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && (
        <p className="text-slate-500 text-center py-8">Nessun prodotto.</p>
      )}
    </div>
  );
}
