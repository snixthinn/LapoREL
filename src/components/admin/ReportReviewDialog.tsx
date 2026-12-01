"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { IntensityBadge, StatusBadge } from "@/components/ui/Badges";
import { IconArrowLeft, IconArrowRight, IconCheck, IconShield } from "@/components/ui/Icons";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { ApiError, apiFetch } from "@/lib/client-api";
import { formatBytes, formatDateTime, titleCase } from "@/lib/format";
import type { Intensity, ReportStatus } from "@/lib/constants";

export type ReportDetail = {
  id: string;
  code: string;
  status: ReportStatus;
  createdAt: string;
  province: string;
  regency: string;
  district: string;
  locationDetail: string;
  intensity: Intensity;
  areaContext: string;
  notes: string;
  reporterName: string | null;
  evidence: { name: string; mime: string; size: number } | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
  moderatorNotes: string | null;
  history: {
    id: string;
    action: string;
    previousStatus: string;
    newStatus: string;
    reason: string | null;
    moderatorNotes: string | null;
    admin: string;
    createdAt: string;
  }[];
};

type Props = {
  reportId: string | null;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onModerated: (message: string, advanceNext?: boolean) => void;
};

export function ReportReviewDialog({
  reportId,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onModerated,
}: Props) {
  const [detail, setDetail] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"VERIFY" | "REJECT" | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [moderatorNotes, setModeratorNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const confirmPanelRef = useRef<HTMLDivElement>(null);
  const reasonInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDetail(null);
    setError(null);
    setConfirm(null);
    setReason("");
    setReasonError(null);
    setModeratorNotes("");
    setActionError(null);
    if (!reportId) return;
    let stale = false;
    apiFetch<ReportDetail>(`/api/admin/reports/${reportId}`)
      .then((d) => {
        if (stale) return;
        setDetail(d);
        setModeratorNotes(d.moderatorNotes ?? "");
      })
      .catch((e) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [reportId]);

  useEffect(() => {
    if (!confirm) return;
    requestAnimationFrame(() => {
      if (confirm === "REJECT") {
        reasonInputRef.current?.focus();
      } else {
        confirmPanelRef.current?.focus();
      }
    });
  }, [confirm]);

  function cancelConfirm() {
    setConfirm(null);
    setReasonError(null);
    setActionError(null);
  }

  async function submit(advanceNext = false) {
    if (!detail || !confirm || busy) return;
    if (confirm === "REJECT" && reason.trim().length < 5) {
      setReasonError("Alasan penolakan wajib diisi (minimal 5 karakter).");
      reasonInputRef.current?.focus();
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await apiFetch(`/api/admin/reports/${detail.id}/moderate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: confirm,
          reason: confirm === "REJECT" ? reason.trim() : undefined,
          moderatorNotes: moderatorNotes.trim() || undefined,
        }),
      });
      cancelConfirm();
      onModerated(
        `Laporan ${detail.code} ${confirm === "VERIFY" ? "diverifikasi" : "ditolak"}.`,
        advanceNext
      );
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Terjadi kesalahan.");
      if (err instanceof ApiError && err.status === 409) {
        setConfirm(null);
        apiFetch<ReportDetail>(`/api/admin/reports/${detail.id}`)
          .then((d) => {
            setDetail(d);
            setModeratorNotes(d.moderatorNotes ?? "");
          })
          .catch(() => undefined);
      }
    } finally {
      setBusy(false);
    }
  }

  const canModerate = detail?.status === "PENDING";

  return (
    <Dialog
      open={!!reportId}
      onClose={onClose}
      wide
      title={detail ? `Tinjauan Laporan · ${detail.code}` : "Detail laporan"}
      footer={
        canModerate ? (
          <div className="moderation-footer">
            {actionError && (
              <div className="alert alert-danger" role="alert">
                {actionError}
              </div>
            )}

            {confirm ? (
              <div
                ref={confirmPanelRef}
                tabIndex={-1}
                className={`confirm-panel ${confirm === "VERIFY" ? "confirm-verify" : "confirm-reject"}`}
                role="region"
                aria-labelledby="confirm-action-title"
              >
                <h3 id="confirm-action-title">
                  {confirm === "VERIFY" ? `Konfirmasi verifikasi ${detail.code}` : `Konfirmasi penolakan ${detail.code}`}
                </h3>
                <p className="hint" style={{ marginTop: 2 }}>
                  {confirm === "VERIFY"
                    ? "Laporan akan dipublikasikan ke statistik dan peta publik. Tindakan ini tidak dapat dibatalkan."
                    : "Laporan tidak akan dihitung ke statistik publik. Tindakan ini tidak dapat dibatalkan."}
                </p>

                {confirm === "REJECT" && (
                  <div className="field" style={{ marginTop: "var(--s-3)" }}>
                    <label htmlFor="reject-reason">
                      Alasan penolakan<span className="req" aria-hidden="true">*</span>
                    </label>
                    <textarea
                      ref={reasonInputRef}
                      id="reject-reason"
                      className="textarea"
                      style={{ minHeight: 84 }}
                      maxLength={500}
                      value={reason}
                      aria-invalid={!!reasonError}
                      aria-describedby={reasonError ? "e-reject-reason h-reject-reason" : "h-reject-reason"}
                      onChange={(e) => {
                        setReason(e.target.value);
                        setReasonError(null);
                      }}
                    />
                    <span id="h-reject-reason" className="hint">
                      Minimal 5 karakter · Ditampilkan kepada pelapor pada halaman cek status ({reason.trim().length}/500).
                    </span>
                    {reasonError && (
                      <p id="e-reject-reason" className="field-error" role="alert">
                        {reasonError}
                      </p>
                    )}
                  </div>
                )}

                <div className="row" style={{ justifyContent: "flex-end", marginTop: "var(--s-3)" }}>
                  <button type="button" className="btn btn-secondary" onClick={cancelConfirm} disabled={busy}>
                    Batal
                  </button>
                  {hasNext && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => submit(true)}
                      disabled={busy}
                    >
                      {confirm === "VERIFY" ? "Verifikasi & Berikutnya" : "Tolak & Berikutnya"}
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn ${confirm === "VERIFY" ? "btn-success" : "btn-danger"}`}
                    onClick={() => submit(false)}
                    disabled={busy}
                  >
                    {busy ? "Memproses…" : confirm === "VERIFY" ? "Ya, Verifikasi Laporan" : "Ya, Tolak Laporan"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="row" style={{ justifyContent: "space-between", width: "100%" }}>
                <div className="row">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={onPrev} disabled={!hasPrev}>
                    <IconArrowLeft />
                    Sebelumnya
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={onNext} disabled={!hasNext}>
                    Berikutnya
                    <IconArrowRight />
                  </button>
                </div>
                <div className="row">
                  <button type="button" className="btn btn-danger" onClick={() => setConfirm("REJECT")}>
                    Tolak
                  </button>
                  <button type="button" className="btn btn-success" onClick={() => setConfirm("VERIFY")}>
                    Verifikasi
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="row" style={{ justifyContent: "space-between", width: "100%" }}>
            <div className="row">
              <button type="button" className="btn btn-secondary btn-sm" onClick={onPrev} disabled={!hasPrev}>
                <IconArrowLeft />
                Sebelumnya
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onNext} disabled={!hasNext}>
                Berikutnya
                <IconArrowRight />
              </button>
            </div>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Tutup
            </button>
          </div>
        )
      }
    >
      {error ? (
        <ErrorState message={error} />
      ) : !detail ? (
        <LoadingState />
      ) : (
        <Detail
          d={detail}
          moderatorNotes={moderatorNotes}
          onModeratorNotesChange={setModeratorNotes}
          editableNotes={canModerate && !busy}
        />
      )}
    </Dialog>
  );
}

