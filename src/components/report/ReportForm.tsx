"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  IconArrowRight,
  IconCheck,
  IconCopied,
  IconCopy,
  IconDownload,
  IconEyeSlash,
  IconFile,
  IconLock,
  IconSearch,
  IconShield,
  IconUpload,
} from "@/components/ui/Icons";
import { ApiError, apiFetch } from "@/lib/client-api";
import {
  AREA_CONTEXTS,
  EVIDENCE_MAX_BYTES,
  EVIDENCE_TYPES,
  INTENSITIES,
  INTENSITY_HINT,
  INTENSITY_LABEL,
} from "@/lib/constants";
import { formatBytes, titleCase } from "@/lib/format";

type Option = { id: string; name: string };
type Errors = Record<string, string>;
type SubmittedReceipt = { code: string; trackingToken: string | null };

const DRAFT_KEY = "govtaluak:lapor-draft:v1";

const EMPTY = {
  provinceId: "",
  regencyId: "",
  districtId: "",
  locationDetail: "",
  intensity: "",
  areaContext: "",
  notes: "",
  reporterName: "",
  accuracyDeclared: false,
};

const FIELD_LABELS: Record<string, string> = {
  provinceId: "Provinsi",
  regencyId: "Kabupaten/Kota",
  districtId: "Kecamatan",
  locationDetail: "Detail lokasi",
  intensity: "Intensitas pengamatan",
  areaContext: "Konteks area",
  notes: "Catatan pengamatan",
  evidence: "Bukti pendukung",
  reporterName: "Nama pelapor",
  accuracyDeclared: "Pernyataan kebenaran",
};

const LEVELS = { LOW: 1, MEDIUM: 2, HIGH: 3 } as const;

function useOptions(url: string | null) {
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setOptions([]);
    setError(null);
    if (!url) return;
    let stale = false;
    setLoading(true);
    apiFetch<Option[]>(url)
      .then((o) => !stale && setOptions(o))
      .catch((e) => !stale && setError(e.message))
      .finally(() => !stale && setLoading(false));
    return () => {
      stale = true;
    };
  }, [url]);
  return { options, loading, error };
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="field-error" role="alert">
      {message}
    </p>
  ) : null;
}

