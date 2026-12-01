import type { Metadata } from "next";
import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";

export const metadata: Metadata = { title: "Analitik & Tren Nasional" };

export default function AnalyticsPage() {
  return <AnalyticsClient />;
}
