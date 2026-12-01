"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { DashboardData, ProvinceDetail } from "@/components/dashboard/types";
import { IntensityBadge } from "@/components/ui/Badges";
import { IconBuildings, IconCompass, IconMap, IconPencil } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/client-api";
import { INTENSITIES, INTENSITY_LABEL, PERIODS, PERIOD_LABEL, type Intensity, type Period } from "@/lib/constants";
import { titleCase } from "@/lib/format";

type FilterMode = "all" | "active" | "empty";
type SortMode = "count" | "name" | "intensity";

const INTENSITY_ORDER: Record<Intensity, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };
const PERIOD_SHORT: Record<Period, string> = {
  "7d": "7 Hari",
  "30d": "30 Hari",
  "90d": "90 Hari",
  "365d": "1 Tahun",
  all: "Semua",
};

export function RegionsDirectoryClient() {
  const [period, setPeriod] = useState<Period>("all");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sortBy, setSortBy] = useState<SortMode>("count");
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ProvinceDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardData>(`/api/dashboard?period=${period}`);
      setData(res);
      setSelectedId((prev) => prev ?? res.provinces[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat direktori wilayah.");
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
    setDetailLoading(true);
    apiFetch<ProvinceDetail>(`/api/dashboard/provinces/${selectedId}?period=${period}`)
      .then((d) => !stale && setDetail(d))
      .catch(() => !stale && setDetail(null))
      .finally(() => !stale && setDetailLoading(false));
    return () => {
      stale = true;
    };
  }, [selectedId, period]);

  const filteredProvinces = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (data?.provinces ?? []).filter((p) => {
      if (filter === "active" && p.count === 0) return false;
      if (filter === "empty" && p.count > 0) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.id.includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "intensity") {
        const av = a.dominantIntensity ? INTENSITY_ORDER[a.dominantIntensity] : 0;
        const bv = b.dominantIntensity ? INTENSITY_ORDER[b.dominantIntensity] : 0;
        return bv - av || b.count - a.count || a.name.localeCompare(b.name);
      }
      return b.count - a.count || a.name.localeCompare(b.name);
    });
    return list;
  }, [data?.provinces, search, filter, sortBy]);

  return (
    <>
      <section className="civic-hero">
        <div className="container container-wide">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Direktori Wilayah Indonesia</h1>
              <p>
                Telusuri status pemantauan di seluruh 34 provinsi beserta rincian kabupaten/kota aktif dan kategori area
                pengamatan ({PERIOD_LABEL[period].toLowerCase()}).
              </p>
            </div>
            <div className="civic-hero-actions">
              <div className="period-pills" role="group" aria-label="Filter periode direktori">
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
                Laporkan Lokasi
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container container-wide dash-canvas">
        {loading && !data ? (
          <div className="panel-card">
            <LoadingState label="Memuat daftar 34 provinsi…" />
          </div>
        ) : error && !data ? (
          <div className="panel-card">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : data ? (
          <div className="dir-layout">
            <section className="panel-card">
              <header className="panel-head">
                <div>
                  <h2>
                    <IconCompass /> Daftar Provinsi ({filteredProvinces.length}/34)
                  </h2>
                  <p className="hint">Klik baris provinsi untuk melihat rincian kabupaten/kota di sebelah kanan.</p>
                </div>
              </header>

              <div className="dir-toolbar" role="search">
                <div className="field">
                  <label htmlFor="dir-search">Cari Provinsi</label>
                  <input
                    id="dir-search"
                    type="search"
                    className="input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nama provinsi atau kode Kemendagri…"
                  />
                </div>
                <div className="field">
                  <label htmlFor="dir-filter">Status Data</label>
                  <select
                    id="dir-filter"
                    className="select"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value as FilterMode)}
                  >
                    <option value="all">Semua Provinsi (34)</option>
                    <option value="active">Sudah Terdata (&gt; 0)</option>
                    <option value="empty">Belum Ada Laporan (0)</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="dir-sort">Urutkan</label>
                  <select
                    id="dir-sort"
                    className="select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                  >
                    <option value="count">Laporan Terbanyak</option>
                    <option value="name">Nama Provinsi (A–Z)</option>
                    <option value="intensity">Intensitas Tertinggi</option>
                  </select>
                </div>
              </div>

              {filteredProvinces.length === 0 ? (
                <EmptyState title="Provinsi tidak ditemukan">
                  <span>Tidak ada provinsi yang cocok dengan kata kunci atau filter yang dipilih.</span>
                </EmptyState>
              ) : (
                <div className="table-wrap">
                  <table className="data table-spacious dir-table">
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Provinsi</th>
                        <th className="right">Terverifikasi</th>
                        <th>Intensitas Dominan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProvinces.map((p) => (
                        <tr
                          key={p.id}
                          className={p.id === selectedId ? "is-selected" : undefined}
                          onClick={() => setSelectedId(p.id)}
                          style={{ cursor: "pointer" }}
                        >
                          <td className="mono muted">{p.id}</td>
                          <td>
                            <strong>{titleCase(p.name)}</strong>
                          </td>
                          <td className="right num">
                            <strong>{p.count.toLocaleString("id-ID")}</strong>
                          </td>
                          <td>
                            {p.dominantIntensity ? (
                              <IntensityBadge intensity={p.dominantIntensity} />
                            ) : (
                              <span className="hint">Belum ada data</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="panel-card dir-detail-panel" aria-label="Detail provinsi terpilih">
              <header className="panel-head">
                <div>
                  <h2>
                    <IconMap /> Rincian Provinsi
                  </h2>
                  <p className="hint">{PERIOD_LABEL[period]}</p>
                </div>
              </header>

              <div className="body">
                {detailLoading ? (
                  <LoadingState label="Memuat rincian wilayah…" />
                ) : detail ? (
                  <div className="dir-detail-body">
                    <div className="dir-detail-banner">
                      <span className="overline">Kode Wilayah {detail.province.id}</span>
                      <h3>{titleCase(detail.province.name)}</h3>
                      <div className="dir-detail-stat num">
                        <strong>{detail.total.toLocaleString("id-ID")}</strong>
                        <span>laporan terverifikasi</span>
                      </div>
                    </div>

                    <div className="dir-mini-grid">
                      {INTENSITIES.map((k) => (
                        <div key={k} className="dir-mini-card">
                          <span>{INTENSITY_LABEL[k]}</span>
                          <strong className="num">{detail.intensity[k].toLocaleString("id-ID")}</strong>
                        </div>
                      ))}
                    </div>

                    <div className="dir-section">
                      <h4 className="dir-subhead">
                        <IconBuildings /> Kabupaten / Kota Aktif
                      </h4>
                      {detail.regencies.length === 0 ? (
                        <p className="hint">Belum ada laporan terverifikasi di provinsi ini pada periode terpilih.</p>
                      ) : (
                        <ul className="dir-list">
                          {detail.regencies.map((r) => (
                            <li key={r.id}>
                              <span>{titleCase(r.name)}</span>
                              <span className="row" style={{ gap: "var(--s-2)" }}>
                                {r.dominantIntensity && <IntensityBadge intensity={r.dominantIntensity} />}
                                <strong className="num">{r.count}</strong>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {detail.contexts.length > 0 && (
                      <div className="dir-section">
                        <h4 className="dir-subhead">Konteks Area</h4>
                        <ul className="dir-list">
                          {detail.contexts.map((c) => (
                            <li key={c.context}>
                              <span>{c.context}</span>
                              <strong className="num">{c.count}</strong>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <EmptyState title="Pilih Provinsi">
                    <span>Klik salah satu provinsi di daftar untuk melihat rincian kabupaten/kota.</span>
                  </EmptyState>
                )}
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </>
  );
}
