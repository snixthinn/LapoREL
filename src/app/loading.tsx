import { PageHeader } from "@/components/ui/Page";
import { LoadingState } from "@/components/ui/States";

export default function DashboardLoading() {
  return (
    <div className="container">
      <PageHeader
        title="Dashboard Pemantauan Wilayah"
        description="Memuat ringkasan dan sebaran laporan terverifikasi…"
      />
      <div className="card">
        <LoadingState label="Memuat data dashboard…" />
      </div>
    </div>
  );
}
