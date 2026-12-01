import { route, ok } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { listRegencies } from "@/lib/services/regions";

export const GET = route(async (req) => {
  const provinceId = new URL(req.url).searchParams.get("provinceId");
  if (!provinceId) throw invalid("provinceId wajib diisi.");
  return ok(await listRegencies(provinceId));
});
