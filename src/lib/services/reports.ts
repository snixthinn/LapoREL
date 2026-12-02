import { db } from "@/lib/db";
import { AppError, conflict, invalid, notFound } from "@/lib/errors";
import { assertRegionHierarchy } from "@/lib/services/regions";
import { saveEvidence, validateEvidence } from "@/lib/evidence";
import { generateTrackingToken, hashTrackingToken, verifyTrackingToken } from "@/lib/tracking";
import type { ReportInput } from "@/lib/validation";
import type { Prisma } from "@prisma/client";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(now = new Date()) {
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const suffix = Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
  return `GT-${date}-${suffix}`;
}

export async function createReport(input: ReportInput, file: File | null) {
  // Idempotency: a repeated submission with the same key returns the original report.
  const existing = await db.report.findUnique({
    where: { submissionKey: input.submissionKey },
    select: { id: true, code: true, status: true, createdAt: true },
  });
  if (existing) {
    // If an immediate network retry occurs while still pending, rotate the one-time tracking token
    // so the submitting browser receives a valid access code without storing plaintext tokens.
    let trackingToken: string | null = null;
    if (existing.status === "PENDING" && Date.now() - existing.createdAt.getTime() < 10 * 60 * 1000) {
      trackingToken = generateTrackingToken();
      await db.report.update({
        where: { id: existing.id },
        data: { trackingTokenHash: hashTrackingToken(trackingToken) },
      });
    }
    return { code: existing.code, trackingToken, duplicate: true };
  }

  await assertRegionHierarchy(input.provinceId, input.regencyId, input.districtId);

  if (!file) {
    throw invalid("Foto atau berkas bukti laporan wajib diunggah.", {
      evidence: "Foto atau berkas bukti wajib diunggah.",
    });
  }
  const { bytes, type } = await validateEvidence(file);
  const evidence = await saveEvidence(file, bytes, type);

  const trackingToken = generateTrackingToken();
  const trackingTokenHash = hashTrackingToken(trackingToken);

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const report = await db.report.create({
        data: {
          code: generateCode(),
          status: "PENDING",
          provinceId: input.provinceId,
          regencyId: input.regencyId,
          districtId: input.districtId,
          locationDetail: input.locationDetail,
          intensity: input.intensity,
          areaContext: input.areaContext,
          notes: input.notes,
          reporterName: input.reporterName,
          accuracyDeclared: true,
          submissionKey: input.submissionKey,
          trackingTokenHash,
          evidenceKey: evidence?.key,
          evidenceName: evidence?.name,
          evidenceMime: evidence?.mime,
          evidenceSize: evidence?.size,
        },
        select: { code: true },
      });
      return { code: report.code, trackingToken, duplicate: false };
    } catch (err) {
      const e = err as { code?: string; meta?: { target?: string[] | string } };
      if (e.code !== "P2002") throw err;
      const target = String(e.meta?.target ?? "");
      if (target.includes("submissionKey")) {
        const dup = await db.report.findUniqueOrThrow({ where: { submissionKey: input.submissionKey }, select: { code: true } });
        return { code: dup.code, trackingToken: null, duplicate: true };
      }
      // code collision: retry with a new code
    }
  }
  throw conflict("Gagal membuat ID laporan. Silakan coba lagi.");
}

/**
 * Looks up a report's moderation status using both its GT-... code and the
 * one-time access token issued at submission. Returns only non-sensitive fields.
 */
export async function lookupReportStatus(code: string, accessCode: string) {
  const report = await db.report.findUnique({
    where: { code },
    select: {
      code: true,
      status: true,
      createdAt: true,
      reviewedAt: true,
      rejectionReason: true,
      trackingTokenHash: true,
      province: { select: { name: true } },
    },
  });

  if (!report || !verifyTrackingToken(accessCode, report.trackingTokenHash)) {
    throw new AppError(404, "STATUS_NOT_FOUND", "ID laporan tidak ditemukan atau kode akses pelacakan tidak cocok.");
  }

  return {
    code: report.code,
    status: report.status,
    provinceName: report.province.name,
    createdAt: report.createdAt,
    reviewedAt: report.reviewedAt,
    rejectionReason: report.status === "REJECTED" ? report.rejectionReason : null,
  };
}

export const PAGE_SIZE = 10;

export type AdminListFilters = { q?: string; provinceId?: string; status?: "PENDING" | "VERIFIED" | "REJECTED"; page: number };

export async function listAdminReports({ q, provinceId, status, page }: AdminListFilters) {
  const where: Prisma.ReportWhereInput = {};
  if (provinceId) where.provinceId = provinceId;
  if (status) where.status = status;
  if (q) {
    const ci = (value: string) => ({ contains: value, mode: "insensitive" as const });
    const upper = q.toUpperCase();
    where.OR = [
      { code: ci(upper) },
      { locationDetail: ci(q) },
      { province: { name: ci(upper) } },
      { regency: { name: ci(upper) } },
      { district: { name: ci(upper) } },
    ];
  }
  const [total, items] = await Promise.all([
    db.report.count({ where }),
    db.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        code: true,
        status: true,
        createdAt: true,
        locationDetail: true,
        intensity: true,
        areaContext: true,
        reporterName: true,
        evidenceMime: true,
        evidenceName: true,
        province: { select: { name: true } },
        regency: { select: { name: true } },
        district: { select: { name: true } },
      },
    }),
  ]);
  return { total, page, pageSize: PAGE_SIZE, items };
}

export async function getAdminReport(id: string) {
  const report = await db.report.findUnique({
    where: { id },
    include: {
      province: { select: { name: true } },
      regency: { select: { name: true } },
      district: { select: { name: true } },
      reviewedBy: { select: { email: true } },
      moderation: { orderBy: { createdAt: "desc" }, include: { admin: { select: { email: true } } } },
    },
  });
  if (!report) throw notFound("Laporan");
  return report;
}