export function ReportForm() {
  const [values, setValues] = useState(EMPTY);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [submissionKey, setSubmissionKey] = useState(() => crypto.randomUUID());
  const fileInput = useRef<HTMLInputElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<typeof EMPTY>;
        setValues((prev) => ({ ...prev, ...parsed, accuracyDeclared: false }));
      }
    } catch {
      // Ignore storage errors
    } finally {
      setDraftLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded || receipt) return;
    try {
      const { accuracyDeclared: _, ...rest } = values;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(rest));
    } catch {
      // Ignore storage errors
    }
  }, [values, draftLoaded, receipt]);

  const provinces = useOptions("/api/regions/provinces");
  const regencies = useOptions(values.provinceId ? `/api/regions/regencies?provinceId=${values.provinceId}` : null);
  const districts = useOptions(values.regencyId ? `/api/regions/districts?regencyId=${values.regencyId}` : null);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  function chooseFile(f: File | undefined) {
    if (!f) return;
    let message = "";
    if (!(EVIDENCE_TYPES as readonly string[]).includes(f.type)) {
      message = "Format tidak didukung. Gunakan JPG, PNG, atau PDF.";
    } else if (f.size > EVIDENCE_MAX_BYTES) {
      message = `Ukuran ${formatBytes(f.size)} melebihi batas 5 MB.`;
    } else if (f.size === 0) {
      message = "Berkas kosong.";
    }
    setErrors((e) => ({ ...e, evidence: message }));
    if (message) return removeFile(false);
    setFile(f);
  }

  function removeFile(clearError = true) {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
    if (clearError) setErrors((e) => ({ ...e, evidence: "" }));
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!values.provinceId) e.provinceId = "Provinsi wajib dipilih.";
    if (!values.regencyId) e.regencyId = "Kabupaten/Kota wajib dipilih.";
    if (!values.districtId) e.districtId = "Kecamatan wajib dipilih.";
    if (values.locationDetail.trim().length < 5) e.locationDetail = "Detail lokasi minimal 5 karakter.";
    if (!values.intensity) e.intensity = "Pilih intensitas pengamatan.";
    if (!values.areaContext) e.areaContext = "Pilih konteks area.";
    if (!values.notes || values.notes.trim().length < 10) e.notes = "Catatan pengamatan minimal 10 karakter.";
    if (!file && !errors.evidence) {
      e.evidence = "Foto atau berkas bukti laporan wajib diunggah.";
    } else if (errors.evidence) {
      e.evidence = errors.evidence;
    }
    if (!values.accuracyDeclared) e.accuracyDeclared = "Pernyataan kebenaran wajib disetujui.";
    return e;
  }

  function focusErrorSummary() {
    requestAnimationFrame(() => errorSummaryRef.current?.focus());
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (submitting) return;
    setFormError(null);
    const found = validate();
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      focusErrorSummary();
      return;
    }

    const body = new FormData();
    for (const [k, v] of Object.entries(values)) body.append(k, String(v));
    body.append("submissionKey", submissionKey);
    if (file) body.append("evidence", file);

    setSubmitting(true);
    try {
      const res = await apiFetch<{ code: string; trackingToken: string | null }>("/api/reports", {
        method: "POST",
        body,
      });
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
      setReceipt({ code: res.code, trackingToken: res.trackingToken });
      setCopied(false);
      setCopyError(null);
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        setErrors(err.fields);
        focusErrorSummary();
      }
      setFormError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setValues(EMPTY);
    setErrors({});
    removeFile();
    setReceipt(null);
    setCopied(false);
    setCopyError(null);
    setSubmissionKey(crypto.randomUUID());
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  async function copyReceipt() {
    if (!receipt) return;
    const text = receipt.trackingToken
      ? `ID Laporan: ${receipt.code}\nKode Akses: ${receipt.trackingToken}`
      : receipt.code;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setCopyError(null);
    } catch {
      setCopyError("Gagal menyalin otomatis. Catat atau unduh bukti penerimaan.");
    }
  }

  function downloadReceipt() {
    if (!receipt) return;
    const lines = [
      "BUKTI PENERIMAAN LAPORAN · LAPOREL",
      "=====================================",
      `ID Laporan   : ${receipt.code}`,
      ...(receipt.trackingToken ? [`Kode Akses   : ${receipt.trackingToken}`] : []),
      `Status Awal  : Menunggu Peninjauan Administrator`,
      `Waktu Catat  : ${new Date().toLocaleString("id-ID")}`,
      "",
      "Simpan kode akses ini secara pribadi. Kode akses hanya ditampilkan",
      "satu kali dan diperlukan untuk memeriksa progres pada halaman Cek Status.",
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.code}-tanda-terima.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (receipt) {
    return (
      <>
        <section className="civic-hero civic-hero-compact">
          <div className="container container-report">
            <div className="civic-hero-copy">
              <h1>Laporan Berhasil Tercatat</h1>
              <p>Observasi Anda telah masuk ke antrean tinjauan moderator dan belum dipublikasikan ke dashboard.</p>
            </div>
          </div>
        </section>

        <div className="container container-narrow dash-canvas">
          <div className="panel-card receipt-dossier" role="status">
            <header className="receipt-head">
              <div>
                <h2>Tanda Terima Pelaporan</h2>
                <p className="hint">Simpan kode akses berikut sebelum meninggalkan halaman ini.</p>
              </div>
              <span className="badge badge-PENDING">Menunggu Tinjauan</span>
            </header>
            <div className="body stack">
              <div className="token-box">
                <div className="token-grid">
                  <div>
                    <span className="token-label">ID Laporan</span>
                    <p className="mono token-value">{receipt.code}</p>
                  </div>
                  {receipt.trackingToken && (
                    <div>
                      <span className="token-label">Kode Akses Pelacakan (Tampil Sekali)</span>
                      <p className="mono token-value">{receipt.trackingToken}</p>
                    </div>
                  )}
                </div>
                <div className="row" style={{ alignItems: "center" }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={copyReceipt}>
                    {copied ? <IconCopied /> : <IconCopy />}
                    {copied ? "Tersalin" : receipt.trackingToken ? "Salin ID & Kode Akses" : "Salin ID"}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={downloadReceipt}>
                    <IconDownload />
                    Unduh Tanda Terima (.txt)
                  </button>
                  <span className="sr-only" aria-live="polite">
                    {copied ? "ID laporan dan kode akses disalin ke papan klip." : ""}
                  </span>
                </div>
                {copyError && (
                  <p className="field-error" role="alert">
                    {copyError}
                  </p>
                )}
              </div>

              <div className="alert alert-info">
                Kode akses hanya ditampilkan satu kali demi menjaga kerahasiaan laporan. Gunakan pasangan ID dan kode
                akses tersebut pada halaman <strong>Cek Status</strong>.
              </div>

              <div className="row">
                <Link className="btn btn-teal" href={`/cek-status?code=${encodeURIComponent(receipt.code)}`}>
                  <IconSearch />
                  Cek Status Laporan Ini
                </Link>
                <button type="button" className="btn btn-secondary" onClick={reset}>
                  Kirim Laporan Lain
                </button>
                <Link className="btn btn-ghost" href="/">
                  Ke Dashboard Publik
                </Link>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const err = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `e-${k}` } : {});
  const errorEntries = Object.entries(errors).filter(([, msg]) => Boolean(msg));

  const step1Done = Boolean(
    values.provinceId && values.regencyId && values.districtId && values.locationDetail.trim().length >= 5
  );
  const step2Done = Boolean(values.intensity && values.areaContext && values.notes.trim().length >= 10);
  const step3Done = Boolean(file);
  const step4Done = Boolean(values.accuracyDeclared);
  const requiredDone = [step1Done, step2Done, step3Done, step4Done].filter(Boolean).length;
  const progressPct = Math.round((requiredDone / 4) * 100);
  const activeStep = !step1Done ? 1 : !step2Done ? 2 : !step3Done ? 3 : 4;

  const hasAnyInput = Boolean(
    values.provinceId ||
      values.locationDetail ||
      values.intensity ||
      values.areaContext ||
      values.notes ||
      values.reporterName ||
      file
  );

  const stepsMeta = [
    {
      num: 1,
      id: "sec-1",
      title: "Lokasi Pengamatan",
      status: step1Done ? "Lengkap" : "Wajib diisi",
      done: step1Done,
    },
    {
      num: 2,
      id: "sec-2",
      title: "Detail Pengamatan",
      status: step2Done ? "Lengkap" : "Wajib diisi",
      done: step2Done,
    },
    {
      num: 3,
      id: "sec-3",
      title: "Bukti Pendukung",
      status: file ? file.name : "Wajib diunggah",
      done: step3Done,
    },
    {
      num: 4,
      id: "sec-4",
      title: "Konfirmasi & Kirim",
      status: step4Done ? "Siap dikirim" : "Wajib disetujui",
      done: step4Done,
    },
  ];

  return (
    <>
      <section className="civic-hero civic-hero-compact">
        <div className="container container-report">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Laporkan Observasi Wilayah</h1>
              <p>
                Sampaikan pengamatan lapangan secara terstruktur. Laporan Anda ditinjau administrator terlebih dahulu
                sebelum dihitung ke peta dan statistik publik.
              </p>
            </div>
            <div className="hero-step-summary">
              <span className="hero-step-count num">{requiredDone}/3 Wajib</span>
              <span className="hero-step-sub">Tersimpan otomatis di sesi ini</span>
            </div>
          </div>

          <div className="privacy-pillars" aria-label="Jaminan privasi pelaporan">
            <div className="privacy-pillar">
              <IconEyeSlash />
              <div>
                <strong>Anonim Secara Bawaan</strong>
                <span>Nama opsional &amp; tidak pernah tampil di portal publik.</span>
              </div>
            </div>
            <div className="privacy-pillar">
              <IconLock />
              <div>
                <strong>Tanpa Data Pribadi</strong>
                <span>Jangan cantumkan nama orang, wajah, atau nomor kontak.</span>
              </div>
            </div>
            <div className="privacy-pillar">
              <IconShield />
              <div>
                <strong>Berkas Bukti Terisolasi</strong>
                <span>Lampiran hanya dapat diakses administrator terautentikasi.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container container-report dash-canvas">
        <div className="mobile-progress-bar" aria-label="Ringkasan progres pengisian">
          <div className="row" style={{ justifyContent: "space-between", width: "100%" }}>
            <strong>Progres bagian wajib</strong>
            <span className="mono">{requiredDone}/3 selesai</span>
          </div>
          <div className="progress-track" aria-hidden="true">
            <span style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <div className="wizard-layout">
          <aside className="wizard-rail" aria-label="Navigasi tahapan laporan">
            <div className="rail-card">
              <div className="rail-head">
                <h2>Tahapan Laporan</h2>
                <span className="mono rail-pct">{progressPct}%</span>
              </div>
              <div className="progress-track" aria-hidden="true">
                <span style={{ width: `${progressPct}%` }} />
              </div>

              <ol className="stepper-rail">
                {stepsMeta.map((s) => {
                  const isCurrent = !s.done && activeStep === s.num;
                  return (
                    <li
                      key={s.num}
                      className={`stepper-item${s.done ? " is-done" : ""}${isCurrent ? " is-current" : ""}`}
                    >
                      <a href={`#${s.id}`} className="stepper-link">
                        <span className="stepper-node" aria-hidden="true">
                          {s.done ? <IconCheck /> : s.num}
                        </span>
                        <span className="stepper-text">
                          <strong>{s.title}</strong>
                          <span>{s.status}</span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="rail-visibility-card">
              <h3>Batas Publikasi Data</h3>
              <dl className="vis-split">
                <div>
                  <dt>Masuk Statistik Publik</dt>
                  <dd>Provinsi, kab/kota, intensitas, dan konteks area (agregat).</dd>
                </div>
                <div>
                  <dt>Hanya untuk Moderator</dt>
                  <dd>Detail lokasi, catatan lapangan, berkas bukti, &amp; nama pelapor.</dd>
                </div>
              </dl>
            </div>
          </aside>

          <form onSubmit={onSubmit} noValidate className="wizard-form stack">
            {formError && (
              <div className="alert alert-danger" role="alert">
                {formError}
              </div>
            )}

            {errorEntries.length > 0 && (
              <div
                ref={errorSummaryRef}
                tabIndex={-1}
                className="error-summary"
                role="alert"
                aria-labelledby="error-summary-title"
              >
                <h2 id="error-summary-title">Periksa kembali isian berikut ({errorEntries.length})</h2>
                <ul>
                  {errorEntries.map(([key, msg]) => (
                    <li key={key}>
                      <a
                        href={`#f-${key}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(`f-${key}`)?.focus();
                        }}
                      >
                        {FIELD_LABELS[key] ?? key}: {msg}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <section id="sec-1" className={`form-section${step1Done ? " is-complete" : ""}`} aria-labelledby="s1">
              <header>
                <span className={`step-badge${step1Done ? " is-done" : ""}`} aria-hidden="true">
                  {step1Done ? <IconCheck /> : "1"}
                </span>
                <div>
                  <h2 id="s1">Lokasi Pengamatan</h2>
                  <p className="hint">Tentukan wilayah administratif Kemendagri dan patokan lokasi umum.</p>
                </div>
              </header>
              <div className="body stack">
                <div className="inset-group">
                  <div className="form-grid three-cols">
                    <div className="field">
                      <label htmlFor="f-provinceId">
                        Provinsi<span className="req" aria-hidden="true">*</span>
                      </label>
                      <select
                        id="f-provinceId"
                        className="select"
                        value={values.provinceId}
                        {...err("provinceId")}
                        onChange={(e) => {
                          setValues((v) => ({ ...v, provinceId: e.target.value, regencyId: "", districtId: "" }));
                          setErrors((er) => ({ ...er, provinceId: "", regencyId: "", districtId: "" }));
                        }}
                      >
                        <option value="">{provinces.loading ? "Memuat…" : "Pilih provinsi"}</option>
                        {provinces.options.map((o) => (
                          <option key={o.id} value={o.id}>
                            {titleCase(o.name)}
                          </option>
                        ))}
                      </select>
                      <FieldError id="e-provinceId" message={errors.provinceId || provinces.error || undefined} />
                    </div>

                    <div className="field">
                      <label htmlFor="f-regencyId">
                        Kabupaten/Kota<span className="req" aria-hidden="true">*</span>
                      </label>
                      <select
                        id="f-regencyId"
                        className="select"
                        value={values.regencyId}
                        disabled={!values.provinceId}
                        {...err("regencyId")}
                        onChange={(e) => {
                          setValues((v) => ({ ...v, regencyId: e.target.value, districtId: "" }));
                          setErrors((er) => ({ ...er, regencyId: "", districtId: "" }));
                        }}
                      >
                        <option value="">
                          {!values.provinceId
                            ? "Pilih provinsi dahulu"
                            : regencies.loading
                              ? "Memuat…"
                              : "Pilih kabupaten/kota"}
                        </option>
                        {regencies.options.map((o) => (
                          <option key={o.id} value={o.id}>
                            {titleCase(o.name)}
                          </option>
                        ))}
                      </select>
                      <FieldError id="e-regencyId" message={errors.regencyId || regencies.error || undefined} />
                    </div>

                    <div className="field">
                      <label htmlFor="f-districtId">
                        Kecamatan<span className="req" aria-hidden="true">*</span>
                      </label>
                      <select
                        id="f-districtId"
                        className="select"
                        value={values.districtId}
                        disabled={!values.regencyId}
                        {...err("districtId")}
                        onChange={(e) => set("districtId", e.target.value)}
                      >
                        <option value="">
                          {!values.regencyId
                            ? "Pilih kab/kota dahulu"
                            : districts.loading
                              ? "Memuat…"
                              : "Pilih kecamatan"}
                        </option>
                        {districts.options.map((o) => (
                          <option key={o.id} value={o.id}>
                            {titleCase(o.name)}
                          </option>
                        ))}
                      </select>
                      <FieldError id="e-districtId" message={errors.districtId || districts.error || undefined} />
                    </div>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="f-locationDetail">
                    Patokan Lokasi Umum<span className="req" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="f-locationDetail"
                    className="input"
                    maxLength={200}
                    value={values.locationDetail}
                    {...err("locationDetail")}
                    onChange={(e) => set("locationDetail", e.target.value)}
                    autoComplete="off"
                    placeholder="mis. Area halte depan gerbang taman kota"
                  />
                  <span className="hint">Minimal 5 karakter · Gunakan patokan ruang publik tanpa alamat rumah pribadi.</span>
                  <FieldError id="e-locationDetail" message={errors.locationDetail} />
                </div>
              </div>
            </section>

            <section id="sec-2" className={`form-section${step2Done ? " is-complete" : ""}`} aria-labelledby="s2">
              <header>
                <span className={`step-badge${step2Done ? " is-done" : ""}`} aria-hidden="true">
                  {step2Done ? <IconCheck /> : "2"}
                </span>
                <div>
                  <h2 id="s2">Detail Pengamatan</h2>
                  <p className="hint">Klasifikasikan perkiraan intensitas, konteks area, dan situasi lapangan.</p>
                </div>
              </header>
              <div className="body stack">
                <fieldset className="field" aria-describedby={errors.intensity ? "e-intensity" : undefined}>
                  <legend>
                    Intensitas Penggunaan yang Teramati<span className="req" aria-hidden="true">*</span>
                  </legend>
                  <div className="choice-group three" id="f-intensity" tabIndex={-1}>
                    {INTENSITIES.map((k) => (
                      <label key={k} className="choice choice-tier">
                        <input
                          type="radio"
                          name="intensity"
                          value={k}
                          checked={values.intensity === k}
                          onChange={() => set("intensity", k)}
                        />
                        <span className="choice-content">
                          <span className="t">
                            <span className="level" aria-hidden="true">
                              {[1, 2, 3].map((n) => (
                                <i key={n} className={n <= LEVELS[k] ? "on" : undefined} />
                              ))}
                            </span>
                            {INTENSITY_LABEL[k]}
                          </span>
                          <span className="d">{INTENSITY_HINT[k]}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                  <FieldError id="e-intensity" message={errors.intensity} />
                </fieldset>

                <fieldset className="field" aria-describedby={errors.areaContext ? "e-areaContext" : undefined}>
                  <legend>
                    Konteks Area<span className="req" aria-hidden="true">*</span>
                  </legend>
                  <div className="context-chip-grid" id="f-areaContext" tabIndex={-1}>
                    {AREA_CONTEXTS.map((c) => (
                      <label key={c} className="context-chip">
                        <input
                          type="radio"
                          name="areaContext"
                          value={c}
                          checked={values.areaContext === c}
                          onChange={() => set("areaContext", c)}
                        />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                  <FieldError id="e-areaContext" message={errors.areaContext} />
                </fieldset>

                <div className="field">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <label htmlFor="f-notes">
                      Catatan Pengamatan<span className="req" aria-hidden="true">*</span>
                    </label>
                    <span className="mono hint">{values.notes.length}/1000</span>
                  </div>
                  <textarea
                    id="f-notes"
                    className="textarea"
                    maxLength={1000}
                    value={values.notes}
                    {...err("notes")}
                    onChange={(e) => set("notes", e.target.value)}
                    placeholder="Jelaskan waktu pengamatan, kondisi lingkungan sekitar, dan informasi relevan tanpa menyebut identitas individu…"
                  />
                  <div className="field-note-row">
                    <span className="hint">Minimal 10 karakter · Hindari nama orang, ciri fisik, atau kontak pribadi.</span>
                    {values.notes.trim().length > 0 && values.notes.trim().length < 10 && (
                      <span className="mono hint">{10 - values.notes.trim().length} karakter lagi</span>
                    )}
                  </div>
                  <FieldError id="e-notes" message={errors.notes} />
                </div>
              </div>
            </section>

            <section id="sec-3" className={`form-section${step3Done ? " is-complete" : ""}`} aria-labelledby="s3">
              <header>
                <span className={`step-badge${step3Done ? " is-done" : ""}`} aria-hidden="true">
                  {step3Done ? <IconCheck /> : "3"}
                </span>
                <div>
                  <h2 id="s3">
                    Bukti Pendukung<span className="req" aria-hidden="true">*</span>
                  </h2>
                  <p className="hint">Wajib melampirkan foto lokasi umum atau dokumen pendukung untuk proses verifikasi.</p>
                </div>
              </header>
              <div className="body stack">
                <div className="upload-panel">
                  <label
                    htmlFor="f-evidence"
                    className="upload-drop-area"
                    data-active={dragging}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      chooseFile(e.dataTransfer.files?.[0]);
                    }}
                  >
                    <input
                      id="f-evidence"
                      ref={fileInput}
                      className="sr-only"
                      type="file"
                      required
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={(e) => chooseFile(e.target.files?.[0])}
                      aria-invalid={errors.evidence ? true : undefined}
                      aria-describedby="e-evidence h-evidence"
                    />
                    <span className="upload-emblem" aria-hidden="true">
                      <IconUpload />
                    </span>
                    <span className="upload-copy">
                      <strong>{file ? "Ganti berkas bukti pendukung" : "Seret berkas ke sini atau pilih dari perangkat"}</strong>
                      <span>Mendukung gambar lokasi atau lampiran PDF hingga 5 MB</span>
                    </span>
                    <span className="btn btn-secondary btn-sm" aria-hidden="true">
                      {file ? "Ganti Berkas" : "Pilih Berkas"}
                    </span>
                  </label>

                  <div id="h-evidence" className="upload-spec-strip">
                    <div>
                      <strong>Format Diterima</strong>
                      <span>JPG, PNG, atau PDF</span>
                    </div>
                    <div>
                      <strong>Batas Ukuran</strong>
                      <span>Maksimal 5 MB per laporan</span>
                    </div>
                    <div>
                      <strong>Etika Lampiran</strong>
                      <span>Hindari wajah &amp; identitas pribadi</span>
                    </div>
                  </div>
                </div>

                <FieldError id="e-evidence" message={errors.evidence} />

                {file && (
                  <div className="file-card">
                    {preview ? (
                      <img src={preview} alt={`Pratinjau ${file.name}`} />
                    ) : (
                      <div className="pdf" aria-hidden="true">
                        <IconFile />
                      </div>
                    )}
                    <div className="file-card-meta">
                      <p className="file-card-name">{file.name}</p>
                      <p className="hint num">
                        {formatBytes(file.size)} · Siap diunggah secara privat ke moderator
                      </p>
                    </div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => removeFile()}>
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            </section>

            <section id="sec-4" className={`form-section${step4Done ? " is-complete" : ""}`} aria-labelledby="s4">
              <header>
                <span className={`step-badge${step4Done ? " is-done" : ""}`} aria-hidden="true">
                  {step4Done ? <IconCheck /> : "4"}
                </span>
                <div>
                  <h2 id="s4">Verifikasi Pelapor</h2>
                  <p className="hint">Konfirmasi akurasi pengamatan sebelum mengirimkan laporan ke moderator.</p>
                </div>
              </header>
              <div className="body stack">
                <div className="field">
                  <label htmlFor="f-reporterName">
                    Nama Pelapor <span className="optional-tag">Opsional</span>
                  </label>
                  <input
                    id="f-reporterName"
                    className="input"
                    maxLength={80}
                    value={values.reporterName}
                    autoComplete="name"
                    onChange={(e) => set("reporterName", e.target.value)}
                    placeholder="Kosongkan untuk melapor secara anonim"
                  />
                  <span className="hint">Jika diisi, nama hanya dilihat moderator dan tidak pernah dipublikasikan.</span>
                  <FieldError id="e-reporterName" message={errors.reporterName} />
                </div>

                <div className="field">
                  <label className="choice choice-declaration" htmlFor="f-accuracyDeclared">
                    <input
                      id="f-accuracyDeclared"
                      type="checkbox"
                      checked={values.accuracyDeclared}
                      {...err("accuracyDeclared")}
                      onChange={(e) => set("accuracyDeclared", e.target.checked)}
                    />
                    <span className="t">
                      Saya menyatakan bahwa informasi ini sesuai dengan yang saya amati secara langsung.
                      <span className="req" aria-hidden="true">
                        *
                      </span>
                    </span>
                  </label>
                  <FieldError id="e-accuracyDeclared" message={errors.accuracyDeclared} />
                </div>
              </div>
            </section>

            <div className="form-submit-bar">
              <div className="row">
                {hasAnyInput && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
                    Bersihkan isian
                  </button>
                )}
                <span className="hint">
                  <span className="req">*</span> Wajib diisi · ID &amp; Kode Akses terbit setelah kirim
                </span>
              </div>
              <button type="submit" className="btn btn-teal" disabled={submitting}>
                {submitting ? "Mengirim Laporan…" : "Kirim Laporan"}
                <IconArrowRight />
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
