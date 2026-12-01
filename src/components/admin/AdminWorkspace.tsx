"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { IntensityBadge, StatusBadge } from "@/components/ui/Badges";
import {
  IconCheck,
  IconClock,
  IconFile,
  IconPaperclip,
  IconShield,
  IconSort,
  IconSortDown,
  IconSortUp,
  IconX,
} from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/client-api";
import { type Intensity, type ReportStatus } from "@/lib/constants";
import { formatDateTime, titleCase } from "@/lib/format";
import { ReportReviewDialog } from "./ReportReviewDialog";

type Row = {
  id: string;
  code: string;
  status: ReportStatus;
  createdAt: string;
  locationDetail: string;
  intensity: Intensity;
  areaContext: string;
  reporterName: string | null;
  evidenceMime?: string | null;
  evidenceName?: string | null;
  province: { name: string };
  regency: { name: string };
  district: { name: string };
};

type Response = {
  total: number;
  page: number;
  pageSize: number;
  items: Row[];
  overview: { pending: number; today: number; verified: number; rejected?: number; total?: number };
};

const TABS: { value: "" | ReportStatus; label: string }[] = [
  { value: "PENDING", label: "Menunggu" },
  { value: "VERIFIED", label: "Terverifikasi" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "", label: "Semua" },
];

type SortCol = "createdAt" | "province" | "status";
type SortDir = "asc" | "desc";

