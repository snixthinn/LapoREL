import type { Metadata } from "next";
import { ReportForm } from "@/components/report/ReportForm";

export const metadata: Metadata = { title: "Input Data" };

export default function ReportPage() {
  return <ReportForm />;
}
