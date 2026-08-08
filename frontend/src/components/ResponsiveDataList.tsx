import type { ReactNode } from "react";

export type Column<T> = {
  key: string;
  header: string;
  className?: string;
  hideOnCard?: boolean;
  render: (row: T) => ReactNode;
};

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
  /** Titolo card mobile */
  cardTitle: (row: T) => ReactNode;
  cardSubtitle?: (row: T) => ReactNode;
  cardActions?: (row: T) => ReactNode;
};

/**
 * Desktop: tabella zebra. Tablet/mobile: card touch-friendly.
 */
export default function ResponsiveDataList<T>({
  rows,
  columns,
  rowKey,
  empty,
  cardTitle,
  cardSubtitle,
  cardActions,
}: Props<T>) {
  if (rows.length === 0) {
    return <>{empty ?? <p className="text-[var(--text-muted)] text-center py-8">Nessun dato.</p>}</>;
  }

  return (
    <>
      <div className="table-container hidden md:block">
        <table className="table w-full">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={col.className}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((col) => (
                  <td key={col.key} className={col.className}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="md:hidden space-y-3">
        {rows.map((row) => (
          <article key={rowKey(row)} className="card p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-[var(--text)] truncate">{cardTitle(row)}</h3>
                {cardSubtitle && (
                  <p className="text-sm text-[var(--text-muted)] mt-0.5">{cardSubtitle(row)}</p>
                )}
              </div>
              {cardActions && <div className="shrink-0 flex flex-col gap-2">{cardActions(row)}</div>}
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {columns
                .filter((c) => !c.hideOnCard)
                .map((col) => (
                  <div key={col.key}>
                    <dt className="text-xs uppercase tracking-wide text-[var(--text-muted)]">
                      {col.header}
                    </dt>
                    <dd className="mt-1 tabular">{col.render(row)}</dd>
                  </div>
                ))}
            </dl>
          </article>
        ))}
      </div>
    </>
  );
}
