import { useToast } from "../context/ToastContext";

const typeStyles = {
  success: "bg-emerald-900/95 border-emerald-600 text-emerald-100",
  error: "bg-red-900/95 border-red-600 text-red-100",
  info: "bg-sky-900/95 border-sky-600 text-sky-100",
};

export default function ToastContainer() {
  const { toasts, remove } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-[100] flex flex-col gap-2 items-end pointer-events-none sm:left-auto sm:right-4 sm:max-w-sm"
      aria-live="polite"
    >
      <div className="flex w-full flex-col gap-2 pointer-events-auto sm:w-auto sm:min-w-[280px] sm:max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-lg ${typeStyles[t.type]}`}
          >
            <span className="text-sm">{t.message}</span>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="shrink-0 text-slate-200 hover:text-white transition p-1"
              aria-label="Chiudi"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
