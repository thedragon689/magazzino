export const PER_PAGE_OPTIONS = [10, 25, 50, 100] as const;

type Props = {
  total: number;
  perPage: number;
  page: number;
  onPerPageChange: (n: number) => void;
  onPageChange: (page: number) => void;
};

export default function Pagination({
  total,
  perPage,
  page,
  onPerPageChange,
  onPageChange,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, total);
  const selectId = "pagination-per-page";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-3">
      <div className="flex items-center gap-3">
        <label htmlFor={selectId} className="text-sm text-slate-400">
          Righe per pagina
        </label>
        <select
          id={selectId}
          className="input w-auto min-w-[80px]"
          value={perPage}
          onChange={(e) => {
            onPerPageChange(Number(e.target.value));
            onPageChange(1);
          }}
        >
          {PER_PAGE_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span className="text-sm text-slate-400">
          {start}–{end} di {total}
        </span>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          Indietro
        </button>
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          Avanti
        </button>
      </div>
    </div>
  );
}
