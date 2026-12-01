import { route, ok } from "@/lib/api";
import { dashboardQuerySchema } from "@/lib/validation";
import { invalid } from "@/lib/errors";
import { getPublicDashboard } from "@/lib/services/stats";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const parsed = dashboardQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw invalid("Periode tidak valid.");
  return ok(await getPublicDashboard(parsed.data.period));
});
