import type { Metadata } from "next";
import Link from "next/link";
import { JetBrains_Mono, Public_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/Navbar";
import { BrandMark } from "@/components/ui/Icons";
import { getAdmin } from "@/lib/session";

const sans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

const display = Source_Serif_4({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-source-serif",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "LapoRel · Civic Intelligence", template: "%s · LapoRel" },
  description: "Platform intelijen kewilayahan dan pelaporan observasi masyarakat terverifikasi.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  const footer = (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-copy">
          <div className="footer-brand">
            <BrandMark className="footer-mark" />
            <div>
              <strong>LapoRel</strong>
              <span className="footer-tag">Civic Intelligence · Pemantauan Wilayah</span>
            </div>
          </div>
          <p>
            Sistem pemantauan wilayah berbasis observasi masyarakat. Statistik publik hanya menghitung laporan yang
            telah lolos proses verifikasi administrator.
          </p>
          <p className="footer-meta">
            Referensi wilayah: Kemendagri (34 provinsi) · Batas provinsi: BIG/Dukcapil · Jumlah laporan bukan prevalensi penggunaan.
          </p>
        </div>
        <div className="footer-links-wrap">
          <nav className="footer-nav" aria-label={admin ? "Tautan administrasi" : "Tautan layanan publik"}>
            {admin ? (
              <>
                <Link href="/admin">Moderasi Laporan</Link>
                <Link href="/admin/audit">Log Audit</Link>
                <Link href="/admin/ekspor">Ekspor Data</Link>
                <Link href="/admin/pengaturan">Pengaturan</Link>
              </>
            ) : (
              <>
                <Link href="/">Dashboard</Link>
                <Link href="/analitik">Analitik</Link>
                <Link href="/wilayah">Wilayah</Link>
                <Link href="/lapor">Buat Laporan</Link>
                <Link href="/cek-status">Cek Status</Link>
                <Link href="/panduan">Panduan</Link>
                <Link href="/admin/login" className="footer-staff-link">
                  Masuk Admin
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </footer>
  );

  return (
    <html lang="id" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body>
        <a href="#konten" className="skip-link">Lewati ke konten</a>
        <AppShell adminEmail={admin?.email ?? null} footer={footer}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
