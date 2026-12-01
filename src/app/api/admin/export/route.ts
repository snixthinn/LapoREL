import { NextResponse } from "next/server";
import { ok, route } from "@/lib/api";
import { db } from "@/lib/db";
import { invalid } from "@/lib/errors";
import { buildExcelBuffer, buildPdfBuffer } from "@/lib/export-files";
import { getAdminExportRows, getAdminExportSummary } from "@/lib/services/admin-ops";
import { requireAdmin } from "@/lib/session";
import { adminExportQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const parsed = adminExportQuerySchema.safeParse(params);
  if (!parsed.success) throw invalid("Parameter ekspor tidak valid.");

  const { status, provinceId, period, format, download } = parsed.data;
  if (download !== "1") {
    return ok(await getAdminExportSummary({ status, provinceId, period }));
  }

  const [rows, province] = await Promise.all([
    getAdminExportRows({ status, provinceId, period }),
    provinceId ? db.province.findUnique({ where: { id: provinceId }, select: { name: true } }) : Promise.resolve(null),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  const meta = { period, status, provinceName: province?.name };

  if (format === "pdf") {
    const buffer = buildPdfBuffer(rows, meta);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="laporel-laporan-${stamp}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const buffer = await buildExcelBuffer(rows, meta);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="laporel-laporan-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
});
