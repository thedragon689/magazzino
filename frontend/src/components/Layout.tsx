import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const NAV_LINKS = [
  { to: "/", label: "Dashboard" },
  { to: "/map", label: "Mappa" },
  { to: "/products", label: "Prodotti" },
  { to: "/warehouses", label: "Magazzini" },
  { to: "/stock", label: "Giacenze" },
  { to: "/movements", label: "Movimenti" },
  { to: "/orders", label: "Ordini" },
  { to: "/suppliers", label: "Fornitori" },
] as const;

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  const linkClass = (to: string) => {
    const active =
      to === "/"
        ? location.pathname === "/"
        : location.pathname === to || location.pathname.startsWith(`${to}/`);
    return `block rounded-lg px-3 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 min-h-[48px] flex items-center ${
      active
        ? "bg-slate-800 text-slate-100"
        : "text-slate-300 hover:bg-slate-800/80 hover:text-slate-100"
    }`;
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col" style={{ background: "var(--bg)" }}>
      <header
        className="sticky top-0 z-20 border-b"
        style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-3">
            <Link to="/" className="text-lg font-semibold shrink-0" style={{ color: "var(--text)" }}>
              Gestionale Magazzino
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Principale">
              {NAV_LINKS.map((link) => (
                <Link key={link.to} to={link.to} className={linkClass(link.to)}>
                  {link.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={toggleTheme}
                className="btn-secondary btn-sm ml-2"
                aria-label={theme === "dark" ? "Attiva tema chiaro" : "Attiva tema scuro"}
                title={theme === "dark" ? "Tema chiaro" : "Tema scuro"}
              >
                {theme === "dark" ? "Chiaro" : "Scuro"}
              </button>
              <span
                className="text-sm ml-2 max-w-[160px] truncate"
                style={{ color: "var(--text-muted)" }}
                title={user?.email}
              >
                {user?.email}
              </span>
              <button type="button" onClick={handleLogout} className="btn-secondary btn-sm ml-1">
                Esci
              </button>
            </nav>

            <button
              type="button"
              className="lg:hidden btn-secondary btn-sm"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? "Chiudi" : "Menu"}
            </button>
          </div>

          {menuOpen && (
            <nav
              id="mobile-nav"
              className="lg:hidden pb-4 flex flex-col gap-1 border-t pt-3"
              style={{ borderColor: "var(--border)" }}
              aria-label="Menu mobile"
            >
              {NAV_LINKS.map((link) => (
                <Link key={link.to} to={link.to} className={linkClass(link.to)}>
                  {link.label}
                </Link>
              ))}
              <button type="button" onClick={toggleTheme} className="btn-secondary btn-sm mx-3 mt-1">
                {theme === "dark" ? "Tema chiaro" : "Tema scuro"}
              </button>
              <p
                className="px-3 pt-2 text-sm truncate"
                style={{ color: "var(--text-muted)" }}
                title={user?.email}
              >
                {user?.email}
              </p>
              <button type="button" onClick={handleLogout} className="btn-secondary btn-sm mx-3 mt-1">
                Esci
              </button>
            </nav>
          )}
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
