import { route, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { getAdminReport } from "@/lib/services/reports";

export const dynamic = "force-dynamic";

export const GET = route<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  await requireAdmin();
  const { id } = await params;
  const r = await getAdminReport(id);
  return ok({
    id: r.id,
    code: r.code,
    status: r.status,
    createdAt: r.createdAt,
    province: r.province.name,
    regency: r.regency.name,
    district: r.district.name,
    locationDetail: r.locationDetail,
    intensity: r.intensity,
    areaContext: r.areaContext,
    notes: r.notes,
    reporterName: r.reporterName,
    evidence: r.evidenceKey ? { name: r.evidenceName, mime: r.evidenceMime, size: r.evidenceSize } : null,
    reviewedAt: r.reviewedAt,
    reviewedBy: r.reviewedBy?.email ?? null,
    rejectionReason: r.rejectionReason,
    moderatorNotes: r.moderatorNotes,
    history: r.moderation.map((m) => ({
      id: m.id,
      action: m.action,
      previousStatus: m.previousStatus,
      newStatus: m.newStatus,
      reason: m.reason,
      moderatorNotes: m.moderatorNotes,
      admin: m.admin.email,
      createdAt: m.createdAt,
    })),
  });
});
