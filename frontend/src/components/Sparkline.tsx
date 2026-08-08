type Props = {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
  stroke?: string;
};

/** Mini grafico a linea SVG (sparkline). */
export default function Sparkline({
  values,
  width = 72,
  height = 28,
  className = "",
  stroke = "currentColor",
}: Props) {
  const pts = values.length > 0 ? values : [0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = max - min || 1;
  const pad = 2;
  const w = width - pad * 2;
  const h = height - pad * 2;

  const path = pts
    .map((v, i) => {
      const x = pad + (pts.length === 1 ? w / 2 : (i / (pts.length - 1)) * w);
      const y = pad + h - ((v - min) / range) * h;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`text-primary-400 ${className}`}
      aria-hidden
    >
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
