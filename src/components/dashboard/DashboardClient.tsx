"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IconBuildings,
  IconChartBar,
  IconCheck,
  IconInfo,
  IconMap,
  IconPencil,
  IconShield,
  IconSort,
  IconSortDown,
  IconSortUp,
  IconTable,
} from "@/components/ui/Icons";
import { StatisticCard } from "@/components/ui/Page";
import { RankList } from "@/components/ui/RankList";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { IntensityBadge } from "@/components/ui/Badges";
import { apiFetch } from "@/lib/client-api";
import { INTENSITIES, INTENSITY_LABEL, PERIODS, PERIOD_LABEL, TRANSPARENCY_NOTE, type Intensity, type Period } from "@/lib/constants";
import { formatPercent, titleCase } from "@/lib/format";
import { IntensityDonut, RegionalDistributionChart } from "./NationalCharts";
import { buildMapBins, colorFor, type DashboardData, type ProvinceDetail } from "./types";

const IndonesiaMap = dynamic(() => import("./IndonesiaMap"), {
  ssr: false,
  loading: () => <LoadingState label="Memuat peta wilayah…" />,
});

type SortKey = "name" | "count" | "intensity";
type SortDir = "asc" | "desc";
const INTENSITY_ORDER: Record<Intensity, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

const PERIOD_SHORT: Record<Period, string> = {
  "7d": "7 Hari",
  "30d": "30 Hari",
  "90d": "90 Hari",
  "365d": "1 Tahun",
  all: "Semua",
};

