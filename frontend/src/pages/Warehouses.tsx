import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "../components/Modal";
import Pagination, { PER_PAGE_OPTIONS } from "../components/Pagination";
import { useToast } from "../context/ToastContext";
import { warehousesApi } from "../services/api";
import type { Warehouse } from "../types/api";

const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export default function Warehouses() {
  const toast = useToast();
  const navigate = useNavigate();
  const [list, setList] = useState<Warehouse[]>([]);
  const [perPage, setPerPage] = useState<number>(PER_PAGE_OPTIONS[1]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ name: "", code: "", address: "" });

  const loadList = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await warehousesApi.list();
      setList(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadList();
  }, []);

  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageRows = useMemo(
    () => list.slice((currentPage - 1) * perPage, currentPage * perPage),
    [list, currentPage, perPage]
  );

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [page, currentPage]);

  const openForm = () => {
    setForm({ name: "", code: "", address: "" });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const name = form.name.trim();
    const code = normalizeCode(form.code);
    if (!name) {
      setFormError("Inserisci il nome del magazzino.");
      return;
    }
    if (!code) {
      setFormError("Inserisci un codice magazzino.");
      return;
    }
    if (!CODE_PATTERN.test(code)) {
      setFormError(
        "Codice non valido: lettere, numeri, . _ - (deve iniziare con lettera o numero)."
      );
      return;
    }
    setSubmitting(true);
    try {
      const created = await warehousesApi.create({
        name,
        code,
        address: form.address.trim() || undefined,
      });
      setShowForm(false);
      setForm({ name: "", code: "", address: "" });
      // Mostra subito in cima e vai a pagina 1
      setList((prev) => [created, ...prev.filter((w) => w.id !== created.id)]);
      setPage(1);
      toast.success(`Magazzino ${created.code} creato — apri carico merce`);
      // Un magazzino vuoto non ha giacenze: porta subito al form di carico
      navigate(`/stock?warehouseId=${encodeURIComponent(created.id)}&load=1`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Errore salvataggio");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && list.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div style={{ color: "var(--text-muted)" }}>Caricamento...</div>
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
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>
            Magazzini
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            {list.length} magazzin{list.length === 1 ? "o" : "i"} · i più recenti in alto.
            Per mettere prodotti usa <strong>Carica merce</strong> (serve almeno un prodotto in
            anagrafica).
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => void loadList()}>
            Aggiorna
          </button>
          <button type="button" className="btn-primary" onClick={openForm}>
            Nuovo magazzino
          </button>
        </div>
      </div>

      {error && (
        <div className="card border-amber-600/50 text-sm" style={{ color: "var(--text)" }}>
          Avviso caricamento: {error}
        </div>
      )}

      <Modal
        open={showForm}
        title="Nuovo magazzino"
        onClose={() => !submitting && setShowForm(false)}
        closeDisabled={submitting}
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              className="p-3 rounded-lg text-sm border"
              style={{
                background: "color-mix(in srgb, #dc2626 12%, var(--bg-elevated))",
                borderColor: "#f87171",
                color: "var(--text)",
              }}
              role="alert"
            >
              {formError}
            </div>
          )}
          <div>
            <label
              htmlFor="warehouse-name"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
            >
              Nome *
            </label>
            <input
              id="warehouse-name"
              type="text"
              className="input"
              value={form.name}
              onChange={(e) => {
                setFormError("");
                setForm((f) => ({ ...f, name: e.target.value }));
              }}
              required
              maxLength={255}
              autoComplete="organization"
            />
          </div>
          <div>
            <label
              htmlFor="warehouse-code"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
            >
              Codice *
            </label>
            <input
              id="warehouse-code"
              type="text"
              className="input font-mono tracking-wide"
              value={form.code}
              onChange={(e) => {
                setFormError("");
                setForm((f) => ({ ...f, code: e.target.value }));
              }}
              onBlur={() => setForm((f) => ({ ...f, code: normalizeCode(f.code) }))}
              required
              maxLength={50}
              placeholder="es. MAG01"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              aria-describedby="warehouse-code-hint"
            />
            <p id="warehouse-code-hint" className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
              Verrà salvato in maiuscolo. Consentiti: A–Z, 0–9, . _ -
            </p>
          </div>
          <div>
            <label
              htmlFor="warehouse-address"
              className="block text-sm font-medium mb-1"
              style={{ color: "var(--text-muted)" }}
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
        page={currentPage}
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
              <th>Azioni</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={row.id}>
                <td className="font-mono font-semibold">{row.code}</td>
                <td>{row.name}</td>
                <td style={{ color: "var(--text-muted)" }}>{row.address ?? "—"}</td>
                <td>
                  <Link
                    to={`/stock?warehouseId=${encodeURIComponent(row.id)}&load=1`}
                    className="btn-primary btn-sm"
                  >
                    Carica merce
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && (
        <p className="text-center py-8" style={{ color: "var(--text-muted)" }}>
          Nessun magazzino. Crea il primo con “Nuovo magazzino”.
        </p>
      )}
    </div>
  );
}
