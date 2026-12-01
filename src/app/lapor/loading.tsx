import { PageHeader } from "@/components/ui/Page";
import { LoadingState } from "@/components/ui/States";

export default function ReportLoading() {
  return (
    <div className="container">
      <PageHeader
        title="Input Data Observasi"
        description="Menyiapkan formulir pelaporan…"
      />
      <div className="card">
        <LoadingState label="Memuat formulir…" />
      </div>
    </div>
  );
}
