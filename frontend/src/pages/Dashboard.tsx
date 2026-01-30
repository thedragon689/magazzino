import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { stockApi, movementsApi, productsApi, warehousesApi } from "../services/api";

export default function Dashboard() {
  const toast = useToast();
  const [lowStock, setLowStock] = useState<Array<Record<string, unknown>>>([]);
  const [recentMovements, setRecentMovements] = useState<Array<Record<string, unknown>>>([]);
  const [counts, setCounts] = useState({ products: 0, warehouses: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [low, movements, products, warehouses] = await Promise.all([
          stockApi.low(),
          movementsApi.list({ limit: 10 }),
          productsApi.list(),
          warehousesApi.list(),
        ]);
        if (!cancelled) {
          setLowStock(low);
          setRecentMovements(movements);
          setCounts({ products: products.length, warehouses: warehouses.length });
          if (low.length > 0) {
            toast.info(`Attenzione: ${low.length} prodotti sotto scorta minima`);
          }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Errore caricamento");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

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
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-100">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/products" className="card hover:border-primary-600 transition">
          <div className="text-slate-400 text-sm">Prodotti</div>
          <div className="text-3xl font-bold text-slate-100 mt-1">
            {counts.products}
          </div>
        </Link>
        <Link to="/warehouses" className="card hover:border-primary-600 transition">
          <div className="text-slate-400 text-sm">Magazzini</div>
          <div className="text-3xl font-bold text-slate-100 mt-1">
            {counts.warehouses}
          </div>
        </Link>
        <Link to="/stock/low" className="card hover:border-amber-600 transition">
          <div className="text-slate-400 text-sm">Sotto scorta minima</div>
          <div className="text-3xl font-bold text-amber-400 mt-1">
            {lowStock.length}
          </div>
        </Link>
        <Link to="/orders" className="card hover:border-primary-600 transition">
          <div className="text-slate-400 text-sm">Ordini</div>
          <div className="text-3xl font-bold text-slate-100 mt-1">—</div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">
            Prodotti sotto scorta
          </h2>
          {lowStock.length === 0 ? (
            <p className="text-slate-500">Nessun prodotto sotto scorta.</p>
          ) : (
            <div className="table-container">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>Prodotto</th>
                    <th>Magazzino</th>
                    <th>Giacenza</th>
                    <th>Min</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.slice(0, 8).map((row, i) => (
                    <tr key={(row.id as string) ?? i}>
                      <td className="text-slate-200">
                        {String(row.productName ?? row.productSku ?? "—")}
                      </td>
                      <td className="text-slate-400">{String(row.warehouseName ?? "—")}</td>
                      <td>{String(row.quantity)}</td>
                      <td className="text-amber-400">{String(row.minQuantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {lowStock.length > 0 && (
            <Link to="/stock?low=1" className="btn-secondary mt-4 inline-block text-sm">
              Vedi tutti
            </Link>
          )}
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">
            Ultimi movimenti
          </h2>
          {recentMovements.length === 0 ? (
            <p className="text-slate-500">Nessun movimento.</p>
          ) : (
            <div className="table-container">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Prodotto</th>
                    <th>Tipo</th>
                    <th>Q.tà</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMovements.map((row, i) => (
                    <tr key={(row.id as string) ?? i}>
                      <td className="text-slate-400 text-sm">
                        {row.createdAt
                          ? new Date(row.createdAt as string).toLocaleDateString("it")
                          : "—"}
                      </td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Link to="/movements" className="btn-secondary mt-4 inline-block text-sm">
            Vedi tutti
          </Link>
        </div>
      </div>
    </div>
  );
}
