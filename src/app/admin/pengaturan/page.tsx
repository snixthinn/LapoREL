import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { getAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Pengaturan & Akun" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return <AdminSettingsClient adminEmail={admin.email} />;
}
