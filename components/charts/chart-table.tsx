import { td, th } from "@/components/ui/layout";

/** The same numbers as text, for screen readers and anyone who prefers to read them. */
export function ChartTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="inline-flex min-h-11 items-center text-muted underline underline-offset-4">View as a table</summary>
      <div className="mt-2 max-h-80 overflow-auto" tabIndex={0} role="region" aria-label="Chart data">
        <table className="w-full">
          <thead><tr>{head.map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={td}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
