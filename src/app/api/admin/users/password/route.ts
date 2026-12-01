import { ok, route } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { changeAdminPassword } from "@/lib/services/admin-ops";
import { requireAdmin } from "@/lib/session";
import { changePasswordSchema, fieldErrors } from "@/lib/validation";

export const PATCH = route(async (req) => {
  const admin = await requireAdmin();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw invalid("Payload JSON tidak valid.");
  }
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) throw invalid("Perubahan kata sandi tidak valid.", fieldErrors(parsed.error));
  return ok(await changeAdminPassword({ adminId: admin.id, ...parsed.data }));
});
