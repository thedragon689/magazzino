type Props = {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  className?: string;
  color?: string;
};

/** Anello di riempimento 0–1. */
export default function RingProgress({
  value,
  size = 56,
  strokeWidth = 6,
  label,
  className = "",
  color,
}: Props) {
  const t = Math.min(1, Math.max(0, value));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - t);
  const pct = Math.round(t * 100);
  const stroke = color ?? (t < 0.35 ? "var(--stock-critical)" : t < 0.65 ? "var(--stock-reorder)" : "var(--stock-ok)");

  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={label ?? `${pct}%`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
          opacity={0.5}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="50%"
          dominantBaseline="central"
          textAnchor="middle"
          className="tabular"
          fill="var(--text)"
          fontSize={size * 0.22}
          fontWeight={600}
        >
          {pct}%
        </text>
      </svg>
      {label && <span className="text-xs text-[var(--text-muted)]">{label}</span>}
    </div>
  );
}