export function DashboardClient() {
  const [period, setPeriod] = useState<Period>("all");
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ProvinceDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("count");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const detailRef = useRef<HTMLElement>(null);

  const selectProvince = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id && typeof window !== "undefined" && window.innerWidth < 1120) {
      requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<DashboardData>(`/api/dashboard?period=${period}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let stale = false;
    setDetailError(null);
    apiFetch<ProvinceDetail>(`/api/dashboard/provinces/${selectedId}?period=${period}`)
      .then((d) => !stale && setDetail(d))
      .catch((e) => !stale && setDetailError(e instanceof Error ? e.message : "Terjadi kesalahan."));
    return () => {
      stale = true;
    };
  }, [selectedId, period, data]);

  const bins = useMemo(() => buildMapBins(Math.max(0, ...(data?.provinces.map((p) => p.count) ?? [0]))), [data]);

  const sortedProvinces = useMemo(() => {
    const rows = [...(data?.provinces ?? [])];
    const dir = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (sortKey === "name") return dir * a.name.localeCompare(b.name);
      if (sortKey === "intensity") {
        const av = a.dominantIntensity ? INTENSITY_ORDER[a.dominantIntensity] : 0;
        const bv = b.dominantIntensity ? INTENSITY_ORDER[b.dominantIntensity] : 0;
        return dir * (av - bv) || b.count - a.count;
      }
      return dir * (a.count - b.count) || a.name.localeCompare(b.name);
    });
    return rows;
  }, [data, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  function sortIcon(key: SortKey) {
    if (sortKey !== key) return <IconSort />;
    return sortDir === "asc" ? <IconSortUp /> : <IconSortDown />;
  }

  const hasData = (data?.overview.verified ?? 0) > 0;
  const highPctNum = data && data.overview.verified > 0 ? (data.overview.highIntensity / data.overview.verified) * 100 : 0;
  const highPct = formatPercent(highPctNum);
  const provinceCoveragePct = data ? Math.round((data.overview.activeProvinces / 34) * 100) : 0;
  const breakdown: Record<Intensity, number> = data?.intensityBreakdown ?? {
    LOW: 0,
    MEDIUM: 0,
    HIGH: data?.overview.highIntensity ?? 0,
  };
  const activeProvincesList = useMemo(() => (data?.provinces ?? []).filter((p) => p.count > 0), [data]);

  return (
    <>
      <section className="civic-hero">
        <div className="container container-wide">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Intelijen Pemantauan Wilayah</h1>
              <p>
                Observasi masyarakat terverifikasi di 34 provinsi Indonesia. Hanya laporan yang telah lolos tinjauan
                administrator yang masuk ke peta dan statistik publik.
              </p>
            </div>
            <div className="civic-hero-actions">
              <div className="period-pills" role="group" aria-label="Pilih periode pelaporan">
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`period-pill${period === p ? " is-active" : ""}`}
                    aria-pressed={period === p}
                    onClick={() => setPeriod(p)}
                  >
                    {PERIOD_SHORT[p]}
                  </button>
                ))}
              </div>
              <Link href="/lapor" className="btn btn-teal hero-cta">
                <IconPencil />
                Buat Laporan
              </Link>
            </div>
          </div>

          <div className="hero-guardrail" role="note">
            <span className="hero-guardrail-badge">
              <IconInfo />
              <span>Metodologi Data</span>
            </span>
            <p>
              <strong>{TRANSPARENCY_NOTE}</strong> Angka pada portal ini merekam volume laporan masyarakat yang telah
              diverifikasi pada periode <strong>{PERIOD_LABEL[period]}</strong>, bukan estimasi prevalensi populasi.
            </p>
            {loading && data && (
              <span className="hero-updating" role="status" aria-live="polite">
                Memperbarui…
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="container container-wide dash-canvas">
        {loading && !data && <div className="panel-card"><LoadingState label="Memuat data pemantauan…" /></div>}
        {error && <div className="panel-card"><ErrorState message={error} onRetry={load} /></div>}

        {data && !error && (
          <div className={`stack dash-stack${loading ? " is-updating" : ""}`} aria-busy={loading}>
            <section className="kpi-bento" aria-label="Ringkasan statistik laporan terverifikasi">
              <article className="kpi-hero-card">
                <div className="kpi-module-head">
                  <span className="kpi-label">Laporan Terverifikasi</span>
                  <span className="kpi-chip-dark">
                    <IconCheck />
                    {PERIOD_LABEL[period]}
                  </span>
                </div>
                <div className="kpi-hero-figure num">{data.overview.verified.toLocaleString("id-ID")}</div>
                <div className="kpi-ratio-wrap">
                  <div className="stacked-bar" aria-hidden="true">
                    {INTENSITIES.map((k) => {
                      const pct = (breakdown[k] / Math.max(1, data.overview.verified)) * 100;
                      return pct > 0 ? <span key={k} className={`int-${k}`} style={{ width: `${pct}%` }} /> : null;
                    })}
                  </div>
                  <div className="kpi-ratio-legend">
                    {INTENSITIES.map((k) => (
                      <span key={k}>
                        <i className={`swatch-dot int-${k}`} aria-hidden="true" />
                        {INTENSITY_LABEL[k]}: <strong className="num">{breakdown[k].toLocaleString("id-ID")}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              </article>

              <article className="kpi-reach-card">
                <div className="kpi-module-head">
                  <span className="kpi-label">Jangkauan Wilayah</span>
                  <IconMap className="kpi-mod-icon" />
                </div>
                <div className="kpi-reach-split">
                  <div>
                    <div className="kpi-sub-num num">
                      {data.overview.activeProvinces}
                      <span>/34</span>
                    </div>
                    <div className="kpi-sub-title">Provinsi terdata</div>
                  </div>
                  <div className="kpi-reach-divider" aria-hidden="true" />
                  <div>
                    <div className="kpi-sub-num num">{data.overview.monitoredAreas.toLocaleString("id-ID")}</div>
                    <div className="kpi-sub-title">Kabupaten/kota aktif</div>
                  </div>
                </div>
                <div className="kpi-coverage-foot">
                  <div className="kpi-coverage-bar" aria-hidden="true">
                    <span style={{ width: `${provinceCoveragePct}%` }} />
                  </div>
                  <span className="hint num">{provinceCoveragePct}% cakupan provinsi nasional</span>
                </div>
              </article>

              <article className="kpi-signal-card">
                <div className="kpi-module-head">
                  <span className="kpi-label">Sinyal Intensitas Tinggi</span>
                  <IconShield className="kpi-mod-icon" />
                </div>
                <div className="kpi-signal-body">
                  <div className="kpi-sub-num num">{data.overview.highIntensity.toLocaleString("id-ID")}</div>
                  <span className="kpi-share-pill num">{highPct} dari total</span>
                </div>
                <p className="hint">Pengamatan dengan perkiraan lebih dari 5 orang di lokasi terverifikasi.</p>
              </article>
            </section>

            {!hasData ? (
              <div className="panel-card">
                <EmptyState title="Belum ada laporan terverifikasi">
                  <span>
                    Belum ada laporan terverifikasi pada periode {PERIOD_LABEL[period].toLowerCase()}. Peta dan
                    peringkat terisi setelah laporan masyarakat diverifikasi administrator.
                  </span>
                  {period !== "all" && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: "var(--s-2)" }}
                      onClick={() => setPeriod("all")}
                    >
                      Tampilkan semua waktu
                    </button>
                  )}
                </EmptyState>
              </div>
            ) : (
              <>
                <section className="dash-geo-grid" aria-label="Peta sebaran dan intelijen provinsi">
                  <section className="panel-card map-panel" aria-labelledby="map-title">
                    <header className="panel-head map-card-head">
                      <div>
                        <h2 id="map-title">Sebaran Terverifikasi Nasional</h2>
                        <p className="hint">Klik provinsi pada peta atau gunakan pemilih cepat untuk membuka rincian wilayah.</p>
                      </div>
                      <div className="row map-toolbar">
                        <div className="field" style={{ minWidth: 190 }}>
                          <label htmlFor="province-filter" className="sr-only">Pilih provinsi</label>
                          <select
                            id="province-filter"
                            className="select select-compact"
                            value={selectedId ?? ""}
                            onChange={(e) => selectProvince(e.target.value || null)}
                          >
                            <option value="">Semua provinsi (Nasional)</option>
                            {[...data.provinces].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
                              <option key={p.id} value={p.id}>{titleCase(p.name)}</option>
                            ))}
                          </select>
                        </div>
                        <div className="segmented" role="group" aria-label="Mode tampilan sebaran">
                          <button
                            type="button"
                            className={`seg-btn${!showTable ? " is-active" : ""}`}
                            aria-pressed={!showTable}
                            onClick={() => setShowTable(false)}
                          >
                            <IconMap />
                            Peta
                          </button>
                          <button
                            type="button"
                            className={`seg-btn${showTable ? " is-active" : ""}`}
                            aria-pressed={showTable}
                            onClick={() => setShowTable(true)}
                          >
                            <IconTable />
                            Tabel
                          </button>
                        </div>
                      </div>
                    </header>

                    {activeProvincesList.length > 0 && (
                      <div className="quick-chips" aria-label="Akses cepat provinsi aktif">
                        <span className="quick-chips-label">Sorotan aktif:</span>
                        <button
                          type="button"
                          className={`quick-chip${selectedId === null ? " is-active" : ""}`}
                          onClick={() => selectProvince(null)}
                        >
                          Nasional
                        </button>
                        {activeProvincesList.slice(0, 6).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            className={`quick-chip${selectedId === p.id ? " is-active" : ""}`}
                            onClick={() => selectProvince(p.id)}
                          >
                            <span>{titleCase(p.name)}</span>
                            <span className="num quick-chip-count">{p.count}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {showTable ? (
                      <div className="table-wrap" style={{ maxHeight: 500, overflowY: "auto" }}>
                        <table className="data">
                          <thead>
                            <tr>
                              <th aria-sort={sortKey === "name" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                                <button type="button" className="sort-btn" data-active={sortKey === "name"} onClick={() => toggleSort("name")}>
                                  Provinsi {sortIcon("name")}
                                </button>
                              </th>
                              <th className="right" aria-sort={sortKey === "count" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                                <button type="button" className="sort-btn" data-active={sortKey === "count"} onClick={() => toggleSort("count")}>
                                  Terverifikasi {sortIcon("count")}
                                </button>
                              </th>
                              <th aria-sort={sortKey === "intensity" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                                <button type="button" className="sort-btn" data-active={sortKey === "intensity"} onClick={() => toggleSort("intensity")}>
                                  Intensitas dominan {sortIcon("intensity")}
                                </button>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {sortedProvinces.map((p) => (
                              <tr key={p.id} className={p.id === selectedId ? "row-selected" : undefined}>
                                <td>
                                  <button type="button" className="link-button" onClick={() => selectProvince(p.id)}>
                                    {titleCase(p.name)}
                                  </button>
                                </td>
                                <td className="right num">
                                  <span className="row" style={{ justifyContent: "flex-end", gap: "var(--s-2)" }}>
                                    <span
                                      className={`swatch${p.count === 0 ? " none" : ""}`}
                                      style={{ background: colorFor(p.count, bins) }}
                                      aria-hidden="true"
                                    />
                                    <span>{p.count.toLocaleString("id-ID")}</span>
                                  </span>
                                </td>
                                <td><IntensityBadge intensity={p.dominantIntensity} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <>
                        <IndonesiaMap provinces={data.provinces} bins={bins} selectedId={selectedId} onSelect={selectProvince} />
                        <div className="map-legend" aria-label="Legenda kategori laporan terverifikasi">
                          <div className="legend-header">
                            <strong className="legend-title">Skala Kategori Laporan Terverifikasi</strong>
                            <span className="hint">Berdasarkan jumlah laporan terverifikasi per provinsi</span>
                          </div>
                          <div className="legend-items">
                            {bins.map((b, idx) => (
                              <div key={b.color} className="legend-item">
                                <span
                                  className={`swatch legend-swatch${idx === 0 ? " none" : ""}`}
                                  style={{ background: b.color }}
                                  aria-hidden="true"
                                />
                                <span className="legend-item-text">
                                  <span className="legend-cat">{b.category}</span>
                                  <span className="legend-range mono">{b.label}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </section>

                  <ProvincePanel
                    ref={detailRef}
                    detail={detail}
                    selectedId={selectedId}
                    error={detailError}
                    data={data}
                    breakdown={breakdown}
                    onSelect={selectProvince}
                  />
                </section>

                <section className="dash-analytics-grid" aria-label="Peringkat dan sebaran wilayah">
                  <article className="panel-card" aria-labelledby="chart-prov">
                    <header className="panel-head">
                      <div>
                        <h2 id="chart-prov">Distribusi Laporan per Provinsi</h2>
                        <p className="hint">Perbandingan volume laporan terverifikasi antarprovinsi aktif (klik baris untuk detail).</p>
                      </div>
                      <span className="pill-badge">
                        <IconChartBar />
                        {activeProvincesList.length} Provinsi Aktif
                      </span>
                    </header>
                    <div className="body">
                      <RegionalDistributionChart
                        provinces={data.provinces}
                        selectedId={selectedId}
                        onSelect={(id) => selectProvince(id === selectedId ? null : id)}
                      />
                    </div>
                  </article>

                  <article className="panel-card" aria-labelledby="top-regions">
                    <header className="panel-head">
                      <div>
                        <h2 id="top-regions">Lima Wilayah Teratas</h2>
                        <p className="hint">Kabupaten/kota dengan volume terverifikasi tertinggi pada periode terpilih.</p>
                      </div>
                      <span className="pill-badge">
                        <IconBuildings />
                        Kabupaten / Kota
                      </span>
                    </header>
                    {data.topRegions.length === 0 ? (
                      <EmptyState title="Belum ada peringkat">Peringkat muncul setelah ada laporan terverifikasi.</EmptyState>
                    ) : (
                      <div className="table-wrap">
                        <table className="data responsive density-compact">
                          <thead>
                            <tr>
                              <th>No.</th>
                              <th>Wilayah</th>
                              <th className="right">Jumlah</th>
                              <th className="right">Porsi</th>
                              <th>Intensitas</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.topRegions.map((r) => (
                              <tr key={r.id}>
                                <td data-label="Peringkat" className="mono">
                                  <span className="rank-pill">{String(r.rank).padStart(2, "0")}</span>
                                </td>
                                <td data-label="Wilayah">
                                  <div className="cell-group">
                                    <strong>{titleCase(r.name)}</strong>
                                    <span className="cell-sub">{titleCase(r.provinceName)}</span>
                                  </div>
                                </td>
                                <td data-label="Jumlah" className="right num">
                                  <strong>{r.count.toLocaleString("id-ID")}</strong>
                                </td>
                                <td data-label="Porsi" className="right num">
                                  <div className="share-cell">
                                    <span>{formatPercent(r.percentage)}</span>
                                    <div className="bar bar-teal" style={{ width: 88 }} aria-hidden="true">
                                      <span style={{ width: `${Math.min(100, r.percentage)}%` }} />
                                    </div>
                                  </div>
                                </td>
                                <td data-label="Intensitas"><IntensityBadge intensity={r.dominantIntensity} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </article>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function ProvincePanel({
  ref, detail, selectedId, error, data, breakdown, onSelect,
}: {
  ref: React.RefObject<HTMLElement | null>;
  detail: ProvinceDetail | null;
  selectedId: string | null;
  error: string | null;
  data: DashboardData;
  breakdown: Record<Intensity, number>;
  onSelect: (id: string | null) => void;
}) {
  if (selectedId) {
    return (
      <section ref={ref} className="panel-card side-panel" aria-labelledby="detail-title" aria-live="polite">
        <header className="panel-head">
          <div>
            <h2 id="detail-title">{detail ? titleCase(detail.province.name) : "Memuat…"}</h2>
            <p className="hint">Rincian kabupaten/kota &amp; konteks area provinsi</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(null)}>Tutup detail</button>
        </header>
        {error ? (
          <ErrorState message={error} />
        ) : !detail ? (
          <LoadingState />
        ) : detail.total === 0 ? (
          <EmptyState title="Belum ada laporan terverifikasi">Tidak ada laporan terverifikasi di provinsi ini pada periode terpilih.</EmptyState>
        ) : (
          <div key={detail.province.id} className="body stack panel-enter">
            <div className="panel-stat-box">
              <StatisticCard label="Total terverifikasi di provinsi" value={detail.total} />
            </div>

            <div>
              <h3 className="section-title">Intensitas pengamatan</h3>
              <div className="stacked-bar" aria-hidden="true">
                {INTENSITIES.map((k) => {
                  const pct = (detail.intensity[k] / Math.max(1, detail.total)) * 100;
                  return pct > 0 ? <span key={k} className={`int-${k}`} style={{ width: `${pct}%` }} /> : null;
                })}
              </div>
              <ul className="legend-rows">
                {INTENSITIES.map((k) => {
                  const pct = (detail.intensity[k] / Math.max(1, detail.total)) * 100;
                  return (
                    <li key={k}>
                      <span className={`swatch int-${k}`} aria-hidden="true" />
                      <span>{INTENSITY_LABEL[k]}</span>
                      <span className="v">
                        {detail.intensity[k].toLocaleString("id-ID")}{" "}
                        <span className="muted" style={{ fontWeight: 400 }}>({formatPercent(pct)})</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h3 className="section-title">Kabupaten/kota</h3>
              <RankList
                flush
                ariaLabel="Peringkat kabupaten/kota"
                items={detail.regencies.slice(0, 8).map((r) => ({
                  id: r.id,
                  label: titleCase(r.name),
                  count: r.count,
                  barColor: "var(--teal-600)",
                }))}
              />
              {detail.regencies.length > 8 && (
                <p className="hint" style={{ marginTop: "var(--s-2)" }}>
                  Menampilkan 8 teratas dari {detail.regencies.length} kabupaten/kota.
                </p>
              )}
            </div>

            <div>
              <h3 className="section-title">Konteks area</h3>
              <RankList
                flush
                ariaLabel="Distribusi konteks area"
                items={detail.contexts.map((c) => ({
                  id: c.context,
                  label: c.context,
                  count: c.count,
                }))}
              />
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="panel-card side-panel" aria-labelledby="prop-title">
      <header className="panel-head">
        <div>
          <h2 id="prop-title">Proporsi Intensitas Nasional</h2>
          <p className="hint">Komposisi tingkat intensitas dan konteks area terpantau</p>
        </div>
      </header>
      <div className="body stack">
        <IntensityDonut breakdown={breakdown} total={data.overview.verified} />

        {data.topContexts && data.topContexts.length > 0 && (
          <div className="intel-subblock">
            <h3 className="section-title">Konteks Area Terbanyak</h3>
            <RankList
              flush
              ariaLabel="Konteks area terbanyak nasional"
              items={data.topContexts.slice(0, 4).map((c) => ({
                id: c.context,
                label: c.context,
                count: c.count,
                barColor: "var(--navy-700)",
              }))}
            />
          </div>
        )}

        {data.topProvinces.length > 0 && (
          <div className="intel-subblock">
            <h3 className="section-title">Provinsi Teratas</h3>
            <RankList
              flush
              ariaLabel="Peringkat provinsi"
              items={data.topProvinces.map((p) => ({
                id: p.id,
                label: titleCase(p.name),
                count: p.count,
                barColor: "var(--teal-600)",
                onClick: () => onSelect(p.id),
              }))}
            />
          </div>
        )}
      </div>
    </section>
  );
}
