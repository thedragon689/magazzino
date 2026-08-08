import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { stockApi, movementsApi, productsApi, warehousesApi, ordersApi } from "../services/api";
import type { Movement, Order, StockLevel } from "../types/api";
import { SkeletonCards, SkeletonTable } from "../components/Skeleton";
import PulseBadge from "../components/PulseBadge";
import StockStatusBadge from "../components/StockStatusBadge";
import Sparkline from "../components/Sparkline";
import WarehouseMap from "../components/WarehouseMap";
import { placeStockOnGrid } from "../utils/layoutPlacement";
import { pickFrequencyByProduct, sparklineSeriesForProduct } from "../utils/pickHeat";
import { formatQty } from "../utils/stockStatus";

export default function Dashboard() {
  const toast = useToast();
  const { isAuthenticated, token } = useAuth();
  const [lowStock, setLowStock] = useState<StockLevel[]>([]);
  const [recentMovements, setRecentMovements] = useState<Movement[]>([]);
  const [allMovements, setAllMovements] = useState<Movement[]>([]);
  const [mapStock, setMapStock] = useState<StockLevel[]>([]);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState({ products: 0, warehouses: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const [low, movements, products, warehouses, orders, stock, movTrend] =
          await Promise.all([
            stockApi.low(),
            movementsApi.list({ limit: 10 }),
            productsApi.list(),
            warehousesApi.list(),
            ordersApi.list(),
            stockApi.list(),
            movementsApi.list({ limit: 100 }),
          ]);
        if (!cancelled) {
          setLowStock(low);
          setRecentMovements(movements);
          setAllMovements(movTrend);
          setMapStock(stock.slice(0, 40));
          setCounts({ products: products.length, warehouses: warehouses.length });
          const pending = orders.filter(
            (o) => o.status !== "FULFILLED" && o.status !== "CANCELLED"
          );
          setPendingOrders(pending);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, token]);

  const heat = useMemo(() => pickFrequencyByProduct(allMovements), [allMovements]);
  const { cells } = useMemo(() => placeStockOnGrid(mapStock), [mapStock]);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="skeleton h-8 w-48" />
        <SkeletonCards count={4} />
        <SkeletonTable rows={5} cols={4} />
      </div>
    );
  }

  if (error) {
    return <div className="card border-red-800 bg-red-900/20 text-red-200">{error}</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex flex-wrap gap-2">
          {lowStock.length > 0 && (
            <PulseBadge tone="danger">{lowStock.length} sotto scorta</PulseBadge>
          )}
          {pendingOrders.length > 0 && (
            <PulseBadge tone="warning">{pendingOrders.length} ordini aperti</PulseBadge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/products" className="card hover:border-primary-600 transition border">
          <div className="text-sm" style={{ color: "var(--text-muted)" }}>
            Prodotti
          </div>
          <div className="text-3xl font-bold mt-1 tabular">{counts.products}</div>
        </Link>
        <Link to="/warehouses" className="card hover:border-primary-600 transition border">
          <div className="text-sm" style={{ color: "var(--text-muted)" }}>
            Magazzini
          </div>
          <div className="text-3xl font-bold mt-1 tabular">{counts.warehouses}</div>
        </Link>
        <Link to="/stock/low" className="card hover:border-amber-600 transition border">
          <div className="text-sm" style={{ color: "var(--text-muted)" }}>
            Sotto scorta
          </div>
          <div className="text-3xl font-bold mt-1 tabular stock-critical">{lowStock.length}</div>
        </Link>
        <Link to="/orders" className="card hover:border-primary-600 transition border">
          <div className="text-sm" style={{ color: "var(--text-muted)" }}>
            Ordini aperti
          </div>
          <div className="text-3xl font-bold mt-1 tabular">{pendingOrders.length}</div>
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Anteprima mappa</h2>
            <Link to="/map" className="btn-secondary btn-sm">
              Apri mappa
            </Link>
          </div>
          {mapStock.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>Nessuna giacenza da mappare.</p>
          ) : (
            <WarehouseMap
              cells={cells}
              mode="status"
              heatByProduct={heat}
              selectedId={null}
              onSelect={() => undefined}
            />
          )}
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Prodotti sotto scorta</h2>
          {lowStock.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>Nessun prodotto sotto scorta.</p>
          ) : (
            <div className="table-container">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>Prodotto</th>
                    <th>Stato</th>
                    <th>Trend</th>
                    <th>Giacenza</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.slice(0, 8).map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className="font-medium">{row.productName ?? row.productSku ?? "—"}</div>
                        <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {row.warehouseName}
                        </div>
                      </td>
                      <td>
                        <StockStatusBadge quantity={row.quantity} minQuantity={row.minQuantity} />
                      </td>
                      <td>
                        <Sparkline values={sparklineSeriesForProduct(allMovements, row.productId)} />
                      </td>
                      <td className="tabular">
                        {formatQty(row.quantity)}
                        <span className="text-xs ml-1" style={{ color: "var(--text-muted)" }}>
                          / {formatQty(row.minQuantity)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {lowStock.length > 0 && (
            <Link to="/stock?low=1" className="btn-secondary btn-sm mt-4 inline-flex">
              Vedi tutti
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Ultimi movimenti</h2>
        {recentMovements.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>Nessun movimento.</p>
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
                {recentMovements.map((row) => (
                  <tr key={row.id}>
                    <td className="text-sm tabular" style={{ color: "var(--text-muted)" }}>
                      {row.createdAt ? new Date(row.createdAt).toLocaleDateString("it") : "—"}
                    </td>
                    <td>{row.productName ?? row.productSku ?? "—"}</td>
                    <td>
                      <span
                        className={
                          row.type === "IN"
                            ? "stock-ok"
                            : row.type === "OUT"
                              ? "stock-critical"
                              : "text-sky-400"
                        }
                      >
                        {row.type}
                      </span>
                    </td>
                    <td className="tabular">{formatQty(row.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Link to="/movements" className="btn-secondary btn-sm mt-4 inline-flex">
          Vedi tutti
        </Link>
      </div>
    </div>
  );
}
