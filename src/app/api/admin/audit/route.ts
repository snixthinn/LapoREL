import { ok, route } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { listModerationAudit } from "@/lib/services/admin-ops";
import { requireAdmin } from "@/lib/session";
import { auditQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  await requireAdmin();
  const params = Object.fromEntries([...new URL(req.url).searchParams].filter(([, v]) => v !== ""));
  const parsed = auditQuerySchema.safeParse(params);
  if (!parsed.success) throw invalid("Filter log audit tidak valid.");
  return ok(await listModerationAudit(parsed.data));
});
