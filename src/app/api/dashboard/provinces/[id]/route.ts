import { route, ok } from "@/lib/api";
import { dashboardQuerySchema } from "@/lib/validation";
import { invalid, notFound } from "@/lib/errors";
import { getProvinceDetail } from "@/lib/services/stats";

export const dynamic = "force-dynamic";

export const GET = route<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  const parsed = dashboardQuerySchema.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) throw invalid("Periode tidak valid.");
  const detail = await getProvinceDetail(id, parsed.data.period);
  if (!detail) throw notFound("Provinsi");
  return ok(detail);
});
