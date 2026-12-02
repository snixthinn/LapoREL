import type { Metadata } from "next";
import Link from "next/link";
import {
  IconBook,
  IconCheck,
  IconInfo,
  IconLock,
  IconPencil,
  IconSearch,
  IconShield,
  IconWarning,
} from "@/components/ui/Icons";
import { MAP_COLORS } from "@/components/dashboard/types";
import { AREA_CONTEXTS, INTENSITIES, INTENSITY_HINT, INTENSITY_LABEL, TRANSPARENCY_NOTE, type Intensity } from "@/lib/constants";

const INTENSITY_MAP_COLOR: Record<Intensity, string> = {
  LOW: MAP_COLORS[1],
  MEDIUM: MAP_COLORS[2],
  HIGH: MAP_COLORS[3],
};

const MAP_LEGEND_ITEMS = [
  { label: "Tidak ada laporan (0)", color: MAP_COLORS[0] },
  { label: "Rendah (1–3)", color: MAP_COLORS[1] },
  { label: "Sedang (4–5)", color: MAP_COLORS[2] },
  { label: "Tinggi (6–7)", color: MAP_COLORS[3] },
  { label: "Tertinggi (8+)", color: MAP_COLORS[4] },
] as const;

export const metadata: Metadata = { title: "Panduan & Metodologi" };

