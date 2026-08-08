type Props = {
  children: React.ReactNode;
  tone?: "danger" | "warning" | "info";
  pulse?: boolean;
  className?: string;
};

export default function PulseBadge({
  children,
  tone = "warning",
  pulse = true,
  className = "",
}: Props) {
  return (
    <span
      className={`pulse-badge pulse-badge-${tone} inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
        pulse ? "badge-pulse" : ""
      } ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden />
      {children}
    </span>
  );
}
