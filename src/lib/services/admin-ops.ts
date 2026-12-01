import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { PERIODS, type Period, type ReportStatus } from "@/lib/constants";
import { db } from "@/lib/db";
import { AppError, conflict, invalid } from "@/lib/errors";

const DAY = 86_400_000;
const PERIOD_DAYS: Record<Exclude<Period, "all">, number> = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };

export const AUDIT_PAGE_SIZE = 15;

export async function listModerationAudit(params: { action?: "VERIFY" | "REJECT"; q?: string; page: number }) {
  const { action, q, page } = params;
  const where: Prisma.ModerationLogWhereInput = {};
  if (action) where.action = action;
  if (q) {
    const ci = (value: string) => ({ contains: value, mode: "insensitive" as const });
    where.OR = [
      { report: { code: ci(q.toUpperCase()) } },
      { report: { province: { name: ci(q.toUpperCase()) } } },
      { admin: { email: ci(q) } },
      { reason: ci(q) },
      { moderatorNotes: ci(q) },
    ];
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [total, items, allCount, verifiedCount, rejectedCount, todayCount] = await Promise.all([
    db.moderationLog.count({ where }),
    db.moderationLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
      select: {
        id: true,
        action: true,
        previousStatus: true,
        newStatus: true,
        reason: true,
        moderatorNotes: true,
        createdAt: true,
        admin: { select: { email: true } },
        report: {
          select: {
            id: true,
            code: true,
            intensity: true,
            areaContext: true,
            province: { select: { name: true } },
            regency: { select: { name: true } },
          },
        },
      },
    }),
    db.moderationLog.count(),
    db.moderationLog.count({ where: { action: "VERIFY" } }),
    db.moderationLog.count({ where: { action: "REJECT" } }),
    db.moderationLog.count({ where: { createdAt: { gte: startOfToday } } }),
  ]);

  return {
    total,
    page,
    pageSize: AUDIT_PAGE_SIZE,
    summary: { total: allCount, verified: verifiedCount, rejected: rejectedCount, today: todayCount },
    items,
  };
}

function buildExportWhere(filters: { status?: ReportStatus; provinceId?: string; period: Period }): Prisma.ReportWhereInput {
  const where: Prisma.ReportWhereInput = {};
  if (filters.status) where.status = filters.status;
  if (filters.provinceId) where.provinceId = filters.provinceId;
  if (filters.period !== "all" && PERIODS.includes(filters.period)) {
    where.createdAt = { gte: new Date(Date.now() - PERIOD_DAYS[filters.period] * DAY) };
  }
  return where;
}

export async function getAdminExportSummary(filters: { status?: ReportStatus; provinceId?: string; period: Period }) {
  const where = buildExportWhere(filters);
  const [matchingCount, statusRows, contextRows, reviewedSamples, preview] = await Promise.all([
    db.report.count({ where }),
    db.report.groupBy({ by: ["status"], where, _count: { _all: true } }),
    db.report.groupBy({ by: ["areaContext"], where, _count: { _all: true }, orderBy: { _count: { areaContext: "desc" } } }),
    db.report.findMany({
      where: { ...where, reviewedAt: { not: null } },
      select: { createdAt: true, reviewedAt: true },
      take: 500,
    }),
    db.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        code: true,
        status: true,
        intensity: true,
        areaContext: true,
        createdAt: true,
        reviewedAt: true,
        province: { select: { name: true } },
        regency: { select: { name: true } },
        reviewedBy: { select: { email: true } },
      },
    }),
  ]);

  const byStatus: Record<ReportStatus, number> = { PENDING: 0, VERIFIED: 0, REJECTED: 0 };
  for (const r of statusRows) {
    byStatus[r.status as ReportStatus] = r._count._all;
  }

  let totalHours = 0;
  for (const r of reviewedSamples) {
    if (r.reviewedAt) {
      totalHours += Math.max(0, (r.reviewedAt.getTime() - r.createdAt.getTime()) / 3_600_000);
    }
  }
  const avgReviewHours = reviewedSamples.length > 0 ? totalHours / reviewedSamples.length : null;

  return {
    matchingCount,
    byStatus,
    avgReviewHours,
    topContexts: contextRows.map((c) => ({ context: c.areaContext, count: c._count._all })),
    preview,
  };
}

export async function getAdminExportRows(filters: { status?: ReportStatus; provinceId?: string; period: Period }) {
  const where = buildExportWhere(filters);
  return db.report.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      code: true,
      status: true,
      intensity: true,
      areaContext: true,
      locationDetail: true,
      notes: true,
      createdAt: true,
      reviewedAt: true,
      rejectionReason: true,
      moderatorNotes: true,
      province: { select: { name: true } },
      regency: { select: { name: true } },
      district: { select: { name: true } },
      reviewedBy: { select: { email: true } },
    },
  });
}

export async function listAdminUsers() {
  return db.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { reviewed: true, moderations: true } },
    },
  });
}

export async function createAdminUser(params: { email: string; password: string }) {
  const email = params.email.toLowerCase();
  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw conflict(`Email ${email} sudah terdaftar sebagai administrator.`);

  const passwordHash = await bcrypt.hash(params.password, 12);
  return db.user.create({
    data: { email, passwordHash, role: "ADMIN" },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { reviewed: true, moderations: true } },
    },
  });
}

export async function changeAdminPassword(params: {
  adminId: string;
  currentPassword: string;
  newPassword: string;
}) {
  const user = await db.user.findUnique({
    where: { id: params.adminId },
    select: { id: true, passwordHash: true },
  });
  if (!user) throw new AppError(404, "NOT_FOUND", "Akun administrator tidak ditemukan.");
  const matches = await bcrypt.compare(params.currentPassword, user.passwordHash);
  if (!matches) {
    throw invalid("Kata sandi saat ini tidak sesuai.", { currentPassword: "Kata sandi saat ini salah." });
  }
  const passwordHash = await bcrypt.hash(params.newPassword, 12);
  await db.user.update({ where: { id: user.id }, data: { passwordHash } });
  return { ok: true };
}
