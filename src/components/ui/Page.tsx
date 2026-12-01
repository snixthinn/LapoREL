export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div className="page-header-copy">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
}

export type SummaryItem = {
  label: string;
  value: number | string;
  note?: string;
  primary?: boolean;
  icon?: React.ReactNode;
};

/** Civic KPI strip with clear numeric hierarchy. */
export function SummaryStrip({ items, label }: { items: SummaryItem[]; label: string }) {
  return (
    <dl className={`summary-strip${items.length === 3 ? " three" : ""}`} aria-label={label}>
      {items.map((i) => (
        <div key={i.label} className={`kpi-cell${i.primary ? " primary" : ""}`}>
          <div className="kpi-head">
            <dt>{i.label}</dt>
            {i.icon && <span className="kpi-icon" aria-hidden="true">{i.icon}</span>}
          </div>
          <dd>{typeof i.value === "number" ? i.value.toLocaleString("id-ID") : i.value}</dd>
          {i.note && <div className="sub">{i.note}</div>}
        </div>
      ))}
    </dl>
  );
}

export function StatisticCard({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <dl className="stat" style={{ margin: 0 }}>
      <dt>{label}</dt>
      <dd>{typeof value === "number" ? value.toLocaleString("id-ID") : value}</dd>
      {note && <div className="sub">{note}</div>}
    </dl>
  );
}
