"use client";

import { INTENSITIES, INTENSITY_LABEL, type Intensity } from "@/lib/constants";
import { formatPercent, titleCase } from "@/lib/format";
import type { ProvinceStat } from "./types";

const DONUT_COLORS: Record<Intensity, string> = {
  LOW: "#7dd3fc",
  MEDIUM: "#0f8581",
  HIGH: "#0f2040",
};

/** SVG Donut visualization for national verified report intensity proportions. */
export function IntensityDonut({
  breakdown,
  total,
}: {
  breakdown: Record<Intensity, number>;
  total: number;
}) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const safeTotal = Math.max(1, total);

  let offset = 0;
  const segments = INTENSITIES.map((k) => {
    const count = breakdown[k] ?? 0;
    const len = total > 0 ? (count / safeTotal) * c : 0;
    const seg = { key: k, count, len, offset, pct: total > 0 ? (count / safeTotal) * 100 : 0 };
    offset += len;
    return seg;
  });

  return (
    <div className="donut-wrap">
      <div className="donut-figure">
        <svg viewBox="0 0 140 140" className="donut-svg" role="img" aria-label="Proporsi intensitas laporan terverifikasi">
          <circle cx="70" cy="70" r={r} fill="none" stroke="var(--surface-slate)" strokeWidth="18" />
          {total > 0 &&
            segments.map((s) =>
              s.len > 0 ? (
                <circle
                  key={s.key}
                  cx="70"
                  cy="70"
                  r={r}
                  fill="none"
                  stroke={DONUT_COLORS[s.key]}
                  strokeWidth="18"
                  strokeDasharray={`${s.len} ${c - s.len}`}
                  strokeDashoffset={-s.offset}
                  transform="rotate(-90 70 70)"
                />
              ) : null
            )}
        </svg>
        <div className="donut-center">
          <strong className="num">{total.toLocaleString("id-ID")}</strong>
          <span>Terverifikasi</span>
        </div>
      </div>

      <div className="donut-pills">
        {segments.map((s) => (
          <div key={s.key} className="donut-pill">
            <span className="donut-pill-head">
              <span className="donut-dot" style={{ background: DONUT_COLORS[s.key] }} aria-hidden="true" />
              <span>{INTENSITY_LABEL[s.key]}</span>
            </span>
            <strong className="num">{formatPercent(s.pct)}</strong>
            <span className="hint num">{s.count.toLocaleString("id-ID")} laporan</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Interactive SVG/Bar regional comparison chart for active provinces. */
export function RegionalDistributionChart({
  provinces,
  selectedId,
  onSelect,
}: {
  provinces: ProvinceStat[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const active = provinces.filter((p) => p.count > 0);
  const topList = (active.length > 0 ? active : provinces.slice(0, 6)).slice(0, 12);
  const max = Math.max(1, ...topList.map((p) => p.count));
  const total = Math.max(1, active.reduce((s, p) => s + p.count, 0));

  return (
    <div className="dist-chart" role="list" aria-label="Grafik sebaran laporan per provinsi">
      {topList.map((p, idx) => {
        const pct = (p.count / max) * 100;
        const share = (p.count / total) * 100;
        const isSelected = p.id === selectedId;
        return (
          <button
            key={p.id}
            type="button"
            role="listitem"
            className={`dist-row${isSelected ? " is-selected" : ""}`}
            onClick={() => onSelect(p.id)}
          >
            <span className="dist-rank mono">{String(idx + 1).padStart(2, "0")}</span>
            <span className="dist-label">{titleCase(p.name)}</span>
            <span className="dist-track" aria-hidden="true">
              <span
                className={`dist-fill${p.dominantIntensity ? ` int-fill-${p.dominantIntensity}` : ""}`}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </span>
            <span className="dist-val num">
              <strong>{p.count.toLocaleString("id-ID")}</strong>
              <span className="muted">({formatPercent(share)})</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
