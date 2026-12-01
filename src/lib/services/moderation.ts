import { db } from "@/lib/db";
import { conflict, notFound } from "@/lib/errors";
import type { ReportStatus } from "@/lib/constants";

export type ModerationAction = "VERIFY" | "REJECT";

// Single definition of the lifecycle. Anything not listed is an invalid transition.
const TRANSITIONS: Record<ModerationAction, { from: ReportStatus; to: ReportStatus }> = {
  VERIFY: { from: "PENDING", to: "VERIFIED" },
  REJECT: { from: "PENDING", to: "REJECTED" },
};

export async function moderateReport(params: {
  reportId: string;
  adminId: string;
  action: ModerationAction;
  reason?: string;
  moderatorNotes?: string;
}) {
  const { reportId, adminId, action, reason, moderatorNotes } = params;
  const { from, to } = TRANSITIONS[action];
  const now = new Date();

  return db.$transaction(async (tx) => {
    // Conditional update makes the check-and-set atomic, so concurrent
    // moderators cannot apply two actions to the same report.
    const { count } = await tx.report.updateMany({
      where: { id: reportId, status: from },
      data: {
        status: to,
        reviewedAt: now,
        reviewedById: adminId,
        rejectionReason: action === "REJECT" ? reason : null,
        moderatorNotes: moderatorNotes ?? null,
      },
    });
    if (count === 0) {
      const current = await tx.report.findUnique({ where: { id: reportId }, select: { status: true } });
      if (!current) throw notFound("Laporan");
      throw conflict(`Laporan sudah berstatus ${current.status} dan tidak dapat diproses lagi.`);
    }
    await tx.moderationLog.create({
      data: {
        reportId,
        adminId,
        action,
        previousStatus: from,
        newStatus: to,
        reason: action === "REJECT" ? reason : null,
        moderatorNotes: moderatorNotes ?? null,
        createdAt: now,
      },
    });
    return { id: reportId, status: to };
  });
}
