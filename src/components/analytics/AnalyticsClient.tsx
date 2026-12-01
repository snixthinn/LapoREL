"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { IntensityDonut, RegionalDistributionChart } from "@/components/dashboard/NationalCharts";
import type { ProvinceStat } from "@/components/dashboard/types";
import {
  IconBuildings,
  IconChartBar,
  IconCheck,
  IconInfo,
  IconPencil,
  IconShield,
  IconTrendUp,
} from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/client-api";
import { INTENSITIES, INTENSITY_LABEL, PERIODS, PERIOD_LABEL, TRANSPARENCY_NOTE, type Intensity, type Period } from "@/lib/constants";
import { formatPercent } from "@/lib/format";

type TimelineBucket = {
  key: string;
  label: string;
  low: number;
  medium: number;
  high: number;
  total: number;
};

type ContextRow = {
  context: string;
  low: number;
  medium: number;
  high: number;
  total: number;
  share: number;
};

type AnalyticsData = {
  period: Period;
  overview: { verified: number; activeProvinces: number; monitoredAreas: number; highIntensity: number };
  intensityBreakdown: Record<Intensity, number>;
  granularity: "daily" | "monthly";
  timeline: TimelineBucket[];
  contextMatrix: ContextRow[];
  topProvinces: ProvinceStat[];
};

const PERIOD_SHORT: Record<Period, string> = {
  "7d": "7 Hari",
  "30d": "30 Hari",
  "90d": "90 Hari",
  "365d": "1 Tahun",
  all: "Semua",
};

