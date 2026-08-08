type Props = {
  children: React.ReactNode;
  tone?: "danger" | "warning" | "info";
  pulse?: boolean;
  className?: string;
};

const TONE = {
  danger: "bg-red-500/20 text-red-300 border-red-500/50",
  warning: "bg-amber-500/20 text-amber-300 border-amber-500/50",
  info: "bg-sky-500/20 text-sky-300 border-sky-500/50",
};

export default function PulseBadge({
  children,
  tone = "warning",
  pulse = true,
  className = "",
}: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${TONE[tone]} ${
        pulse ? "badge-pulse" : ""
      } ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}
