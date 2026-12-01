import { route, ok } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { listDistricts } from "@/lib/services/regions";

export const GET = route(async (req) => {
  const regencyId = new URL(req.url).searchParams.get("regencyId");
  if (!regencyId) throw invalid("regencyId wajib diisi.");
  return ok(await listDistricts(regencyId));
});
