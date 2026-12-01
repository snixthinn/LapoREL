import { z } from "zod";
import { AREA_CONTEXTS, INTENSITIES, PERIODS, STATUSES } from "@/lib/constants";

const text = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} wajib diisi.` })
    .trim()
    .min(min, `${label} minimal ${min} karakter.`)
    .max(max, `${label} maksimal ${max} karakter.`);

export const reportInputSchema = z.object({
  provinceId: z.string().min(1, "Provinsi wajib dipilih."),
  regencyId: z.string().min(1, "Kabupaten/Kota wajib dipilih."),
  districtId: z.string().min(1, "Kecamatan wajib dipilih."),
  locationDetail: text(5, 200, "Detail lokasi"),
  intensity: z.enum(INTENSITIES, { error: "Pilih intensitas pengamatan." }),
  areaContext: z.enum(AREA_CONTEXTS, { error: "Pilih konteks area." }),
  notes: text(10, 1000, "Catatan pengamatan"),
  reporterName: z
    .string()
    .trim()
    .max(80, "Nama pelapor maksimal 80 karakter.")
    .optional()
    .transform((v) => (v ? v : undefined)),
  accuracyDeclared: z.literal("true", { error: "Pernyataan kebenaran wajib disetujui." }),
  submissionKey: z.string().uuid("Kunci pengiriman tidak valid."),
});

export type ReportInput = z.infer<typeof reportInputSchema>;

export const moderationSchema = z
  .object({
    action: z.enum(["VERIFY", "REJECT"]),
    reason: z.string().trim().max(500, "Alasan maksimal 500 karakter.").optional(),
    moderatorNotes: z
      .string()
      .trim()
      .max(1000, "Catatan moderator maksimal 1000 karakter.")
      .optional()
      .transform((v) => (v ? v : undefined)),
  })
  .superRefine((v, ctx) => {
    if (v.action === "REJECT" && (!v.reason || v.reason.length < 5)) {
      ctx.addIssue({ code: "custom", path: ["reason"], message: "Alasan penolakan wajib diisi (minimal 5 karakter)." });
    }
  });

export const reportStatusLookupSchema = z.object({
  code: z
    .string({ error: "ID laporan wajib diisi." })
    .trim()
    .toUpperCase()
    .regex(/^GT-\d{8}-[A-Z0-9]{6}$/, "Format ID laporan tidak valid (contoh: GT-20261201-A3F9K2)."),
  accessCode: z
    .string({ error: "Kode akses pelacakan wajib diisi." })
    .trim()
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ""))
    .refine((v) => v.length >= 8, "Kode akses pelacakan harus 8 karakter."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const adminListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  provinceId: z.string().optional(),
  status: z.enum(STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const dashboardQuerySchema = z.object({
  period: z.enum(PERIODS).default("all"),
});

/** Converts zod issues to a { field: message } map (first message per field). */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
