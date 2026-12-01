"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, apiFetch } from "@/lib/client-api";
import {
  BrandMark,
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeSlash,
  IconLock,
  IconShield,
} from "@/components/ui/Icons";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = "Email administrator wajib diisi.";
    if (!password) nextErrors.password = "Kata sandi wajib diisi.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    setError(null);
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan.");
      setBusy(false);
    }
  }

  return (
    <div className="container login-shell">
      <div className="login-split">
        <section className="login-brief" aria-label="Informasi portal administrator">
          <div className="login-brief-top">
            <BrandMark className="login-brief-mark" />
            <div>
              <strong>LapoRel</strong>
              <span>Civic Intelligence · Operations</span>
            </div>
          </div>

          <div className="login-brief-copy">
            <h2>Konsol Moderasi Terbatas</h2>
            <p>
              Ruang kerja internal untuk meninjau kelengkapan wilayah, memverifikasi bukti lapangan, dan menjaga kualitas
              data sebelum dipublikasikan ke portal nasional.
            </p>
          </div>

          <ul className="login-principles">
            <li>
              <IconCheck />
              <span>Verifikasi wajib sebelum laporan masuk ke statistik publik.</span>
            </li>
            <li>
              <IconShield />
              <span>Bukti unggahan &amp; identitas pelapor hanya diakses moderator.</span>
            </li>
            <li>
              <IconLock />
              <span>Setiap keputusan moderasi tercatat permanen pada log audit.</span>
            </li>
          </ul>
        </section>

        <section className="login-panel" aria-labelledby="login-title">
          <div className="login-panel-head">
            <h1 id="login-title">Masuk Administrator</h1>
            <p className="hint">Gunakan kredensial moderator internal yang telah ditetapkan sistem.</p>
          </div>

          <form className="stack" onSubmit={onSubmit} noValidate>
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}

            <div className="field">
              <label htmlFor="email">Email Administrator</label>
              <input
                id="email"
                type="email"
                className="input"
                autoComplete="username"
                placeholder="moderator@instansi.go.id"
                value={email}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? "e-login-email" : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((f) => ({ ...f, email: undefined }));
                }}
              />
              {fieldErrors.email && (
                <p id="e-login-email" className="field-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="password">Kata Sandi</label>
              <div className="password-wrap">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="input"
                  autoComplete="current-password"
                  value={password}
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? "e-login-password" : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFieldErrors((f) => ({ ...f, password: undefined }));
                  }}
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <IconEyeSlash /> : <IconEye />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="e-login-password" className="field-error" role="alert">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn-teal login-submit-btn" disabled={busy}>
              <IconLock />
              {busy ? "Memeriksa Kredensial…" : "Masuk ke Ruang Moderasi"}
            </button>

            <div className="login-panel-foot">
              <Link href="/" className="link-button" style={{ display: "inline-flex", alignItems: "center", gap: "var(--s-2)" }}>
                <IconArrowLeft />
                Kembali ke Dashboard Publik
              </Link>
              <span className="hint">Tidak ada pendaftaran akun publik.</span>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
