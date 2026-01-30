import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 border-b border-slate-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <Link to="/" className="text-lg font-semibold text-slate-100">
              Gestionale Magazzino
            </Link>
            <nav className="flex items-center gap-4">
              <Link
                to="/"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Dashboard
              </Link>
              <Link
                to="/products"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Prodotti
              </Link>
              <Link
                to="/warehouses"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Magazzini
              </Link>
              <Link
                to="/stock"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Giacenze
              </Link>
              <Link
                to="/movements"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Movimenti
              </Link>
              <Link
                to="/orders"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Ordini
              </Link>
              <Link
                to="/suppliers"
                className="text-slate-400 hover:text-slate-100 transition"
              >
                Fornitori
              </Link>
              <span className="text-slate-500 text-sm">{user?.email}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary text-sm"
              >
                Esci
              </button>
            </nav>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