export default function GuidePage() {
  return (
    <>
      <section className="civic-hero">
        <div className="container container-wide">
          <div className="civic-hero-top">
            <div className="civic-hero-copy">
              <h1>Panduan Pelaporan &amp; Metodologi</h1>
              <p>
                Standar observasi lapangan, klasifikasi intensitas, perlindungan privasi pelapor, dan prinsip publikasi
                data terverifikasi di platform LapoRel.
              </p>
            </div>
            <div className="civic-hero-actions">
              <Link href="/cek-status" className="btn btn-secondary">
                <IconSearch />
                Cek Status Laporan
              </Link>
              <Link href="/lapor" className="btn btn-primary hero-cta">
                <IconPencil />
                Buat Laporan
              </Link>
            </div>
          </div>

          <div className="hero-guardrail" role="note">
            <span className="hero-guardrail-badge">
              <IconInfo />
              <span>Prinsip Utama</span>
            </span>
            <p>
              <strong>{TRANSPARENCY_NOTE}</strong> Seluruh angka publik pada portal ini hanya berasal dari laporan yang
              telah lolos verifikasi moderator.
            </p>
          </div>
        </div>
      </section>

      <div className="container container-wide dash-canvas">
        <div className="guide-grid">
          <article className="panel-card">
            <header className="panel-head">
              <div>
                <h2>
                  <IconCheck /> Kriteria Laporan Terverifikasi
                </h2>
                <p className="hint">Hal yang diperiksa moderator sebelum laporan dipublikasikan ke statistik nasional.</p>
              </div>
            </header>
            <div className="body">
              <ul className="guide-list">
                <li>
                  <strong>Kesesuaian wilayah administratif:</strong> Provinsi, kabupaten/kota, kecamatan, serta detail
                  lokasi harus konsisten dan spesifik (bukan alamat fiktif).
                </li>
                <li>
                  <strong>Konteks dan catatan jelas:</strong> Deskripsi kejadian menjelaskan aktivitas atau kondisi di
                  lokasi tanpa mengandung tuduhan personal atau nama individu.
                </li>
                <li>
                  <strong>Bukti pendukung wajib &amp; relevan:</strong> Setiap laporan wajib melampirkan foto atau dokumen (
                  <code>JPG</code>, <code>PNG</code>, <code>PDF</code> maks. 5 MB) yang selaras dengan keterangan waktu dan
                  tempat.
                </li>
                <li>
                  <strong>Alasan umum penolakan:</strong> Informasi terlalu kabur, duplikat pengiriman berulang,
                  mencantumkan data pribadi pihak lain, atau bukti tidak terkait lokasi.
                </li>
              </ul>
            </div>
          </article>

          <article className="panel-card">
            <header className="panel-head">
              <div>
                <h2>
                  <IconLock /> Privasi &amp; Keamanan Pelapor
                </h2>
                <p className="hint">Desain arsitektur yang melindungi identitas warga dan integritas bukti.</p>
              </div>
            </header>
            <div className="body">
              <ul className="guide-list">
                <li>
                  <strong>Nama pelapor bersifat opsional:</strong> Warga dapat mengirim observasi secara anonim penuh
                  dan identitas opsional tidak pernah ditampilkan di dashboard publik.
                </li>
                <li>
                  <strong>Berkas bukti terisolasi:</strong> Lampiran disimpan pada penyimpanan privat yang hanya dapat
                  diakses administrator terautentikasi saat proses moderasi.
                </li>
                <li>
                  <strong>Kode pelacakan satu kali:</strong> Setelah mengirim laporan, sistem menerbitkan ID laporan (
                  <code>GT-YYYYMMDD-XXXXXX</code>) dan kode akses 8 karakter untuk memantau progres di{" "}
                  <Link href="/cek-status">Cek Status</Link>.
                </li>
                <li>
                  <strong>Larangan doxing:</strong> Jangan mencantumkan nama lengkap, nomor identitas, pelat nomor
                  pribadi, atau foto wajah seseorang secara dekat pada catatan pengamatan.
                </li>
              </ul>
            </div>
          </article>

          <article className="panel-card">
            <header className="panel-head">
              <div>
                <h2>
                  <IconShield /> Klasifikasi Tingkat Intensitas
                </h2>
                <p className="hint">Digunakan saat mengisi formulir dan untuk agregasi peta choropleth nasional.</p>
              </div>
            </header>
            <div className="body">
              <div className="guide-tiers">
                {INTENSITIES.map((level) => (
                  <div key={level} className="guide-tier-item">
                    <div className="guide-tier-head">
                      <span
                        className="guide-map-swatch"
                        style={{ backgroundColor: INTENSITY_MAP_COLOR[level] }}
                        aria-hidden="true"
                      />
                      <strong>{INTENSITY_LABEL[level]}</strong>
                      <span className="mono muted">{level}</span>
                    </div>
                    <p>Perkiraan skala pengamatan: {INTENSITY_HINT[level]} di titik lokasi yang dilaporkan.</p>
                  </div>
                ))}
              </div>

              <div className="guide-map-legend" aria-label="Skala warna peta sebaran dashboard">
                <span className="guide-map-legend-title">Skala Warna Peta Dashboard (Jumlah Laporan Terverifikasi)</span>
                <div className="guide-map-legend-row">
                  {MAP_LEGEND_ITEMS.map((item) => (
                    <span key={item.label} className="guide-map-pill">
                      <span
                        className="guide-map-swatch"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </article>

          <article className="panel-card">
            <header className="panel-head">
              <div>
                <h2>
                  <IconBook /> Kategori Konteks Area &amp; Referensi Wilayah
                </h2>
                <p className="hint">Cakupan taksonomi lokasi dan sumber data batas wilayah resmi.</p>
              </div>
            </header>
            <div className="body">
              <p style={{ marginBottom: "var(--s-3)" }}>
                Setiap laporan dikelompokkan ke salah satu dari 7 konteks lokasi berikut agar pola sebaran mudah
                dianalisis:
              </p>
              <div className="guide-chips">
                {AREA_CONTEXTS.map((ctx) => (
                  <span key={ctx} className="guide-chip">
                    {ctx}
                  </span>
                ))}
              </div>
              <div className="guide-callout" role="note">
                <IconWarning />
                <div>
                  <strong>Referensi Wilayah Kemendagri (34 Provinsi):</strong> Data batas dan hierarki kecamatan
                  mengikuti dataset referensi 34 provinsi nasional yang terhubung langsung dengan modul peta dan
                  direktori.
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
