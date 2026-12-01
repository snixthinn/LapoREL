import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminAuditClient } from "@/components/admin/AdminAuditClient";
import { getAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Log Audit Moderasi" };
export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return <AdminAuditClient adminEmail={admin.email} />;
}
