import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../services/api";

type Mode = "login" | "register";

export default function Login() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [publicRegistration, setPublicRegistration] = useState(true);
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    authApi
      .config()
      .then((c) => {
        setPublicRegistration(c.publicRegistration);
        if (!c.publicRegistration) setMode("login");
      })
      .catch(() => {
        // Keep register visible if config fails (dev convenience)
      });
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login fallito");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (password !== confirmPassword) {
      setError("Le password non coincidono.");
      return;
    }
    if (password.length < 8) {
      setError("La password deve avere almeno 8 caratteri.");
      return;
    }
    setLoading(true);
    try {
      await authApi.register(email, password);
      setSuccess("Azienda creata. Accedi come amministratore.");
      setMode("login");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registrazione fallita");
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    if (!publicRegistration) return;
    setMode((m) => (m === "login" ? "register" : "login"));
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "var(--bg)" }}
    >
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6">Gestionale Magazzino</h1>

        {publicRegistration && (
          <div className="flex gap-2 mb-6 border-b border-slate-700">
            <button
              type="button"
              onClick={() => {
                if (mode !== "login") switchMode();
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-t-lg transition ${
                mode === "login"
                  ? "bg-slate-800 text-slate-100 border-b-2 border-primary-500 -mb-px"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Accedi
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode !== "register") switchMode();
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-t-lg transition ${
                mode === "register"
                  ? "bg-slate-800 text-slate-100 border-b-2 border-primary-500 -mb-px"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Registrati
            </button>
          </div>
        )}

        {mode === "login" || !publicRegistration ? (
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-900/50 border border-red-700 text-red-200 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-lg bg-emerald-900/50 border border-emerald-700 text-emerald-200 text-sm">
                {success}
              </div>
            )}
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-400 mb-1">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="es. utente@esempio.it"
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Accesso in corso..." : "Accedi"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-900/50 border border-red-700 text-red-200 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-lg bg-emerald-900/50 border border-emerald-700 text-emerald-200 text-sm">
                {success}
              </div>
            )}
            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Email *
              </label>
              <input
                id="register-email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="es. utente@esempio.it"
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Password *
              </label>
              <input
                id="register-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Almeno 8 caratteri"
              />
            </div>
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-medium text-slate-400 mb-1"
              >
                Conferma password *
              </label>
              <input
                id="register-confirm-password"
                type="password"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Registrazione in corso..." : "Registrati"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
