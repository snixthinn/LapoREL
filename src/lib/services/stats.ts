import { db } from "@/lib/db";
import { INTENSITIES, type Intensity, type Period } from "@/lib/constants";
import type { Prisma } from "@prisma/client";

const DAY = 86_400_000;
const PERIOD_DAYS: Record<Exclude<Period, "all">, number> = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 };

/** Reports are filtered by submission date. */
function periodWhere(period: Period): Prisma.ReportWhereInput {
  if (period === "all") return {};
  return { createdAt: { gte: new Date(Date.now() - PERIOD_DAYS[period] * DAY) } };
}

/** Ties resolve toward the higher intensity. */
export function dominantIntensity(counts: Partial<Record<Intensity, number>>): Intensity | null {
  let best: Intensity | null = null;
  let bestCount = 0;
  for (const level of INTENSITIES) {
    const c = counts[level] ?? 0;
    if (c > 0 && c >= bestCount) {
      best = level;
      bestCount = c;
    }
  }
  return best;
}

type Row = { key: string; intensity: string; count: number };

function aggregate(rows: Row[]) {
  const map = new Map<string, { total: number; byIntensity: Partial<Record<Intensity, number>> }>();
  for (const r of rows) {
    const entry = map.get(r.key) ?? { total: 0, byIntensity: {} };
    entry.total += r.count;
    entry.byIntensity[r.intensity as Intensity] = r.count;
    map.set(r.key, entry);
  }
  return map;
}

/**
 * Single source of truth for all public numbers: only VERIFIED reports
 * contribute to regional statistics.
 */
export async function getPublicDashboard(period: Period) {
  const base = periodWhere(period);
  const verified: Prisma.ReportWhereInput = { ...base, status: "VERIFIED" };

  const [verifiedCount, highIntensityCount, areas, provinceRows, regencyRows, contextRows, provinces] = await Promise.all([
    db.report.count({ where: verified }),
    db.report.count({ where: { ...verified, intensity: "HIGH" } }),
    db.report.groupBy({ by: ["regencyId"], where: verified }),
    db.report.groupBy({ by: ["provinceId", "intensity"], where: verified, _count: { _all: true } }),
    db.report.groupBy({ by: ["regencyId", "intensity"], where: verified, _count: { _all: true } }),
    db.report.groupBy({ by: ["areaContext"], where: verified, _count: { _all: true }, orderBy: { _count: { areaContext: "desc" } } }),
    db.province.findMany({ select: { id: true, name: true } }),
  ]);

  const intensityBreakdown: Record<Intensity, number> = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  for (const r of provinceRows) {
    intensityBreakdown[r.intensity as Intensity] += r._count._all;
  }

  const byProvince = aggregate(provinceRows.map((r) => ({ key: r.provinceId, intensity: r.intensity, count: r._count._all })));
  const byRegency = aggregate(regencyRows.map((r) => ({ key: r.regencyId, intensity: r.intensity, count: r._count._all })));

  const provinceStats = provinces
    .map((p) => {
      const agg = byProvince.get(p.id);
      return {
        id: p.id,
        name: p.name,
        count: agg?.total ?? 0,
        dominantIntensity: agg ? dominantIntensity(agg.byIntensity) : null,
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const topRegencyIds = [...byRegency.entries()]
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 5);
  const regencies = await db.regency.findMany({
    where: { id: { in: topRegencyIds.map(([id]) => id) } },
    select: { id: true, name: true, province: { select: { name: true } } },
  });
  const topRegions = topRegencyIds.map(([id, agg], i) => {
    const r = regencies.find((x) => x.id === id)!;
    return {
      rank: i + 1,
      id,
      name: r.name,
      provinceName: r.province.name,
      count: agg.total,
      percentage: verifiedCount ? (agg.total / verifiedCount) * 100 : 0,
      dominantIntensity: dominantIntensity(agg.byIntensity),
    };
  });

  const activeProvinces = provinceStats.filter((p) => p.count > 0).length;

  return {
    period,
    overview: {
      verified: verifiedCount,
      activeProvinces,
      monitoredAreas: areas.length,
      highIntensity: highIntensityCount,
    },
    intensityBreakdown,
    topContexts: contextRows.map((c) => ({ context: c.areaContext, count: c._count._all })),
    provinces: provinceStats,
    topProvinces: provinceStats.filter((p) => p.count > 0).slice(0, 5),
    topRegions,
  };
}

export async function getProvinceDetail(provinceId: string, period: Period) {
  const verified: Prisma.ReportWhereInput = { ...periodWhere(period), status: "VERIFIED", provinceId };
  const [province, regencyRows, contextRows] = await Promise.all([
    db.province.findUnique({ where: { id: provinceId }, select: { id: true, name: true } }),
    db.report.groupBy({ by: ["regencyId", "intensity"], where: verified, _count: { _all: true } }),
    db.report.groupBy({ by: ["areaContext"], where: verified, _count: { _all: true }, orderBy: { _count: { areaContext: "desc" } } }),
  ]);
  if (!province) return null;

  const byRegency = aggregate(regencyRows.map((r) => ({ key: r.regencyId, intensity: r.intensity, count: r._count._all })));
  const names = await db.regency.findMany({ where: { id: { in: [...byRegency.keys()] } }, select: { id: true, name: true } });
  const regencies = [...byRegency.entries()]
    .map(([id, agg]) => ({
      id,
      name: names.find((n) => n.id === id)?.name ?? id,
      count: agg.total,
      dominantIntensity: dominantIntensity(agg.byIntensity),
    }))
    .sort((a, b) => b.count - a.count);

  const intensity: Record<Intensity, number> = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  for (const r of regencyRows) intensity[r.intensity as Intensity] += r._count._all;

  return {
    province,
    total: regencies.reduce((s, r) => s + r.count, 0),
    intensity,
    regencies,
    contexts: contextRows.map((c) => ({ context: c.areaContext, count: c._count._all })),
  };
}

export async function getAdminOverview() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const [pending, today, verified, rejected, total] = await Promise.all([
    db.report.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { createdAt: { gte: startOfToday } } }),
    db.report.count({ where: { status: "VERIFIED" } }),
    db.report.count({ where: { status: "REJECTED" } }),
    db.report.count(),
  ]);
  return { pending, today, verified, rejected, total };
}
