import { route, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/session";
import { fieldErrors, moderationSchema } from "@/lib/validation";
import { invalid } from "@/lib/errors";
import { moderateReport } from "@/lib/services/moderation";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const parsed = moderationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) throw invalid("Permintaan moderasi tidak valid.", fieldErrors(parsed.error));
  return ok(await moderateReport({ reportId: id, adminId: admin.id, ...parsed.data }));
});