function Detail({
  d,
  moderatorNotes,
  onModeratorNotesChange,
  editableNotes,
}: {
  d: ReportDetail;
  moderatorNotes: string;
  onModeratorNotesChange: (v: string) => void;
  editableNotes: boolean;
}) {
  const evidenceUrl = `/api/admin/reports/${d.id}/evidence`;

  return (
    <div className="stack">
      <div className="review-meta-bar">
        <div className="row" style={{ gap: "var(--s-3)" }}>
          <span className="mono" style={{ fontWeight: 600 }}>
            {d.code}
          </span>
          <StatusBadge status={d.status} />
        </div>
        <span className="muted num" style={{ fontSize: "var(--text-sm)" }}>
          Dikirim {formatDateTime(d.createdAt)}
        </span>
      </div>

      {d.status === "PENDING" && (
        <aside className="rubric-box" aria-label="Panduan pemeriksaan moderator">
          <div className="rubric-head">
            <IconShield />
            <strong>Kriteria Pemeriksaan</strong>
          </div>
          <ul>
            <li>
              <IconCheck /> Patokan lokasi sesuai wilayah administratif &amp; bukan alamat pribadi.
            </li>
            <li>
              <IconCheck /> Catatan serta bukti tidak mengekspos wajah atau identitas individu.
            </li>
          </ul>
        </aside>
      )}

      <section aria-labelledby="rev-loc-detail">
        <h3 id="rev-loc-detail" className="section-title" style={{ marginBottom: "var(--s-2)" }}>
          Lokasi &amp; detail pengamatan
        </h3>
        <dl className="detail-grid" style={{ margin: 0 }}>
          <div>
            <dt>Provinsi</dt>
            <dd>{titleCase(d.province)}</dd>
          </div>
          <div>
            <dt>Kabupaten/Kota</dt>
            <dd>{titleCase(d.regency)}</dd>
          </div>
          <div>
            <dt>Kecamatan</dt>
            <dd>{titleCase(d.district)}</dd>
          </div>
          <div>
            <dt>Detail lokasi</dt>
            <dd>{d.locationDetail}</dd>
          </div>
          <div>
            <dt>Intensitas</dt>
            <dd>
              <IntensityBadge intensity={d.intensity} />
            </dd>
          </div>
          <div>
            <dt>Konteks area</dt>
            <dd>{d.areaContext}</dd>
          </div>
          <div>
            <dt>Pelapor</dt>
            <dd>{d.reporterName ?? <span className="muted">Anonim</span>}</dd>
          </div>
          {d.reviewedAt && (
            <div>
              <dt>Ditinjau</dt>
              <dd className="num">
                {formatDateTime(d.reviewedAt)} oleh {d.reviewedBy}
              </dd>
            </div>
          )}
        </dl>
      </section>

      <section aria-labelledby="rev-reporter-notes">
        <h3 id="rev-reporter-notes" className="section-title" style={{ marginBottom: "var(--s-2)" }}>
          Catatan pelapor
        </h3>
        <div className="review-note-box">{d.notes}</div>
      </section>

      <section aria-labelledby="rev-evidence">
        <h3 id="rev-evidence" className="section-title" style={{ marginBottom: "var(--s-2)" }}>
          Bukti pendukung
        </h3>
        {!d.evidence ? (
          <p className="muted" style={{ fontSize: "var(--text-sm)" }}>
            Tidak ada bukti dilampirkan.
          </p>
        ) : (
          <div className="stack">
            {d.evidence.mime.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="evidence-preview" src={evidenceUrl} alt={`Bukti ${d.evidence.name}`} />
            ) : d.evidence.mime === "application/pdf" ? (
              <iframe className="evidence-pdf" src={evidenceUrl} title={`Pratinjau PDF ${d.evidence.name}`} />
            ) : null}
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span style={{ fontSize: "var(--text-sm)" }}>
                {d.evidence.name} · <span className="muted num">{formatBytes(d.evidence.size)}</span>
              </span>
              <a className="btn btn-secondary btn-sm" href={evidenceUrl} target="_blank" rel="noopener noreferrer">
                Buka berkas
              </a>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="rev-mod-notes">
        <div className="field">
          <label htmlFor="moderator-notes" id="rev-mod-notes" className="section-title">
            Catatan moderator {d.status === "PENDING" ? "(internal · opsional)" : "(internal)"}
          </label>
          {d.status === "PENDING" ? (
            <>
              <textarea
                id="moderator-notes"
                className="textarea"
                style={{ minHeight: 76 }}
                maxLength={1000}
                disabled={!editableNotes}
                value={moderatorNotes}
                placeholder="Catat hasil verifikasi bukti, potensi duplikasi, atau catatan tinjauan internal…"
                onChange={(e) => onModeratorNotesChange(e.target.value)}
              />
              <span className="hint">Hanya terlihat oleh administrator di log audit, tidak ditampilkan ke publik.</span>
            </>
          ) : (
            <div className="review-note-box">
              {d.moderatorNotes || <span className="muted">Tidak ada catatan moderator.</span>}
            </div>
          )}
        </div>
      </section>

      {d.status === "REJECTED" && d.rejectionReason && (
        <section aria-labelledby="rev-reject-reason">
          <h3 id="rev-reject-reason" className="section-title" style={{ marginBottom: "var(--s-2)" }}>
            Alasan penolakan (terlihat pelapor)
          </h3>
          <div className="alert alert-danger">{d.rejectionReason}</div>
        </section>
      )}

      {d.history.length > 0 && (
        <section aria-labelledby="rev-history">
          <h3 id="rev-history" className="section-title" style={{ marginBottom: "var(--s-2)" }}>
            Riwayat moderasi
          </h3>
          <ul className="audit-list">
            {d.history.map((h) => (
              <li key={h.id}>
                <div>
                  <strong>{h.admin}</strong> · {h.previousStatus} → {h.newStatus}
                  <span className="muted num"> · {formatDateTime(h.createdAt)}</span>
                </div>
                {h.reason && <div className="hint">Alasan penolakan: {h.reason}</div>}
                {h.moderatorNotes && <div className="hint">Catatan moderator: {h.moderatorNotes}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
