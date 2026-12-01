import { PageHeader } from "@/components/ui/Page";
import { LoadingState } from "@/components/ui/States";

export default function AdminLoading() {
  return (
    <div className="container wide-admin">
      <PageHeader
        title="Moderasi Laporan"
        description="Memuat antrean moderasi…"
      />
      <div className="card">
        <LoadingState label="Memuat daftar laporan…" />
      </div>
    </div>
  );
}
