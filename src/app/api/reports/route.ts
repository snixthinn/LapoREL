import { route, ok } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { invalid } from "@/lib/errors";
import { fieldErrors, reportInputSchema } from "@/lib/validation";
import { createReport } from "@/lib/services/reports";

export const POST = route(async (req) => {
  rateLimit(`submit:${clientIp(req)}`, 10, 60 * 60 * 1000);

  const form = await req.formData().catch(() => null);
  if (!form) throw invalid("Format permintaan tidak valid.");

  const parsed = reportInputSchema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  const evidence = form.get("evidence");
  const file = evidence instanceof File && evidence.size > 0 ? evidence : null;

  if (!parsed.success || !file) {
    const fields = parsed.success ? {} : fieldErrors(parsed.error);
    if (!file) fields.evidence = "Foto atau berkas bukti wajib diunggah.";
    throw invalid("Data laporan belum lengkap atau tidak valid.", fields);
  }

  const result = await createReport(parsed.data, file);
  return ok(
    { code: result.code, trackingToken: result.trackingToken, status: "PENDING" },
    result.duplicate ? 200 : 201,
  );
});
