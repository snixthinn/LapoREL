import { ok, route } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { getPublicAnalytics } from "@/lib/services/stats";
import { dashboardQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const parsed = dashboardQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw invalid("Periode tidak valid.");
  return ok(await getPublicAnalytics(parsed.data.period));
});
