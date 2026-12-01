"use client";

import { useCallback, useEffect, useState } from "react";
import { IntensityBadge, StatusBadge } from "@/components/ui/Badges";
import { IconCheck, IconClock, IconDownload, IconExport, IconFile, IconX } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/client-api";
import { PERIODS, PERIOD_LABEL, STATUSES, STATUS_LABEL, type Intensity, type Period, type ReportStatus } from "@/lib/constants";
import { formatDateTime, titleCase } from "@/lib/format";

type ExportSummary = {
  matchingCount: number;
  byStatus: Record<ReportStatus, number>;
  avgReviewHours: number | null;
  topContexts: { context: string; count: number }[];
  preview: {
    code: string;
    status: ReportStatus;
    intensity: Intensity;
    areaContext: string;
    createdAt: string;
    reviewedAt: string | null;
    province: { name: string };
    regency: { name: string };
    reviewedBy: { email: string } | null;
  }[];
};

export function AdminExportClient({
  provinces,
  adminEmail,
}: {
  provinces: { id: string; name: string }[];
  adminEmail: string;
}) {
  const [status, setStatus] = useState<"" | ReportStatus>("");
  const [provinceId, setProvinceId] = useState("");
  const [period, setPeriod] = useState<Period>("all");
  const [data, setData] = useState<ExportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const buildQuery = useCallback(
    (extra?: { format?: "xlsx" | "pdf"; download?: "1" }) => {
      const params = new URLSearchParams({ period });
      if (status) params.set("status", status);
      if (provinceId) params.set("provinceId", provinceId);
      if (extra?.format) params.set("format", extra.format);
      if (extra?.download) params.set("download", extra.download);
      return params.toString();
    },
    [status, provinceId, period],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<ExportSummary>(`/api/admin/export?${buildQuery()}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat ringkasan ekspor.");
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    void load();
  }, [load]);

  const avgLabel =
    data?.avgReviewHours == null
      ? "–"
      : data.avgReviewHours < 1
        ? `${Math.max(1, Math.round(data.avgReviewHours * 60))} mnt`
        : `${data.avgReviewHours.toFixed(1)} jam`;

  const hasFilters = Boolean(status || provinceId || period !== "all");

  return (
    <>
      <section className="civic-hero civic-hero-compact admin-hero">
        <div className="container wide-admin">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Laporan &amp; Ekspor Data</h1>
              <p>
                Evaluasi metrik respons moderasi dan unduh rekapitulasi laporan terfilter (PDF / Excel) untuk kebutuhan
                pelaporan resmi. Sesi aktif: {adminEmail}.
              </p>
            </div>

            <dl className="admin-console-kpis" aria-label="Ringkasan data sesuai filter">
              <div className="console-kpi">
                <dt>
                  <IconFile />
                  Sesuai Filter
                </dt>
                <dd className="num">{data ? data.matchingCount.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi is-verified">
                <dt>
                  <IconCheck />
                  Terverifikasi
                </dt>
                <dd className="num">{data ? data.byStatus.VERIFIED.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi is-rejected">
                <dt>
                  <IconX />
                  Ditolak
                </dt>
                <dd className="num">{data ? data.byStatus.REJECTED.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi">
                <dt>
                  <IconClock />
                  Rata-rata Tinjau
                </dt>
                <dd className="num">{avgLabel}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="container wide-admin dash-canvas stack">
        <section className="panel-card">
          <header className="panel-head">
            <div>
              <h2>
                <IconExport /> Konfigurasi Filter &amp; Unduh Rekap
              </h2>
              <p className="hint">
                File ekspor menyertakan data laporan dan catatan moderasi tanpa menyertakan lampiran biner bukti atau
                token pelacakan warga.
              </p>
            </div>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setPeriod("all");
                  setStatus("");
                  setProvinceId("");
                }}
              >
                Reset Filter
              </button>
            )}
          </header>

          <div className="body export-controls">
            <div className="export-fields">
              <div className="field">
                <label htmlFor="exp-period">Periode Waktu</label>
                <select
                  id="exp-period"
                  className="select"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as Period)}
                >
                  {PERIODS.map((p) => (
                    <option key={p} value={p}>
                      {PERIOD_LABEL[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="exp-status">Status Moderasi</label>
                <select
                  id="exp-status"
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "" | ReportStatus)}
                >
                  <option value="">Semua Status</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="exp-prov">Provinsi</label>
                <select
                  id="exp-prov"
                  className="select"
                  value={provinceId}
                  onChange={(e) => setProvinceId(e.target.value)}
                >
                  <option value="">Semua Provinsi (34)</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.id}>
                      {titleCase(p.name)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="export-format-grid">
              <div className="export-format-card">
                <div className="export-format-copy">
                  <strong>Format Dokumen (PDF)</strong>
                  <span>Laporan siap cetak berformat A4 landscape dengan kop LapoRel dan tabel terstruktur.</span>
                </div>
                <a
                  href={`/api/admin/export?${buildQuery({ format: "pdf", download: "1" })}`}
                  className="btn btn-primary"
                  download
                >
                  <IconDownload />
                  Unduh PDF ({data?.matchingCount ?? 0})
                </a>
              </div>

              <div className="export-format-card">
                <div className="export-format-copy">
                  <strong>Format Excel (XLSX)</strong>
                  <span>Workbook Microsoft Excel dengan sheet Laporan &amp; Ringkasan siap olah.</span>
                </div>
                <a
                  href={`/api/admin/export?${buildQuery({ format: "xlsx", download: "1" })}`}
                  className="btn btn-secondary"
                  download
                >
                  <IconDownload />
                  Unduh Excel ({data?.matchingCount ?? 0})
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="panel-card">
          <header className="panel-head">
            <div>
              <h2>Pratinjau Data Terbaru</h2>
              <p className="hint">Menampilkan maksimal 8 baris terbaru sesuai kombinasi filter di atas.</p>
            </div>
            {data && data.topContexts.length > 0 && (
              <span className="pill-badge num">
                Konteks terbanyak: {data.topContexts[0].context} ({data.topContexts[0].count})
              </span>
            )}
          </header>

          {loading ? (
            <LoadingState label="Menghitung pratinjau ekspor…" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : !data || data.preview.length === 0 ? (
            <EmptyState title="Tidak ada data untuk diekspor">
              <span>Ubah filter periode, status, atau provinsi untuk melihat data laporan.</span>
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="data table-spacious">
                <thead>
                  <tr>
                    <th>ID / Waktu</th>
                    <th>Wilayah</th>
                    <th>Konteks</th>
                    <th>Intensitas</th>
                    <th>Status</th>
                    <th>Moderator</th>
                  </tr>
                </thead>
                <tbody>
                  {data.preview.map((row) => (
                    <tr key={row.code}>
                      <td>
                        <div className="cell-group">
                          <span className="mono">{row.code}</span>
                          <span className="cell-sub num">{formatDateTime(row.createdAt)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="cell-group">
                          <strong>{titleCase(row.province.name)}</strong>
                          <span className="cell-sub">{titleCase(row.regency.name)}</span>
                        </div>
                      </td>
                      <td>{row.areaContext}</td>
                      <td>
                        <IntensityBadge intensity={row.intensity} />
                      </td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="mono">{row.reviewedBy?.email ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
