import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { readEvidence } from "@/lib/evidence";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Evidence is served only to authenticated administrators. */
export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const report = await db.report.findUnique({
    where: { id },
    select: { evidenceKey: true, evidenceMime: true, evidenceName: true },
  });
  if (!report?.evidenceKey) throw notFound("Bukti");
  const file = await readEvidence(report.evidenceKey).catch(() => {
    throw notFound("Berkas bukti");
  });
  const isPdf = report.evidenceMime === "application/pdf";
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": report.evidenceMime ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(report.evidenceName ?? "bukti")}"`,
      "Cache-Control": "private, no-store",
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": isPdf
        ? "default-src 'none'; object-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'"
        : "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'self'; sandbox",
    },
  });
});
