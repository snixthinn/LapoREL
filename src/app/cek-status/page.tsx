import type { Metadata } from "next";
import { StatusLookupClient } from "@/components/status/StatusLookupClient";

export const metadata: Metadata = { title: "Cek Status Laporan" };

export default function CheckStatusPage() {
  return <StatusLookupClient />;
}
