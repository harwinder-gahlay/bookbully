export function TooltipBox({ title, rows }: { title: string; rows: { label: string; value: string }[] }) {
  return (
    <div className="rounded-sm border border-line bg-white px-3 py-2 text-sm shadow-lift">
      <p className="text-muted">{title}</p>
      {rows.map((r) => <p key={r.label}><span className="font-medium">{r.value}</span> {r.label && <span className="text-muted">{r.label}</span>}</p>)}
    </div>
  );
}
