import { useEffect, useState } from "react";
import { ordersApi } from "../services/api";
import type { Order, OrderItem } from "../types/api";
import { formatQty, parseQty } from "../utils/stockStatus";

type Props = {
  orderId: string;
  onClose: () => void;
};

function parseAmount(value: string | null | undefined): number {
  return parseQty(value);
}

function lineTotal(item: OrderItem): number {
  return parseAmount(item.unitPrice) * parseAmount(item.quantity);
}

export default function InvoiceView({ orderId, onClose }: Props) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    ordersApi
      .get(orderId)
      .then(setOrder)
      .catch((e) => setError(e instanceof Error ? e.message : "Errore caricamento"))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return <div className="text-slate-400">Caricamento ordine...</div>;
  }
  if (error || !order) {
    return (
      <div className="text-red-400">
        {error || "Ordine non trovato"}
        <button type="button" className="btn-secondary ml-2" onClick={onClose}>
          Chiudi
        </button>
      </div>
    );
  }

  const items = order.items ?? [];
  const totalAmount = items.reduce((sum, i) => sum + lineTotal(i), 0);

  const handlePrint = () => {
    const totalRows = items
      .map(
        (i) =>
          `<tr>
            <td style="border:1px solid #e2e8f0;padding:8px">${escapeHtml(i.productName ?? i.productId ?? "—")}</td>
            <td style="border:1px solid #e2e8f0;padding:8px;text-align:right">${escapeHtml(formatQty(i.quantity))}</td>
            <td style="border:1px solid #e2e8f0;padding:8px;text-align:right">${escapeHtml(formatEuro(i.unitPrice == null ? null : parseAmount(i.unitPrice)))}</td>
            <td style="border:1px solid #e2e8f0;padding:8px;text-align:right">${escapeHtml(formatEuro(lineTotal(i)))}</td>
          </tr>`
      )
      .join("");
    const doc = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <title>Fattura Ordine ${escapeHtml(order.id.slice(0, 8))}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #1e293b; max-width: 800px; margin: 0 auto; }
    h1 { font-size: 1.5rem; margin-bottom: 8px; }
    .meta { color: #64748b; font-size: 0.875rem; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th { text-align: left; border: 1px solid #e2e8f0; padding: 8px; background: #f8fafc; }
    .totale { margin-top: 16px; font-weight: bold; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Documento ordine / Fattura</h1>
  <div class="meta">
    <p><strong>Ordine:</strong> ${escapeHtml(order.id)}</p>
    <p><strong>Data:</strong> ${order.createdAt ? new Date(order.createdAt).toLocaleDateString("it") : "—"}</p>
    <p><strong>Tipo:</strong> ${order.type === "PURCHASE" ? "Acquisto" : "Vendita"}</p>
    <p><strong>Stato:</strong> ${escapeHtml(String(order.status))}</p>
    ${order.supplierName ? `<p><strong>Fornitore:</strong> ${escapeHtml(order.supplierName)}</p>` : ""}
    ${order.customerName ? `<p><strong>Cliente:</strong> ${escapeHtml(order.customerName)}</p>` : ""}
  </div>
  <table>
    <thead>
      <tr>
        <th>Prodotto</th>
        <th style="text-align:right">Quantità</th>
        <th style="text-align:right">Prezzo unit.</th>
        <th style="text-align:right">Totale</th>
      </tr>
    </thead>
    <tbody>${totalRows}</tbody>
  </table>
  <div class="totale">Totale documento: ${escapeHtml(formatEuro(totalAmount))}</div>
  <p style="margin-top: 32px; font-size: 0.875rem; color: #94a3b8;">
    Documento generato da Gestionale Magazzino. Per salvare in PDF: Stampa → Salva come PDF.
  </p>
</body>
</html>`;

    // iframe+srcdoc: stessa origine, evita warning Firefox su file:/// da window.open("")
    const iframe = document.createElement("iframe");
    iframe.setAttribute("title", "Stampa fattura");
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(iframe);
    const frameWin = iframe.contentWindow;
    const frameDoc = frameWin?.document;
    if (!frameWin || !frameDoc) {
      document.body.removeChild(iframe);
      return;
    }
    frameDoc.open();
    frameDoc.write(doc);
    frameDoc.close();
    const cleanup = () => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    };
    frameWin.focus();
    setTimeout(() => {
      try {
        frameWin.print();
      } finally {
        setTimeout(cleanup, 500);
      }
    }, 100);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={handlePrint}>
          Stampa / Salva PDF
        </button>
        <button type="button" className="btn-secondary" onClick={onClose}>
          Chiudi
        </button>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4 text-sm text-slate-300 space-y-1">
        <p>
          <strong>Ordine:</strong> {order.id}
        </p>
        <p>
          <strong>Data:</strong>{" "}
          {order.createdAt ? new Date(order.createdAt).toLocaleDateString("it") : "—"}
        </p>
        <p>
          <strong>Tipo:</strong> {order.type === "PURCHASE" ? "Acquisto" : "Vendita"}
        </p>
        <p>
          <strong>Stato:</strong> {order.status}
        </p>
        {order.supplierName && (
          <p>
            <strong>Fornitore:</strong> {order.supplierName}
          </p>
        )}
        {order.customerName && (
          <p>
            <strong>Cliente:</strong> {order.customerName}
          </p>
        )}
      </div>
      <div className="table-container">
        <table className="table w-full">
          <thead>
            <tr>
              <th>Prodotto</th>
              <th className="text-right">Quantità</th>
              <th className="text-right">Prezzo unit.</th>
              <th className="text-right">Totale</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i, idx) => (
              <tr key={i.id ?? idx}>
                <td>{i.productName ?? i.productId ?? "—"}</td>
                <td className="text-right tabular">{formatQty(i.quantity)}</td>
                <td className="text-right">
                  {formatEuro(i.unitPrice == null ? null : parseAmount(i.unitPrice))}
                </td>
                <td className="text-right">{formatEuro(lineTotal(i))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 text-right font-semibold text-slate-200">
        Totale documento: {formatEuro(totalAmount)}
      </div>
      <p className="text-slate-400 text-sm">
        Stampa o Salva come PDF per condividere in rete e archiviare il foglio fattura.
      </p>
    </div>
  );
}

function escapeHtml(s: string): string {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function formatEuro(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
}