export function AnalyticsClient() {
  const [period, setPeriod] = useState<Period>("all");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<AnalyticsData>(`/api/analytics?period=${period}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat analitik.");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxBucket = Math.max(1, ...(data?.timeline.map((b) => b.total) ?? [1]));
  const topContext = data?.contextMatrix[0] && data.contextMatrix[0].total > 0 ? data.contextMatrix[0] : null;
  const highPct = data?.overview.verified
    ? formatPercent((data.overview.highIntensity / data.overview.verified) * 100)
    : "0%";

  return (
    <>
      <section className="civic-hero">
        <div className="container container-wide">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Analitik &amp; Tren Nasional</h1>
              <p>
                Pola temporal laporan terverifikasi, komposisi intensitas, dan distribusi konteks lokasi pengamatan di
                seluruh Indonesia.
              </p>
            </div>
            <div className="civic-hero-actions">
              <div className="period-pills" role="group" aria-label="Rentang waktu analitik">
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={period === p}
                    className={`period-pill${period === p ? " is-active" : ""}`}
                    onClick={() => setPeriod(p)}
                  >
                    {PERIOD_SHORT[p]}
                  </button>
                ))}
              </div>
              <Link href="/lapor" className="btn btn-primary hero-cta">
                <IconPencil />
                Buat Laporan
              </Link>
            </div>
          </div>

          <div className="hero-guardrail" role="note">
            <span className="hero-guardrail-badge">
              <IconInfo />
              <span>Catatan Data</span>
            </span>
            <p>
              <strong>{TRANSPARENCY_NOTE}</strong> Grafik tren disusun dari laporan terverifikasi untuk periode{" "}
              <strong>{PERIOD_LABEL[period].toLowerCase()}</strong>.
            </p>
          </div>
        </div>
      </section>

      <div className="container container-wide dash-canvas">
        {loading && !data ? (
          <div className="panel-card">
            <LoadingState label="Memuat data analitik dan tren…" />
          </div>
        ) : error && !data ? (
          <div className="panel-card">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : data ? (
          <div className={`stack dash-stack${loading ? " is-updating" : ""}`} aria-busy={loading}>
            <section className="kpi-bento" aria-label="Ringkasan analitik terverifikasi">
              <article className="kpi-hero-card">
                <div className="kpi-module-head">
                  <span className="kpi-label">Total Terverifikasi</span>
                  <span className="kpi-chip-dark">
                    <IconCheck />
                    {PERIOD_LABEL[period]}
                  </span>
                </div>
                <div className="kpi-hero-figure num">{data.overview.verified.toLocaleString("id-ID")}</div>
                <div className="kpi-ratio-wrap">
                  <div className="kpi-ratio-legend">
                    {INTENSITIES.map((k) => (
                      <span key={k}>
                        <i className={`swatch-dot int-${k}`} aria-hidden="true" />
                        {INTENSITY_LABEL[k]}:{" "}
                        <strong className="num">{(data.intensityBreakdown[k] ?? 0).toLocaleString("id-ID")}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              </article>

              <article className="kpi-reach-card">
                <div className="kpi-module-head">
                  <span className="kpi-label">Konteks Dominan</span>
                  <IconBuildings className="kpi-mod-icon" />
                </div>
                <div className="kpi-reach-split">
                  <div>
                    <div className="kpi-sub-num" style={{ fontSize: "1.45rem" }}>
                      {topContext ? topContext.context : "Belum ada"}
                    </div>
                    <div className="kpi-sub-title">
                      {topContext
                        ? `${topContext.total.toLocaleString("id-ID")} laporan (${formatPercent(topContext.share)})`
                        : "Menunggu data terverifikasi"}
                    </div>
                  </div>
                </div>
                <p className="hint" style={{ marginTop: "var(--s-2)" }}>
                  Kategori lokasi dengan frekuensi observasi terverifikasi tertinggi.
                </p>
              </article>

              <article className="kpi-signal-card">
                <div className="kpi-module-head">
                  <span className="kpi-label">Proporsi Intensitas Tinggi</span>
                  <IconShield className="kpi-mod-icon" />
                </div>
                <div className="kpi-signal-body">
                  <div className="kpi-sub-num num">{highPct}</div>
                  <span className="kpi-share-pill num">{data.overview.highIntensity} kasus</span>
                </div>
                <p className="hint">
                  Dari {data.overview.activeProvinces} provinsi dan {data.overview.monitoredAreas} kabupaten/kota
                  terdata.
                </p>
              </article>
            </section>

            {data.overview.verified === 0 ? (
              <div className="panel-card">
                <EmptyState title="Belum ada data tren pada periode ini">
                  <span>
                    Grafik tren waktu, matriks konteks lokasi, dan proporsi intensitas akan terisi otomatis setelah ada
                    laporan terverifikasi administrator.
                  </span>
                </EmptyState>
              </div>
            ) : (
              <>
                <div className="dash-analytics-grid">
                  <article className="panel-card">
                    <header className="panel-head">
                      <div>
                        <h2>
                          <IconTrendUp /> Linimasa Laporan Terverifikasi
                        </h2>
                        <p className="hint">
                          Agregasi {data.granularity === "monthly" ? "bulanan (12 bulan terakhir)" : "harian (14 hari aktif terakhir)"} berdasarkan tingkat intensitas.
                        </p>
                      </div>
                    </header>

                    <div className="body">
                      <div className="timeline-chart" role="img" aria-label="Grafik batang linimasa laporan terverifikasi">
                        {data.timeline.map((b) => {
                          const heightPct = Math.max(8, Math.round((b.total / maxBucket) * 100));
                          const lowPct = b.total ? (b.low / b.total) * 100 : 0;
                          const medPct = b.total ? (b.medium / b.total) * 100 : 0;
                          const highSegPct = b.total ? (b.high / b.total) * 100 : 0;
                          return (
                            <div
                              key={b.key}
                              className="timeline-col"
                              title={`${b.label}: ${b.total} laporan (R:${b.low}, S:${b.medium}, T:${b.high})`}
                            >
                              <span className="timeline-count num">{b.total}</span>
                              <div className="timeline-bar-track">
                                <div className="timeline-bar-stack" style={{ height: `${heightPct}%` }}>
                                  {highSegPct > 0 && <span className="tl-seg int-HIGH" style={{ height: `${highSegPct}%` }} />}
                                  {medPct > 0 && <span className="tl-seg int-MEDIUM" style={{ height: `${medPct}%` }} />}
                                  {lowPct > 0 && <span className="tl-seg int-LOW" style={{ height: `${lowPct}%` }} />}
                                </div>
                              </div>
                              <span className="timeline-label">{b.label}</span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="timeline-legend">
                        <span>
                          <i className="swatch-dot int-LOW" aria-hidden="true" /> Rendah
                        </span>
                        <span>
                          <i className="swatch-dot int-MEDIUM" aria-hidden="true" /> Sedang
                        </span>
                        <span>
                          <i className="swatch-dot int-HIGH" aria-hidden="true" /> Tinggi
                        </span>
                      </div>
                    </div>
                  </article>

                  <article className="panel-card">
                    <header className="panel-head">
                      <div>
                        <h2>Komposisi Intensitas</h2>
                        <p className="hint">Perbandingan intensitas pengamatan pada periode terpilih.</p>
                      </div>
                    </header>
                    <div className="body">
                      <IntensityDonut breakdown={data.intensityBreakdown} total={data.overview.verified} />
                    </div>
                  </article>
                </div>

                <div className="dash-analytics-grid">
                  <article className="panel-card">
                    <header className="panel-head">
                      <div>
                        <h2>
                          <IconBuildings /> Matriks Konteks Area
                        </h2>
                        <p className="hint">Sebaran laporan terverifikasi berdasarkan kategori lokasi kejadian.</p>
                      </div>
                    </header>
                    <div className="table-wrap">
                      <table className="data table-spacious">
                        <thead>
                          <tr>
                            <th>Konteks Area</th>
                            <th className="right">Rendah</th>
                            <th className="right">Sedang</th>
                            <th className="right">Tinggi</th>
                            <th className="right">Total</th>
                            <th className="right">Porsi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.contextMatrix.map((c) => (
                            <tr key={c.context}>
                              <td>
                                <strong>{c.context}</strong>
                              </td>
                              <td className="right num">{c.low.toLocaleString("id-ID")}</td>
                              <td className="right num">{c.medium.toLocaleString("id-ID")}</td>
                              <td className="right num">{c.high.toLocaleString("id-ID")}</td>
                              <td className="right num">
                                <strong>{c.total.toLocaleString("id-ID")}</strong>
                              </td>
                              <td className="right num muted">{formatPercent(c.share)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>

                  <article className="panel-card">
                    <header className="panel-head">
                      <div>
                        <h2>
                          <IconChartBar /> Provinsi Teraktif
                        </h2>
                        <p className="hint">Peringkat volume laporan terverifikasi tertinggi secara nasional.</p>
                      </div>
                    </header>
                    <div className="body">
                      <RegionalDistributionChart
                        provinces={data.topProvinces}
                        selectedId={null}
                        onSelect={() => undefined}
                      />
                    </div>
                  </article>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}
