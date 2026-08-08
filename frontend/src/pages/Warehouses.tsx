import { useEffect, useState } from "react";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { warehousesApi } from "../services/api";
import type { Warehouse } from "../types/api";

export default function Warehouses() {
  const toast = useToast();
  const [list, setList] = useState<Warehouse[]>([]);
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ name: "", code: "", address: "" });

  const loadList = () => {
    setLoading(true);
    warehousesApi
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
      await warehousesApi.create({
        name: form.name.trim(),
        code: form.code.trim(),
        address: form.address.trim() || undefined,
      });
      setShowForm(false);
      setForm({ name: "", code: "", address: "" });
      toast.success("Magazzino inserito con successo");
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
        <h1 className="text-2xl font-bold text-slate-100">Magazzini</h1>
        <button type="button" className="btn-primary" onClick={() => setShowForm(true)}>
          Nuovo magazzino
        </button>
      </div>

      <Modal
        open={showForm}
        title="Nuovo magazzino"
        onClose={() => setShowForm(false)}
        closeDisabled={submitting}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-2 rounded bg-red-900/50 text-red-200 text-sm">{formError}</div>
          )}
          <div>
            <label htmlFor="warehouse-name" className="block text-sm font-medium text-slate-400 mb-1">
              Nome *
            </label>
            <input
              id="warehouse-name"
              type="text"
              className="input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              maxLength={255}
            />
          </div>
          <div>
            <label htmlFor="warehouse-code" className="block text-sm font-medium text-slate-400 mb-1">
              Codice *
            </label>
            <input
              id="warehouse-code"
              type="text"
              className="input"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              required
              maxLength={50}
              placeholder="es. MAG01"
            />
          </div>
          <div>
            <label
              htmlFor="warehouse-address"
              className="block text-sm font-medium text-slate-400 mb-1"
            >
              Indirizzo
            </label>
            <textarea
              id="warehouse-address"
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
              <th>Codice</th>
              <th>Nome</th>
              <th>Indirizzo</th>
            </tr>
          </thead>
          <tbody>
            {list.slice((page - 1) * perPage, page * perPage).map((row) => (
              <tr key={row.id}>
                <td className="font-mono text-slate-300">{row.code}</td>
                <td className="text-slate-200">{row.name}</td>
                <td className="text-slate-400">{row.address ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && (
        <p className="text-slate-400 text-center py-8">Nessun magazzino.</p>
      )}
    </div>
  );
}
