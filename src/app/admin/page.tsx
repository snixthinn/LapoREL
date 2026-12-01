import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { getAdmin } from "@/lib/session";
import { listProvinces } from "@/lib/services/regions";

export const metadata: Metadata = { title: "Moderasi Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const provinces = await listProvinces();
  return <AdminWorkspace provinces={provinces} adminEmail={admin.email} />;
}
