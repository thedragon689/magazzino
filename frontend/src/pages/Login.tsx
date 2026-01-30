import { useState } from "react";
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
  const { login } = useAuth();
  const navigate = useNavigate();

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
      setSuccess("Registrazione completata. Accedi con le tue credenziali.");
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
    setMode((m) => (m === "login" ? "register" : "login"));
    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6 text-slate-100">
          Gestionale Magazzino
        </h1>

        <div className="flex gap-2 mb-6 border-b border-slate-700">
          <button
            type="button"
            onClick={() => switchMode()}
            className={`flex-1 py-2 text-sm font-medium rounded-t-lg transition ${
              mode === "login"
                ? "bg-slate-800 text-slate-100 border-b-2 border-primary-500 -mb-px"
                : "text-slate-500 hover:text-slate-300"
            }`}
          >
            Accedi
          </button>
          <button
            type="button"
            onClick={() => switchMode()}
            className={`flex-1 py-2 text-sm font-medium rounded-t-lg transition ${
              mode === "register"
                ? "bg-slate-800 text-slate-100 border-b-2 border-primary-500 -mb-px"
                : "text-slate-500 hover:text-slate-300"
            }`}
          >
            Registrati
          </button>
        </div>

        {mode === "login" ? (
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
              <label className="block text-sm font-medium text-slate-400 mb-1">Email</label>
              <input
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
              <label className="block text-sm font-medium text-slate-400 mb-1">Password</label>
              <input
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
              <label className="block text-sm font-medium text-slate-400 mb-1">Email *</label>
              <input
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
              <label className="block text-sm font-medium text-slate-400 mb-1">Password *</label>
              <input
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
              <label className="block text-sm font-medium text-slate-400 mb-1">Conferma password *</label>
              <input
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

        {mode === "login" && (
          <p className="mt-4 text-center text-sm text-slate-500">
            Dopo il seed: admin@gestionale.local / Admin123!
          </p>
        )}
      </div>
    </div>
  );
}
