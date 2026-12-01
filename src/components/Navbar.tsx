"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BrandMark,
  IconArrowLeft,
  IconAudit,
  IconBook,
  IconCaretLeft,
  IconCaretRight,
  IconClose,
  IconCompass,
  IconExport,
  IconLock,
  IconMap,
  IconMenu,
  IconPencil,
  IconSearch,
  IconSettings,
  IconShield,
  IconSignOut,
  IconTrendUp,
} from "./ui/Icons";

const MONITORING_LINKS = [
  { href: "/", label: "Dashboard", Icon: IconMap },
  { href: "/analitik", label: "Analitik & Tren", Icon: IconTrendUp },
  { href: "/wilayah", label: "Direktori Wilayah", Icon: IconCompass },
] as const;

const CITIZEN_LINKS = [
  { href: "/lapor", label: "Buat Laporan", Icon: IconPencil },
  { href: "/cek-status", label: "Cek Status", Icon: IconSearch },
  { href: "/panduan", label: "Panduan & Metodologi", Icon: IconBook },
] as const;

const ADMIN_OPS_LINKS = [
  { href: "/admin", label: "Moderasi Laporan", Icon: IconShield },
  { href: "/admin/audit", label: "Log Audit Moderasi", Icon: IconAudit },
] as const;

const ADMIN_SYSTEM_LINKS = [
  { href: "/admin/ekspor", label: "Laporan & Ekspor", Icon: IconExport },
  { href: "/admin/pengaturan", label: "Pengaturan & Akun", Icon: IconSettings },
] as const;

type NavLinkItem = { href: string; label: string; Icon: (p: { className?: string }) => React.ReactNode };

function SidebarSection({
  title,
  items,
  isActive,
  collapsed,
  onNavigate,
}: {
  title: string;
  items: readonly NavLinkItem[];
  isActive: (href: string) => boolean;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  return (
    <>
      <div className="sidebar-section-label">{title}</div>
      <ul className="sidebar-list">
        {items.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="sidebar-link"
              aria-current={isActive(href) ? "page" : undefined}
              title={collapsed ? label : undefined}
              onClick={onNavigate}
            >
              <Icon className="sidebar-link-icon" />
              <span className="sidebar-link-label">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AppShell({
  adminEmail,
  children,
  footer,
}: {
  adminEmail: string | null;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const isLoginRoute = pathname === "/admin/login";
  const isStaffRoute = pathname.startsWith("/admin");
  const inAdmin = isStaffRoute && !isLoginRoute;

  const isActive = (href: string) =>
    href === "/" || href === "/admin" ? pathname === href : pathname.startsWith(href);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setDrawerOpen(false);
    router.push("/");
    router.refresh();
  }

  if (isLoginRoute) {
    return (
      <div className="login-layout">
        <header className="login-topbar">
          <div className="container login-topbar-inner">
            <Link href="/" className="brand">
              <BrandMark className="brand-mark" />
              <span className="brand-text">
                <span className="brand-name">LapoRel</span>
                <small>Civic Intelligence · Indonesia</small>
              </span>
            </Link>
            <div className="row">
              <span className="nav-access is-staff">
                <span className="nav-access-dot is-staff" aria-hidden="true" />
                <IconLock />
                Akses Administrator
              </span>
              <Link href="/" className="btn btn-secondary btn-sm login-back-btn">
                <IconArrowLeft />
                Dashboard Publik
              </Link>
            </div>
          </div>
        </header>
        <main id="konten" className="login-main">
          {children}
        </main>
        {footer}
      </div>
    );
  }

  return (
    <div className={`app-shell${collapsed ? " is-collapsed" : ""}`}>
      {/* Mobile & Tablet Top Bar (< 1024px) */}
      <header className="mobile-header">
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={drawerOpen}
          aria-controls="sidebar-nav"
          aria-label={drawerOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? <IconClose /> : <IconMenu />}
        </button>

        <Link href={adminEmail ? "/admin" : "/"} className="brand" onClick={() => setDrawerOpen(false)}>
          <BrandMark className="brand-mark" />
          <span className="brand-text">
            <span className="brand-name">LapoRel</span>
            <small>{adminEmail ? "Panel Administrasi" : "Civic Intelligence"}</small>
          </span>
        </Link>

        <span className={`mobile-portal-pill${inAdmin ? " is-staff" : ""}`}>
          <span className={`nav-access-dot${inAdmin ? " is-staff" : ""}`} aria-hidden="true" />
          <span>{inAdmin ? "Admin" : "Publik"}</span>
        </span>
      </header>

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Persistent Left Sidebar (Desktop) / Collapsible Drawer (Mobile & Tablet) */}
      <aside
        id="sidebar-nav"
        className={`site-sidebar${drawerOpen ? " is-open" : ""}${collapsed ? " is-collapsed" : ""}`}
        aria-label="Navigasi samping utama"
      >
        <div className="sidebar-brand-row">
          <Link href={adminEmail ? "/admin" : "/"} className="brand sidebar-brand" onClick={() => setDrawerOpen(false)}>
            <BrandMark className="brand-mark" />
            <span className="brand-text">
              <span className="brand-name">LapoRel</span>
              <small>{adminEmail ? "Panel Administrasi" : "Civic Intelligence"}</small>
            </span>
          </Link>

          <button
            type="button"
            className="sidebar-collapse-btn"
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <IconCaretRight /> : <IconCaretLeft />}
          </button>

          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Tutup menu navigasi"
            onClick={() => setDrawerOpen(false)}
          >
            <IconClose />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navigasi utama">
          {adminEmail ? (
            <>
              <SidebarSection
                title="Operasional Moderasi"
                items={ADMIN_OPS_LINKS}
                isActive={isActive}
                collapsed={collapsed}
                onNavigate={() => setDrawerOpen(false)}
              />
              <div className="sidebar-divider" aria-hidden="true" />
              <SidebarSection
                title="Pelaporan &amp; Sistem"
                items={ADMIN_SYSTEM_LINKS}
                isActive={isActive}
                collapsed={collapsed}
                onNavigate={() => setDrawerOpen(false)}
              />
            </>
          ) : (
            <>
              <SidebarSection
                title="Pemantauan"
                items={MONITORING_LINKS}
                isActive={isActive}
                collapsed={collapsed}
                onNavigate={() => setDrawerOpen(false)}
              />
              <div className="sidebar-divider" aria-hidden="true" />
              <SidebarSection
                title="Layanan Warga"
                items={CITIZEN_LINKS}
                isActive={isActive}
                collapsed={collapsed}
                onNavigate={() => setDrawerOpen(false)}
              />
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          {adminEmail ? (
            <div className="sidebar-session">
              <div className="sidebar-session-info" title={adminEmail}>
                <span className="nav-access-dot is-staff" aria-hidden="true" />
                <div className="sidebar-session-text">
                  <strong>Moderator Aktif</strong>
                  <span>{adminEmail}</span>
                </div>
              </div>
              <button
                type="button"
                className="sidebar-logout-btn"
                onClick={logout}
                title="Keluar dari sesi administrator"
              >
                <IconSignOut />
                <span className="sidebar-link-label">Keluar</span>
              </button>
            </div>
          ) : (
            <div className="sidebar-status-box">
              <span className="nav-access-dot" aria-hidden="true" />
              <div className="sidebar-session-text">
                <strong>Portal Terverifikasi</strong>
                <span>34 Provinsi · Indonesia</span>
              </div>
            </div>
          )}
        </div>
      </aside>

      <div className="app-workspace">
        <main id="konten" className="workspace-main">
          {children}
        </main>
        {footer}
      </div>
    </div>
  );
}
