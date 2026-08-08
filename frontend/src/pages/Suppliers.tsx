import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { suppliersApi } from "../services/api";
import type { Supplier } from "../types/api";

export default function Suppliers() {
  const toast = useToast();
  const [list, setList] = useState<Supplier[]>([]);
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    name: "",
    vatNumber: "",
    email: "",
    phone: "",
    address: "",
  });

  const loadList = () => {
    setLoading(true);
    suppliersApi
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
      await suppliersApi.create({
        name: form.name.trim(),
        vatNumber: form.vatNumber.trim() || undefined,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      });
      setShowForm(false);
      setForm({ name: "", vatNumber: "", email: "", phone: "", address: "" });
      toast.success("Fornitore inserito con successo");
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
        <h1 className="text-2xl font-bold text-slate-100">Fornitori</h1>
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          Nuovo fornitore
        </button>
      </div>

      <Modal
        open={showForm}
        title="Nuovo fornitore"
        onClose={() => setShowForm(false)}
        closeDisabled={submitting}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
          )}
          <div>
            <label htmlFor="supplier-name" className="block text-sm font-medium text-slate-400 mb-1">
              Nome / Ragione sociale *
            </label>
            <input
              id="supplier-name"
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
              htmlFor="supplier-vat"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Partita IVA
            </label>
            <input
              id="supplier-vat"
              type="text"
              className="input"
              value={form.vatNumber}
              onChange={(e) => setForm((f) => ({ ...f, vatNumber: e.target.value }))}
              maxLength={50}
            />
          </div>
          <div>
            <label
              htmlFor="supplier-email"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Email
            </label>
            <input
              id="supplier-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              maxLength={255}
            />
          </div>
          <div>
            <label
              htmlFor="supplier-phone"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Telefono
            </label>
            <input
              id="supplier-phone"
              type="text"
              className="input"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              maxLength={50}
            />
          </div>
          <div>
            <label
              htmlFor="supplier-address"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Indirizzo
            </label>
            <textarea
              id="supplier-address"
              className="input min-h-[80px]"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              maxLength={1000}
            />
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
              <th>Nome</th>
              <th>P. IVA</th>
              <th>Email</th>
              <th>Telefono</th>
              <th>Indirizzo</th>
            </tr>
          </thead>
          <tbody>
            {list.slice((page - 1) * perPage, page * perPage).map((row) => (
              <tr key={row.id}>
                <td className="text-slate-200 font-medium">{row.name}</td>
                <td className="font-mono text-slate-400 text-sm">{row.vatNumber ?? "—"}</td>
                <td className="text-slate-400">{row.email ?? "—"}</td>
                <td className="text-slate-400">{row.phone ?? "—"}</td>
                <td
                  className="text-slate-400 text-sm max-w-[200px] truncate"
                  title={row.address ?? ""}
                >
                  {row.address ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && (
        <p className="text-slate-400 text-center py-8">Nessun fornitore.</p>
      )}
    </div>
  );
}
