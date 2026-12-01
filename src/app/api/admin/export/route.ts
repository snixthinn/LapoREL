import { NextResponse } from "next/server";
import { ok, route } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { getAdminExportRows, getAdminExportSummary } from "@/lib/services/admin-ops";
import { requireAdmin } from "@/lib/session";
import { adminExportQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function csvCell(value: string | null | undefined) {
  const raw = value ?? "";
  // Prevent CSV spreadsheet formula injection when opened in Excel/Sheets.
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const GET = route(async (req) => {
  await requireAdmin();
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const parsed = adminExportQuerySchema.safeParse(params);
  if (!parsed.success) throw invalid("Parameter ekspor tidak valid.");

  const { status, provinceId, period, format, download } = parsed.data;
  if (download !== "1") {
    return ok(await getAdminExportSummary({ status, provinceId, period }));
  }

  const rows = await getAdminExportRows({ status, provinceId, period });
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        filters: { status: status ?? "ALL", provinceId: provinceId ?? "ALL", period },
        total: rows.length,
        items: rows,
      },
      null,
      2,
    );
    return new NextResponse(payload, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="laporel-laporan-${stamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const headers = [
    "Kode Laporan",
    "Status",
    "Intensitas",
    "Konteks Area",
    "Provinsi",
    "Kabupaten/Kota",
    "Kecamatan",
    "Detail Lokasi",
    "Catatan Pengamatan",
    "Tanggal Masuk",
    "Tanggal Ditinjau",
    "Moderator",
    "Alasan Penolakan",
    "Catatan Moderator",
  ];
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.code,
        r.status,
        r.intensity,
        r.areaContext,
        r.province.name,
        r.regency.name,
        r.district.name,
        r.locationDetail,
        r.notes,
        r.createdAt.toISOString(),
        r.reviewedAt ? r.reviewedAt.toISOString() : "",
        r.reviewedBy?.email ?? "",
        r.rejectionReason ?? "",
        r.moderatorNotes ?? "",
      ]
        .map(csvCell)
        .join(","),
    ),
  ];

  return new NextResponse(`\uFEFF${lines.join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporel-laporan-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
