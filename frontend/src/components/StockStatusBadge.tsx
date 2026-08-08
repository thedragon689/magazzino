import {
  getStockStatus,
  parseQty,
  STOCK_STATUS_LABEL,
  type StockStatus,
} from "../utils/stockStatus";

type Props = {
  quantity: string | number;
  minQuantity: string | number;
  className?: string;
};

const CLASS: Record<StockStatus, string> = {
  ok: "bg-emerald-500/15 text-stock-ok border-emerald-500/40",
  reorder: "bg-amber-500/15 text-stock-reorder border-amber-500/40",
  critical: "bg-red-500/15 text-stock-critical border-red-500/40",
};

export default function StockStatusBadge({ quantity, minQuantity, className = "" }: Props) {
  const status = getStockStatus(parseQty(quantity), parseQty(minQuantity));
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${CLASS[status]} ${className}`}
    >
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{
          background:
            status === "ok"
              ? "var(--stock-ok)"
              : status === "reorder"
                ? "var(--stock-reorder)"
                : "var(--stock-critical)",
        }}
        aria-hidden
      />
      {STOCK_STATUS_LABEL[status]}
    </span>
  );
}
