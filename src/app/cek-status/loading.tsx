import { PageHeader } from "@/components/ui/Page";
import { LoadingState } from "@/components/ui/States";

export default function CheckStatusLoading() {
  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <PageHeader
        title="Cek Status Laporan"
        description="Memuat formulir pelacakan…"
      />
      <div className="card">
        <LoadingState label="Menyiapkan halaman cek status…" />
      </div>
    </div>
  );
}
