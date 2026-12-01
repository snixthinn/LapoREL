"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/Badges";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconFile,
  IconLock,
  IconPencil,
  IconSearch,
  IconShield,
  IconWarning,
  IconX,
} from "@/components/ui/Icons";
import { LoadingState } from "@/components/ui/States";
import { ApiError, apiFetch } from "@/lib/client-api";
import type { ReportStatus } from "@/lib/constants";
import { formatDateTime, titleCase } from "@/lib/format";

type StatusResult = {
  code: string;
  status: ReportStatus;
  provinceName: string;
  createdAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
};

export function StatusLookupClient() {
  const [code, setCode] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ code?: string; accessCode?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<StatusResult | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("code");
    if (param) {
      setCode(param.trim().toUpperCase());
    }
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanAccess = accessCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const errs: { code?: string; accessCode?: string } = {};
    if (!/^GT-\d{8}-[A-Z0-9]{6}$/.test(cleanCode)) {
      errs.code = "Format ID laporan tidak valid (contoh: GT-20261201-A3F9K2).";
    }
    if (cleanAccess.length !== 8) {
      errs.accessCode = "Kode akses pelacakan harus tepat 8 karakter (contoh: ABCD-1234 atau ABCD1234).";
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    setError(null);
    try {
      const data = await apiFetch<StatusResult>("/api/reports/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleanCode, accessCode: cleanAccess }),
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError && err.fields) {
        setFieldErrors({ code: err.fields.code, accessCode: err.fields.accessCode });
      }
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="tracking-hero">
        <div className="container container-tracking">
          <div className="tracking-hero-inner">
            <span className="tracking-hero-pill">
              <IconLock />
              Pelacakan Terproteksi Kode Akses
            </span>
            <h1>Lacak Status Laporan</h1>
            <p>
              Pantau perkembangan tinjauan laporan Anda secara privat menggunakan ID laporan dan kode akses rahasia
              yang diterbitkan saat pengiriman.
            </p>
          </div>
        </div>
      </section>

      <div className="container container-tracking tracking-overlap-wrap">
        <section className="tracking-search-card" aria-labelledby="lookup-heading">
          <form className="tracking-search-form" onSubmit={onSubmit} noValidate>
            <div className="tracking-search-head">
              <div>
                <h2 id="lookup-heading">Verifikasi Identitas Laporan</h2>
                <p className="hint">Masukkan pasangan ID laporan dan 8 karakter kode akses rahasia Anda.</p>
              </div>
              <span className="pill-badge">
                <IconShield />
                Akses Privat
              </span>
            </div>

            {error && (
              <div className="alert alert-danger tracking-error-box" role="alert">
                <div className="row" style={{ gap: "var(--s-2)", alignItems: "flex-start" }}>
                  <IconWarning className="tracking-err-icon" />
                  <div>
                    <strong>{error}</strong>
                    <p className="hint" style={{ color: "inherit", marginTop: 4 }}>
                      Periksa kembali ID berformat <code>GT-YYYYMMDD-XXXXXX</code> serta 8 karakter kode akses. Demi
                      privasi, kode akses yang hilang tidak dapat dipulihkan dan Anda perlu mengirim laporan baru.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="tracking-fields-row">
              <div className="field">
                <label htmlFor="status-code">
                  ID Laporan<span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="status-code"
                  type="text"
                  className="input mono"
                  value={code}
                  placeholder="GT-20261201-A3F9K2"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={!!fieldErrors.code}
                  aria-describedby={fieldErrors.code ? "e-status-code" : "h-status-code"}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setFieldErrors((f) => ({ ...f, code: undefined }));
                  }}
                />
                <span id="h-status-code" className="hint">
                  Format: GT-YYYYMMDD-XXXXXX
                </span>
                {fieldErrors.code && (
                  <p id="e-status-code" className="field-error" role="alert">
                    {fieldErrors.code}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="status-access">
                  Kode Akses Pelacakan<span className="req" aria-hidden="true">*</span>
                </label>
                <input
                  id="status-access"
                  type="text"
                  className="input mono"
                  value={accessCode}
                  placeholder="ABCD1234"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={!!fieldErrors.accessCode}
                  aria-describedby={fieldErrors.accessCode ? "e-status-access" : "h-status-access"}
                  onChange={(e) => {
                    setAccessCode(e.target.value.toUpperCase());
                    setFieldErrors((f) => ({ ...f, accessCode: undefined }));
                  }}
                />
                <span id="h-status-access" className="hint">
                  8 karakter (tanda hubung bersifat opsional)
                </span>
                {fieldErrors.accessCode && (
                  <p id="e-status-access" className="field-error" role="alert">
                    {fieldErrors.accessCode}
                  </p>
                )}
              </div>

              <div className="tracking-submit-col">
                <button type="submit" className="btn btn-teal tracking-submit-btn" disabled={busy}>
                  <IconSearch />
                  {busy ? "Memeriksa…" : "Periksa Status"}
                </button>
              </div>
            </div>
          </form>
        </section>

        <div className="tracking-grid">
          <div className="stack">
            {busy && (
              <div className="panel-card">
                <LoadingState label="Memverifikasi ID dan memeriksa riwayat moderasi…" />
              </div>
            )}

            {!busy && result && (
              <section
                className={`panel-card dossier-result dossier-${result.status.toLowerCase()} panel-enter`}
                aria-labelledby="result-heading"
                aria-live="polite"
              >
                <header className="dossier-head">
                  <div>
                    <h2 id="result-heading" className="mono dossier-code">
                      {result.code}
                    </h2>
                    <p className="hint">Status Resmi Pelaporan · {titleCase(result.provinceName)}</p>
                  </div>
                  <StatusBadge status={result.status} />
                </header>

                <dl className="dossier-meta-grid">
                  <div>
                    <dt>Provinsi Wilayah</dt>
                    <dd>{titleCase(result.provinceName)}</dd>
                  </div>
                  <div>
                    <dt>Tanggal Dikirim</dt>
                    <dd className="num">{formatDateTime(result.createdAt)}</dd>
                  </div>
                  <div>
                    <dt>Waktu Keputusan</dt>
                    <dd className="num">{result.reviewedAt ? formatDateTime(result.reviewedAt) : "Dalam antrean"}</dd>
                  </div>
                  <div>
                    <dt>Publikasi Statistik</dt>
                    <dd>
                      {result.status === "VERIFIED"
                        ? "Tercatat di Dashboard"
                        : result.status === "REJECTED"
                          ? "Tidak dipublikasikan"
                          : "Menunggu verifikasi"}
                    </dd>
                  </div>
                </dl>

                <div className="body stack">
                  <ol className="status-timeline" aria-label="Tahapan pemrosesan laporan">
                    <li className="timeline-step is-done">
                      <span className="timeline-marker" aria-hidden="true">
                        <IconCheck />
                      </span>
                      <div className="timeline-content">
                        <div className="timeline-row">
                          <strong>Laporan Diterima Sistem</strong>
                          <span className="mono hint">{formatDateTime(result.createdAt)}</span>
                        </div>
                        <p className="timeline-note">
                          Pengamatan tercatat secara privat dengan ID unik dan kode akses terenkripsi.
                        </p>
                      </div>
                    </li>

                    <li className={`timeline-step ${result.status === "PENDING" ? "is-current" : "is-done"}`}>
                      <span className="timeline-marker" aria-hidden="true">
                        {result.status === "PENDING" ? <IconClock /> : <IconCheck />}
                      </span>
                      <div className="timeline-content">
                        <div className="timeline-row">
                          <strong>Peninjauan Moderator</strong>
                          <span className="mono hint">
                            {result.status === "PENDING"
                              ? "Sedang berlangsung"
                              : result.reviewedAt
                                ? formatDateTime(result.reviewedAt)
                                : "Selesai"}
                          </span>
                        </div>
                        <p className="timeline-note">
                          {result.status === "PENDING"
                            ? "Laporan sedang berada di antrean moderator untuk pemeriksaan wilayah, catatan, dan bukti."
                            : "Moderator telah menyelesaikan pemeriksaan kelayakan dan privasi laporan."}
                        </p>
                      </div>
                    </li>

                    <li
                      className={`timeline-step ${
                        result.status === "VERIFIED"
                          ? "is-done"
                          : result.status === "REJECTED"
                            ? "is-rejected"
                            : "is-pending"
                      }`}
                    >
                      <span className="timeline-marker" aria-hidden="true">
                        {result.status === "VERIFIED" ? (
                          <IconCheck />
                        ) : result.status === "REJECTED" ? (
                          <IconX />
                        ) : (
                          <IconClock />
                        )}
                      </span>
                      <div className="timeline-content">
                        <div className="timeline-row">
                          <strong>
                            {result.status === "VERIFIED"
                              ? "Terverifikasi & Dipublikasikan"
                              : result.status === "REJECTED"
                                ? "Ditolak"
                                : "Keputusan Publikasi"}
                          </strong>
                        </div>
                        <p className="timeline-note">
                          {result.status === "VERIFIED"
                            ? "Laporan telah lolos verifikasi dan dihitung secara agregat pada peta serta tabel dashboard publik."
                            : result.status === "REJECTED"
                              ? "Laporan tidak lolos kriteria verifikasi dan tidak dimasukkan ke statistik publik."
                              : "Menunggu keputusan akhir moderator."}
                        </p>
                        {result.status === "REJECTED" && (
                          <div className="rejection-callout">
                            {result.rejectionReason && (
                              <p>
                                <strong>Alasan Penolakan:</strong> {result.rejectionReason}
                              </p>
                            )}
                            <Link href="/lapor" className="btn btn-secondary btn-sm" style={{ marginTop: "var(--s-2)" }}>
                              <IconPencil />
                              Kirim Laporan Perbaikan
                            </Link>
                          </div>
                        )}
                      </div>
                    </li>
                  </ol>

                  <p className="data-note" role="note">
                    Demi perlindungan privasi, halaman ini hanya menampilkan status agregat dan tidak mengekspos nama
                    pelapor, patokan lokasi detail, catatan pengamatan, maupun berkas bukti.
                  </p>
                </div>
              </section>
            )}

            {!busy && !result && (
              <section className="panel-card tracking-guide-panel" aria-labelledby="guide-states-title">
                <header className="panel-head">
                  <div>
                    <h2 id="guide-states-title">Mengenal Status Verifikasi Laporan</h2>
                    <p className="hint">Hasil pelacakan Anda akan menampilkan salah satu dari tiga status resmi berikut.</p>
                  </div>
                </header>
                <div className="body status-legend-grid">
                  <div className="status-legend-item is-pending">
                    <StatusBadge status="PENDING" />
                    <p>Laporan sudah tercatat dan menunggu pemeriksaan kelengkapan wilayah, catatan, serta bukti oleh moderator.</p>
                  </div>
                  <div className="status-legend-item is-verified">
                    <StatusBadge status="VERIFIED" />
                    <p>Laporan dinyatakan valid dan telah diagregasikan ke dalam peta sebaran serta statistik dashboard publik.</p>
                  </div>
                  <div className="status-legend-item is-rejected">
                    <StatusBadge status="REJECTED" />
                    <p>Laporan belum memenuhi standar verifikasi; alasan penolakan ditampilkan agar Anda dapat mengirim ulang.</p>
                  </div>
                </div>
              </section>
            )}
          </div>

          <aside className="stack" aria-label="Informasi proses verifikasi dan privasi">
            <section className="tracking-accent-card">
              <h2>Ingin Menyampaikan Observasi Baru?</h2>
              <p>
                Setiap laporan yang masuk membantu memetakan kondisi wilayah secara objektif tanpa mengekspos identitas
                pelapor.
              </p>
              <Link href="/lapor" className="btn tracking-accent-btn">
                <IconPencil />
                Buat Laporan Baru
                <IconArrowRight />
              </Link>
            </section>

            <section className="panel-card">
              <header className="panel-head">
                <h2>Alur Verifikasi LapoRel</h2>
              </header>
              <div className="body stack" style={{ gap: "var(--s-4)" }}>
                <div className="explainer-item">
                  <span className="explainer-icon" aria-hidden="true">
                    <IconFile />
                  </span>
                  <div>
                    <h3>Pengiriman Tercatat</h3>
                    <p className="hint">Setiap laporan mendapat ID unik dan kode akses acak yang tampil satu kali.</p>
                  </div>
                </div>
                <div className="explainer-item">
                  <span className="explainer-icon" aria-hidden="true">
                    <IconClock />
                  </span>
                  <div>
                    <h3>Tinjauan Moderator</h3>
                    <p className="hint">Petugas memeriksa kesesuaian wilayah, catatan lapangan, dan bukti pendukung.</p>
                  </div>
                </div>
                <div className="explainer-item">
                  <span className="explainer-icon" aria-hidden="true">
                    <IconShield />
                  </span>
                  <div>
                    <h3>Publikasi Agregat</h3>
                    <p className="hint">Hanya laporan Terverifikasi yang dihitung ke peta dan tabel wilayah publik.</p>
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
