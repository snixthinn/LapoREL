"use client";

import { useCallback, useEffect, useState } from "react";
import { IntensityBadge, StatusBadge } from "@/components/ui/Badges";
import { IconAudit, IconCheck, IconClock, IconX } from "@/components/ui/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/client-api";
import type { Intensity } from "@/lib/constants";
import { formatDateTime, titleCase } from "@/lib/format";

type AuditItem = {
  id: string;
  action: "VERIFY" | "REJECT";
  previousStatus: string;
  newStatus: "PENDING" | "VERIFIED" | "REJECTED";
  reason: string | null;
  moderatorNotes: string | null;
  createdAt: string;
  admin: { email: string };
  report: {
    id: string;
    code: string;
    intensity: Intensity;
    areaContext: string;
    province: { name: string };
    regency: { name: string };
  };
};

type AuditResponse = {
  total: number;
  page: number;
  pageSize: number;
  summary: { total: number; verified: number; rejected: number; today: number };
  items: AuditItem[];
};

const ACTION_TABS: { value: "" | "VERIFY" | "REJECT"; label: string }[] = [
  { value: "", label: "Semua Aksi" },
  { value: "VERIFY", label: "Verifikasi" },
  { value: "REJECT", label: "Penolakan" },
];

export function AdminAuditClient({ adminEmail }: { adminEmail: string }) {
  const [action, setAction] = useState<"" | "VERIFY" | "REJECT">("");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    if (action) params.set("action", action);
    if (q) params.set("q", q);
    try {
      setData(await apiFetch<AuditResponse>(`/api/admin/audit?${params}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat log audit.");
    } finally {
      setLoading(false);
    }
  }, [action, q, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  function tabCount(value: "" | "VERIFY" | "REJECT") {
    if (!data) return null;
    if (value === "VERIFY") return data.summary.verified;
    if (value === "REJECT") return data.summary.rejected;
    return data.summary.total;
  }

  return (
    <>
      <section className="civic-hero civic-hero-compact admin-hero">
        <div className="container wide-admin">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Log Audit Moderasi</h1>
              <p>
                Jejak audit permanen atas setiap keputusan verifikasi dan penolakan laporan oleh administrator. Sesi
                aktif: {adminEmail}.
              </p>
            </div>

            <dl className="admin-console-kpis" aria-label="Ringkasan aktivitas audit">
              <div className="console-kpi">
                <dt>
                  <IconAudit />
                  Total Log
                </dt>
                <dd className="num">{data ? data.summary.total.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi">
                <dt>
                  <IconClock />
                  Hari Ini
                </dt>
                <dd className="num">{data ? data.summary.today.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi is-verified">
                <dt>
                  <IconCheck />
                  Verifikasi
                </dt>
                <dd className="num">{data ? data.summary.verified.toLocaleString("id-ID") : "–"}</dd>
              </div>
              <div className="console-kpi is-rejected">
                <dt>
                  <IconX />
                  Penolakan
                </dt>
                <dd className="num">{data ? data.summary.rejected.toLocaleString("id-ID") : "–"}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="container wide-admin dash-canvas">
        <section className="panel-card" aria-labelledby="audit-title">
          <h2 id="audit-title" className="sr-only">
            Daftar log audit moderasi
          </h2>

          <div className="tabs" role="tablist" aria-label="Filter tipe aksi moderasi">
            {ACTION_TABS.map((t) => {
              const count = tabCount(t.value);
              return (
                <button
                  key={t.label}
                  type="button"
                  role="tab"
                  aria-selected={action === t.value}
                  className="tab"
                  onClick={() => {
                    setAction(t.value);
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
              <label htmlFor="audit-q">Cari log audit</label>
              <input
                id="audit-q"
                type="search"
                className="input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ID laporan, provinsi, email moderator, atau alasan…"
              />
            </div>
            <div className="field">
              <label htmlFor="audit-action-select">Keputusan</label>
              <select
                id="audit-action-select"
                className="select"
                value={action}
                onChange={(e) => {
                  setAction(e.target.value as "" | "VERIFY" | "REJECT");
                  setPage(1);
                }}
              >
                <option value="">Semua keputusan</option>
                <option value="VERIFY">Verifikasi</option>
                <option value="REJECT">Penolakan</option>
              </select>
            </div>
            {(action || q) && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setAction("");
                  setSearch("");
                  setQ("");
                  setPage(1);
                }}
              >
                Atur ulang filter
              </button>
            )}
          </div>

          {loading ? (
            <LoadingState label="Memuat histori moderasi…" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState title="Belum ada catatan audit">
              <span>
                {action || q
                  ? "Tidak ada log moderasi yang cocok dengan filter pencarian."
                  : "Riwayat audit akan terisi otomatis setiap kali laporan diverifikasi atau ditolak."}
              </span>
            </EmptyState>
          ) : (
            <>
              <div className="table-wrap">
                <table className="data table-spacious">
                  <thead>
                    <tr>
                      <th>ID / Waktu</th>
                      <th>Wilayah &amp; Konteks</th>
                      <th>Keputusan</th>
                      <th>Moderator</th>
                      <th>Catatan / Alasan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="cell-group">
                            <span className="mono">{item.report.code}</span>
                            <span className="cell-sub num">{formatDateTime(item.createdAt)}</span>
                          </div>
                        </td>
                        <td>
                          <div className="cell-group">
                            <strong>{titleCase(item.report.province.name)}</strong>
                            <span className="cell-sub">
                              {titleCase(item.report.regency.name)} · {item.report.areaContext}
                            </span>
                          </div>
                          <div style={{ marginTop: 6 }}>
                            <IntensityBadge intensity={item.report.intensity} />
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={item.newStatus} />
                        </td>
                        <td className="mono">{item.admin.email}</td>
                        <td>
                          {item.reason && (
                            <div style={{ fontSize: "var(--text-sm)" }}>
                              <strong>Alasan:</strong> {item.reason}
                            </div>
                          )}
                          {item.moderatorNotes && <div className="hint">Catatan: {item.moderatorNotes}</div>}
                          {!item.reason && !item.moderatorNotes && <span className="hint">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {lastPage > 1 && (
                <div className="pagination">
                  <span className="hint num">
                    Halaman {data.page} dari {lastPage} ({data.total} entri)
                  </span>
                  <div className="row" style={{ gap: "var(--s-2)" }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={page >= lastPage}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}
