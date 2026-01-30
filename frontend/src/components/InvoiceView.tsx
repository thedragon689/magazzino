import { useEffect, useState } from "react";
import { ordersApi } from "../services/api";

type OrderItem = {
  id?: string;
  productId: string;
  productName?: string;
  quantity: number;
  unitPrice?: number | null;
};

type Order = {
  id: string;
  type: string;
  status: string;
  createdAt: string;
  supplierName?: string;
  customerName?: string;
  items?: OrderItem[];
};

type Props = {
  orderId: string;
  onClose: () => void;
};

export default function InvoiceView({ orderId, onClose }: Props) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    ordersApi
      .get(orderId)
      .then((data) => setOrder(data as Order))
      .catch((e) => setError(e instanceof Error ? e.message : "Errore caricamento"))
      .finally(() => setLoading(false));
  }, [orderId]);

  const items = order?.items ?? [];
  const totalAmount = items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0);

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow || !order) return;
    const totalRows = items
      .map(
        (i) =>
          `<tr>
            <td class="border p-2">${escapeHtml(i.productName ?? i.productId ?? "—")}</td>
            <td class="border p-2 text-right">${i.quantity}</td>
            <td class="border p-2 text-right">${formatEuro(i.unitPrice)}</td>
            <td class="border p-2 text-right">${formatEuro((i.unitPrice ?? 0) * i.quantity)}</td>
          </tr>`
      )
      .join("");
    const doc = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Fattura Ordine ${escapeHtml(order.id.slice(0, 8))}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #1e293b; max-width: 800px; margin: 0 auto; }
    h1 { font-size: 1.5rem; margin-bottom: 8px; }
    .meta { color: #64748b; font-size: 0.875rem; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th { text-align: left; border: 1px solid #e2e8f0; padding: 8px; background: #f8fafc; }
    .text-right { text-align: right; }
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
    <p><strong>Stato:</strong> ${order.status}</p>
    ${order.supplierName ? `<p><strong>Fornitore:</strong> ${escapeHtml(order.supplierName)}</p>` : ""}
    ${order.customerName ? `<p><strong>Cliente:</strong> ${escapeHtml(order.customerName)}</p>` : ""}
  </div>
  <table>
    <thead>
      <tr>
        <th>Prodotto</th>
        <th class="text-right">Quantità</th>
        <th class="text-right">Prezzo unit.</th>
        <th class="text-right">Totale</th>
      </tr>
    </thead>
    <tbody>
      ${totalRows}
    </tbody>
  </table>
  <div class="totale">
    Totale righe: ${items.length}
  </div>
  <p style="margin-top: 32px; font-size: 0.875rem; color: #94a3b8;">
    Documento generato da Gestionale Magazzino. Per salvare in PDF: Stampa → Salva come PDF.
  </p>
</body>
</html>`;
    printWindow.document.write(doc);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  if (loading) {
    return (
      <div className="p-6 text-slate-400">Caricamento ordine...</div>
    );
  }
  if (error || !order) {
    return (
      <div className="p-6 text-red-400">
        {error || "Ordine non trovato"}
        <button type="button" className="btn-secondary ml-2" onClick={onClose}>
          Chiudi
        </button>
      </div>
    );
  }

  const items = order.items ?? [];

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-semibold text-slate-100">Fattura / Documento ordine</h2>
        <div className="flex gap-2">
          <button type="button" className="btn-primary" onClick={handlePrint}>
            Stampa / Salva PDF
          </button>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Chiudi
          </button>
        </div>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4 text-sm text-slate-300 space-y-1">
        <p><strong>Ordine:</strong> {order.id}</p>
        <p><strong>Data:</strong> {order.createdAt ? new Date(order.createdAt).toLocaleDateString("it") : "—"}</p>
        <p><strong>Tipo:</strong> {order.type === "PURCHASE" ? "Acquisto" : "Vendita"}</p>
        <p><strong>Stato:</strong> {order.status}</p>
        {order.supplierName && <p><strong>Fornitore:</strong> {order.supplierName}</p>}
        {order.customerName && <p><strong>Cliente:</strong> {order.customerName}</p>}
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
                <td className="text-right">{i.quantity}</td>
                <td className="text-right">{formatEuro(i.unitPrice)}</td>
                <td className="text-right">{formatEuro((i.unitPrice ?? 0) * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 text-right font-semibold text-slate-200">
        Totale documento: {formatEuro(totalAmount)}
      </div>
      <p className="text-slate-500 text-sm">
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
