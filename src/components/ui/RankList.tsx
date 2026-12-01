import type { CSSProperties } from "react";

/** Shared ranked-data list: consistent rank, name, inline proportional bar, and tabular value. */
export type RankItem = {
  id: string;
  label: string;
  sublabel?: string;
  count: number;
  suffix?: string;
  barColor?: string;
  onClick?: () => void;
};

export function RankList({
  items,
  max,
  ariaLabel,
  flush,
}: {
  items: RankItem[];
  max?: number;
  ariaLabel?: string;
  flush?: boolean;
}) {
  const ceiling = Math.max(1, max ?? Math.max(...items.map((i) => i.count), 1));
  return (
    <ol
      className="rank-list"
      aria-label={ariaLabel}
      style={flush ? { margin: "var(--s-2) calc(-1 * var(--s-5)) 0" } : undefined}
    >
      {items.map((item, i) => {
        const barStyle: CSSProperties = {
          width: `${(item.count / ceiling) * 100}%`,
          ...(item.barColor ? { background: item.barColor } : {}),
        };
        return (
          <li key={item.id}>
            <span className="rank-n">{String(i + 1).padStart(2, "0")}</span>
            <div className="rank-main">
              {item.onClick ? (
                <button type="button" className="link-button" onClick={item.onClick}>
                  {item.label}
                </button>
              ) : (
                <span className="rank-name">{item.label}</span>
              )}
              {item.sublabel && <span className="cell-sub">{item.sublabel}</span>}
              <div className="bar" aria-hidden="true">
                <span style={barStyle} />
              </div>
            </div>
            <span className="rank-val">
              {item.count.toLocaleString("id-ID")}
              {item.suffix && (
                <span className="muted" style={{ fontWeight: 400, fontSize: "var(--text-xs)", marginLeft: 4 }}>
                  {item.suffix}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
