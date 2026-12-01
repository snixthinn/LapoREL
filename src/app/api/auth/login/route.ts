import bcrypt from "bcryptjs";
import { route, ok } from "@/lib/api";
import { db } from "@/lib/db";
import { AppError, invalid } from "@/lib/errors";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { fieldErrors, loginSchema } from "@/lib/validation";

// Compared against when the account does not exist, to keep response timing similar.
const DUMMY_HASH = bcrypt.hashSync("govtaluak-timing-equalizer", 12);

export const POST = route(async (req) => {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) throw invalid("Data masuk tidak valid.", fieldErrors(parsed.error));

  const email = parsed.data.email.toLowerCase();
  const key = `login:${clientIp(req)}:${email}`;
  rateLimit(key, 5, 15 * 60 * 1000);

  const user = await db.user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid || user.role !== "ADMIN") {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
  }

  resetRateLimit(key);
  await createSession(user.id);
  return ok({ ok: true });
});
