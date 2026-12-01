import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminExportClient } from "@/components/admin/AdminExportClient";
import { listProvinces } from "@/lib/services/regions";
import { getAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Laporan & Ekspor" };
export const dynamic = "force-dynamic";

export default async function AdminExportPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const provinces = await listProvinces();
  return <AdminExportClient provinces={provinces} adminEmail={admin.email} />;
}