export function AdminWorkspace({
  provinces,
  adminEmail,
}: {
  provinces: { id: string; name: string }[];
  adminEmail?: string;
}) {
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [status, setStatus] = useState<"" | ReportStatus>("PENDING");
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState<SortCol>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [data, setData] = useState<Response | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page) });
    if (q) params.set("q", q);
    if (provinceId) params.set("provinceId", provinceId);
    if (status) params.set("status", status);
    try {
      setData(await apiFetch<Response>(`/api/admin/reports?${params}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [q, provinceId, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const sortedItems = useMemo(() => {
    const rows = [...(data?.items ?? [])];
    const dir = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (sortCol === "province") return dir * a.province.name.localeCompare(b.province.name);
      if (sortCol === "status") return dir * a.status.localeCompare(b.status);
      return dir * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    });
    return rows;
  }, [data?.items, sortCol, sortDir]);

  const filtered = !!(q || provinceId);
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  function toggleSort(col: SortCol) {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir(col === "createdAt" ? "desc" : "asc");
    }
  }

  function sortIcon(col: SortCol) {
    if (sortCol !== col) return <IconSort />;
    return sortDir === "asc" ? <IconSortUp /> : <IconSortDown />;
  }

  function tabCount(value: "" | ReportStatus) {
    if (!data) return null;
    if (value === "PENDING") return data.overview.pending;
    if (value === "VERIFIED") return data.overview.verified;
    if (value === "REJECTED") return data.overview.rejected ?? null;
    return data.overview.total ?? null;
  }

  const currentReviewIndex = reviewId ? sortedItems.findIndex((r) => r.id === reviewId) : -1;
  const prevReportId = currentReviewIndex > 0 ? sortedItems[currentReviewIndex - 1]?.id : null;
  const nextReportId =
    currentReviewIndex >= 0 && currentReviewIndex < sortedItems.length - 1
      ? sortedItems[currentReviewIndex + 1]?.id
      : null;

  return (
    <>
      <section className="civic-hero civic-hero-compact admin-hero">
        <div className="container wide-admin">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Konsol Moderasi Laporan</h1>
              <p>
                Tinjau kecocokan wilayah, catatan pengamatan, dan berkas bukti sebelum laporan dipublikasikan ke
                statistik nasional.{adminEmail ? ` Sesi aktif: ${adminEmail}.` : ""}
              </p>
            </div>

            <dl className="admin-console-kpis" aria-label="Ringkasan antrean moderasi">
              <div className="console-kpi is-pending">
                <dt>
                  <IconClock />
                  Menunggu
                </dt>
                <dd className="num">{data ? data.overview.pending.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi">
                <dt>
                  <IconFile />
                  Masuk Hari Ini
                </dt>
                <dd className="num">{data ? data.overview.today.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi is-verified">
                <dt>
                  <IconCheck />
                  Terverifikasi
                </dt>
                <dd className="num">{data ? data.overview.verified.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi is-rejected">
                <dt>
                  <IconX />
                  Ditolak
                </dt>
                <dd className="num">
                  {data && typeof data.overview.rejected === "number"
                    ? data.overview.rejected.toLocaleString("id-ID")
                    : "–"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="container wide-admin dash-canvas">
        <section className="panel-card" aria-labelledby="tbl-title">
          <h2 id="tbl-title" className="sr-only">
            Daftar antrean laporan
          </h2>

          <div
            className="tabs"
            role="tablist"
            aria-label="Filter status laporan"
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const idx = TABS.findIndex((t) => t.value === status);
              const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
              setStatus(TABS[nextIdx].value);
              setPage(1);
              const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
              buttons[nextIdx]?.focus();
            }}
          >
            {TABS.map((t) => {
              const count = tabCount(t.value);
              return (
                <button
                  key={t.label}
                  type="button"
                  role="tab"
                  className="tab"
                  tabIndex={status === t.value ? 0 : -1}
                  aria-selected={status === t.value}
                  onClick={() => {
                    setStatus(t.value);
                    setPage(1);
                  }}
                >
                  {t.label}
                  {count !== null && <span className="count num">{count.toLocaleString("id-ID")}</span>}
                </button>
              );
            })}
          </div>

          <div className="toolbar" role="search">
            <div className="field">
              <label htmlFor="q">Cari ID laporan atau lokasi</label>
              <input
                id="q"
                type="search"
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="mis. GT-20261201 atau Padang"
              />
            </div>
            <div className="field">
              <label htmlFor="prov">Filter Provinsi</label>
              <select
                id="prov"
                className="select"
                value={provinceId}
                onChange={(e) => {
                  setProvinceId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua provinsi</option>
                {provinces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {titleCase(p.name)}
                  </option>
                ))}
              </select>
            </div>
            {filtered && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearch("");
                  setQ("");
                  setProvinceId("");
                  setPage(1);
                }}
              >
                Atur ulang filter
              </button>
            )}
          </div>

          {error ? (
            <ErrorState message={error} onRetry={load} />
          ) : loading || !data ? (
            <LoadingState label="Memuat daftar laporan…" />
          ) : data.items.length === 0 ? (
            <EmptyState
              title={
                filtered
                  ? "Tidak ada laporan yang cocok"
                  : status === "PENDING"
                    ? "Antrean menunggu bersih"
                    : "Tidak ada laporan pada status ini"
              }
            >
              <span>
                {filtered
                  ? "Ubah kata kunci pencarian atau pilih provinsi lain."
                  : status === "PENDING"
                    ? "Seluruh laporan masuk telah selesai ditinjau moderator."
                    : "Laporan yang sesuai akan muncul di daftar ini."}
              </span>
              {!filtered && status === "PENDING" && (
                <div className="row" style={{ marginTop: "var(--s-2)", justifyContent: "center" }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatus("VERIFIED")}>
                    Lihat Terverifikasi ({data.overview.verified.toLocaleString("id-ID")})
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatus("")}>
                    Lihat Semua Laporan
                  </button>
                </div>
              )}
            </EmptyState>
          ) : (
            <div className="table-wrap" aria-busy={loading}>
              <table className="data responsive">
                <thead>
                  <tr>
                    <th aria-sort={sortCol === "createdAt" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                      <button type="button" className="sort-btn" data-active={sortCol === "createdAt"} onClick={() => toggleSort("createdAt")}>
                        ID / Waktu {sortIcon("createdAt")}
                      </button>
                    </th>
                    <th aria-sort={sortCol === "province" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                      <button type="button" className="sort-btn" data-active={sortCol === "province"} onClick={() => toggleSort("province")}>
                        Lokasi Pengamatan {sortIcon("province")}
                      </button>
                    </th>
                    <th>Detail Temuan &amp; Bukti</th>
                    <th>Pelapor</th>
                    <th aria-sort={sortCol === "status" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}>
                      <button type="button" className="sort-btn" data-active={sortCol === "status"} onClick={() => toggleSort("status")}>
                        Status {sortIcon("status")}
                      </button>
                    </th>
                    <th className="right">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedItems.map((r) => {
                    const isPdf = r.evidenceMime === "application/pdf";
                    const hasEvidence = Boolean(r.evidenceMime);
                    return (
                      <tr
                        key={r.id}
                        className={r.status === "PENDING" ? "row-pending" : undefined}
                        style={{ cursor: "pointer" }}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("button, a")) return;
                          if (window.getSelection()?.toString()) return;
                          setReviewId(r.id);
                        }}
                      >
                        <td data-label="ID / Waktu">
                          <div className="cell-group">
                            <span className="mono">{r.code}</span>
                            <span className="cell-sub num">{formatDateTime(r.createdAt)}</span>
                          </div>
                        </td>
                        <td data-label="Lokasi">
                          <div className="cell-group">
                            <span>
                              {titleCase(r.district.name)}, {titleCase(r.regency.name)}
                            </span>
                            <span className="cell-sub">{titleCase(r.province.name)}</span>
                          </div>
                        </td>
                        <td data-label="Temuan">
                          <div className="cell-group">
                            <div className="row" style={{ gap: "var(--s-2)" }}>
                              <IntensityBadge intensity={r.intensity} />
                              <span>{r.areaContext}</span>
                              {hasEvidence && (
                                <span className="evidence-tag" title={r.evidenceName ?? "Lampiran tersedia"}>
                                  <IconPaperclip />
                                  {isPdf ? "PDF" : "Foto"}
                                </span>
                              )}
                            </div>
                            <span className="cell-snippet" title={r.locationDetail}>
                              {r.locationDetail}
                            </span>
                          </div>
                        </td>
                        <td data-label="Pelapor">{r.reporterName ?? <span className="muted">Anonim</span>}</td>
                        <td data-label="Status">
                          <StatusBadge status={r.status} />
                        </td>
                        <td data-label="Aksi" className="right">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReviewId(r.id)}>
                            {r.status === "PENDING" ? "Tinjau" : "Detail"}
                            <span className="sr-only"> laporan {r.code}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {data && data.total > 0 && (
            <div className="pagination">
              <span className="muted num">
                <IconShield /> {data.total.toLocaleString("id-ID")} laporan · halaman {page} dari {lastPage}
              </span>
              <span className="row">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= lastPage}
                  onClick={() => setPage(page + 1)}
                >
                  Berikutnya
                </button>
              </span>
            </div>
          )}
        </section>
      </div>

      <ReportReviewDialog
        reportId={reviewId}
        hasPrev={Boolean(prevReportId)}
        hasNext={Boolean(nextReportId)}
        onPrev={() => prevReportId && setReviewId(prevReportId)}
        onNext={() => nextReportId && setReviewId(nextReportId)}
        onClose={() => setReviewId(null)}
        onModerated={(m, advanceNext) => {
          setToast(m);
          void load();
          if (advanceNext && nextReportId) {
            setReviewId(nextReportId);
          } else {
            setReviewId(null);
          }
        }}
      />
      {toast && (
        <div className="alert alert-success toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
