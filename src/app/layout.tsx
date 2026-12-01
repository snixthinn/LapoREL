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
          <p className="footer-desc">
            Sistem pemantauan wilayah nasional berbasis observasi masyarakat. Seluruh statistik dan peta publik hanya
            menampilkan laporan yang telah lolos verifikasi moderator dengan perlindungan privasi pelapor serta
            penyimpanan bukti terisolasi.
          </p>
          <ul className="footer-highlights" aria-label="Standar data dan referensi">
            <li>Referensi wilayah: Kemendagri (34 provinsi)</li>
            <li>Batas provinsi: BIG / Dukcapil</li>
            <li>Jumlah laporan bukan prevalensi penggunaan</li>
          </ul>
          <p className="footer-meta">
            LapoRel · Platform Intelijen Kewilayahan Indonesia
            {!admin && (
              <>
                {" · "}
                <Link href="/admin/login" className="footer-staff-inline">
                  Masuk Admin
                </Link>
              </>
            )}
          </p>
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
