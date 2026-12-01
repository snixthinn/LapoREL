"use client";

import { useCallback, useEffect, useState } from "react";
import { IconKey, IconSettings, IconShield, IconUserPlus, IconUsers } from "@/components/ui/Icons";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/client-api";
import { formatDateTime } from "@/lib/format";

type AdminAccount = {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  _count: { reviewed: number; moderations: number };
};

type UsersResponse = {
  currentAdminId: string;
  users: AdminAccount[];
};

export function AdminSettingsClient({ adminEmail }: { adminEmail: string }) {
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newEmail, setNewEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [createMsg, setCreateMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [creating, setCreating] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<UsersResponse>("/api/admin/users"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat daftar administrator.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateMsg(null);
    try {
      await apiFetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail, password: newUserPassword }),
      });
      setNewEmail("");
      setNewUserPassword("");
      setCreateMsg({ type: "ok", text: "Akun moderator baru berhasil dibuat." });
      await load();
    } catch (err) {
      setCreateMsg({ type: "err", text: err instanceof Error ? err.message : "Gagal menambah akun." });
    } finally {
      setCreating(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    setPwMsg(null);
    try {
      await apiFetch("/api/admin/users/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword: nextPassword }),
      });
      setCurrentPassword("");
      setNextPassword("");
      setPwMsg({ type: "ok", text: "Kata sandi akun Anda berhasil diperbarui." });
    } catch (err) {
      setPwMsg({ type: "err", text: err instanceof Error ? err.message : "Gagal memperbarui kata sandi." });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <>
      <section className="civic-hero civic-hero-compact admin-hero">
        <div className="container wide-admin">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Pengaturan &amp; Akun Moderator</h1>
              <p>
                Kelola daftar administrator terotorisasi, tambah akun moderator baru, dan perbarui kredensial sesi
                aktif ({adminEmail}).
              </p>
            </div>

            <dl className="admin-console-kpis" aria-label="Ringkasan akun administrator">
              <div className="console-kpi">
                <dt>
                  <IconUsers />
                  Total Moderator
                </dt>
                <dd className="num">{data ? data.users.length : "–"}</dd>
              </div>
              <div className="console-kpi is-verified">
                <dt>
                  <IconShield />
                  Peran Sesi
                </dt>
                <dd style={{ fontSize: "1.1rem" }}>ADMIN</dd>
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
                <IconUsers /> Daftar Administrator Terdaftar
              </h2>
              <p className="hint">Pendaftaran publik dinonaktifkan; akun baru hanya dapat dibuat oleh administrator aktif.</p>
            </div>
          </header>

          {loading ? (
            <LoadingState label="Memuat daftar administrator…" />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : data ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Email Administrator</th>
                    <th>Peran</th>
                    <th>Terdaftar Sejak</th>
                    <th className="num">Laporan Ditinjau</th>
                    <th className="num">Log Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong className="mono">{u.email}</strong>
                        {u.id === data.currentAdminId && (
                          <span className="badge badge-VERIFIED" style={{ marginLeft: "var(--s-2)" }}>
                            Sesi Anda
                          </span>
                        )}
                      </td>
                      <td className="mono">{u.role}</td>
                      <td className="num">{formatDateTime(u.createdAt)}</td>
                      <td className="num">{u._count.reviewed.toLocaleString("id-ID")}</td>
                      <td className="num">{u._count.moderations.toLocaleString("id-ID")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>

        <div className="dash-analytics-grid">
          <section className="panel-card">
            <header className="panel-head">
              <div>
                <h2>
                  <IconUserPlus /> Tambah Akun Moderator
                </h2>
                <p className="hint">Buat kredensial login untuk anggota tim verifikasi tambahan.</p>
              </div>
            </header>

            <form className="stack" onSubmit={handleCreateAdmin}>
              <div>
                <label htmlFor="new-admin-email">Email Administrator</label>
                <input
                  id="new-admin-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="moderator@laporel.com"
                />
              </div>
              <div>
                <label htmlFor="new-admin-pw">Kata Sandi Awal (min. 10 karakter)</label>
                <input
                  id="new-admin-pw"
                  type="password"
                  required
                  minLength={10}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Minimal 10 karakter"
                />
              </div>
              {createMsg && (
                <div className={`alert ${createMsg.type === "ok" ? "alert-success" : "alert-danger"}`} role="status">
                  {createMsg.text}
                </div>
              )}
              <div>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  <IconUserPlus />
                  {creating ? "Menyimpan…" : "Tambah Moderator"}
                </button>
              </div>
            </form>
          </section>

          <section className="panel-card">
            <header className="panel-head">
              <div>
                <h2>
                  <IconKey /> Ubah Kata Sandi Saya
                </h2>
                <p className="hint">Perbarui kata sandi untuk akun {adminEmail}.</p>
              </div>
            </header>

            <form className="stack" onSubmit={handlePasswordChange}>
              <div>
                <label htmlFor="cur-pw">Kata Sandi Saat Ini</label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="next-pw">Kata Sandi Baru (min. 10 karakter)</label>
                <input
                  id="next-pw"
                  type="password"
                  required
                  minLength={10}
                  value={nextPassword}
                  onChange={(e) => setNextPassword(e.target.value)}
                />
              </div>
              {pwMsg && (
                <div className={`alert ${pwMsg.type === "ok" ? "alert-success" : "alert-danger"}`} role="status">
                  {pwMsg.text}
                </div>
              )}
              <div>
                <button type="submit" className="btn btn-secondary" disabled={savingPw}>
                  <IconSettings />
                  {savingPw ? "Memperbarui…" : "Simpan Kata Sandi Baru"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
