type Props = {
  rows?: number;
  className?: string;
};

export function SkeletonRows({ rows = 6, className = "" }: Props) {
  return (
    <div className={`space-y-3 ${className}`} aria-busy="true" aria-label="Caricamento">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-3 items-center">
          <div className="skeleton h-4 flex-1" />
          <div className="skeleton h-4 w-24 hidden sm:block" />
          <div className="skeleton h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card space-y-3">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton h-8 w-16" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 8, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="table-container p-4 space-y-3" aria-busy="true" aria-label="Caricamento tabella">
      <div className="flex gap-4 pb-2">
        {Array.from({ length: cols }, (_, i) => (
          <div key={i} className="skeleton h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className="skeleton h-10 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
