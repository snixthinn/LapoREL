import { route, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { adminListQuerySchema } from "@/lib/validation";
import { invalid } from "@/lib/errors";
import { listAdminReports } from "@/lib/services/reports";
import { getAdminOverview } from "@/lib/services/stats";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const parsed = adminListQuerySchema.safeParse(params);
  if (!parsed.success) throw invalid("Filter tidak valid.");
  const [list, overview] = await Promise.all([listAdminReports(parsed.data), getAdminOverview()]);
  return ok({ ...list, overview });
});
