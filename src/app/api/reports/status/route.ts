import { route, ok } from "@/lib/api";
import { invalid } from "@/lib/errors";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { lookupReportStatus } from "@/lib/services/reports";
import { fieldErrors, reportStatusLookupSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const POST = route(async (req) => {
  const ip = clientIp(req);
  rateLimit(`status-ip:${ip}`, 25, 15 * 60 * 1000);

  const body = await req.json().catch(() => null);
  const parsed = reportStatusLookupSchema.safeParse(body);
  if (!parsed.success) {
    throw invalid("Masukkan ID laporan dan kode akses pelacakan yang valid.", fieldErrors(parsed.error));
  }

  rateLimit(`status-code:${parsed.data.code}`, 10, 15 * 60 * 1000);

  return ok(await lookupReportStatus(parsed.data.code, parsed.data.accessCode));
});
