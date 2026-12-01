import { ok, route } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { createAdminUser, listAdminUsers } from "@/lib/services/admin-ops";
import { requireAdmin } from "@/lib/session";
import { createAdminSchema, fieldErrors } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const current = await requireAdmin();
  const users = await listAdminUsers();
  return ok({ currentAdminId: current.id, users });
});

export const POST = route(async (req) => {
  await requireAdmin();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw invalid("Payload JSON tidak valid.");
  }
  const parsed = createAdminSchema.safeParse(body);
  if (!parsed.success) throw invalid("Data administrator tidak valid.", fieldErrors(parsed.error));
  const user = await createAdminUser(parsed.data);
  return ok({ user }, 201);
});
