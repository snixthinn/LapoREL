import { describe, expect, it } from "vitest";
import { dominantIntensity } from "@/lib/services/stats";
import { buildMapBins, colorFor, MAP_COLORS } from "@/components/dashboard/types";
import { detectFileType } from "@/lib/evidence";
import { generateTrackingToken, hashTrackingToken, normalizeTrackingToken, verifyTrackingToken } from "@/lib/tracking";
import { moderationSchema, reportInputSchema, reportStatusLookupSchema } from "@/lib/validation";

describe("dominantIntensity", () => {
  it("returns null with no reports", () => expect(dominantIntensity({})).toBeNull());
  it("picks the most frequent level", () => expect(dominantIntensity({ LOW: 5, MEDIUM: 2, HIGH: 1 })).toBe("LOW"));
  it("resolves ties toward higher intensity", () => expect(dominantIntensity({ LOW: 2, HIGH: 2 })).toBe("HIGH"));
});

describe("map bins", () => {
  it("has only the empty class when max is 0", () => expect(buildMapBins(0)).toHaveLength(1));
  it("covers every count from 1..max exactly once", () => {
    for (const max of [1, 2, 3, 7, 40]) {
      const bins = buildMapBins(max);
      for (let c = 1; c <= max; c++) expect(bins.filter((b) => c >= b.min && c <= b.max)).toHaveLength(1);
    }
  });
  it("colors zero as the empty class", () => expect(colorFor(0, buildMapBins(10))).toBe(buildMapBins(10)[0].color));
  it("maps 1-3 Cream, 4-5 Kuning, 6-7 Oren, and 8-9 Merah", () => {
    const bins = buildMapBins(9);
    expect(colorFor(1, bins)).toBe(MAP_COLORS[1]);
    expect(colorFor(3, bins)).toBe(MAP_COLORS[1]);
    expect(colorFor(4, bins)).toBe(MAP_COLORS[2]);
    expect(colorFor(5, bins)).toBe(MAP_COLORS[2]);
    expect(colorFor(6, bins)).toBe(MAP_COLORS[3]);
    expect(colorFor(7, bins)).toBe(MAP_COLORS[3]);
    expect(colorFor(8, bins)).toBe(MAP_COLORS[4]);
    expect(colorFor(9, bins)).toBe(MAP_COLORS[4]);
  });
});

describe("detectFileType", () => {
  it("detects PNG, JPEG, PDF by signature", () => {
    expect(detectFileType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.mime).toBe("image/png");
    expect(detectFileType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe("image/jpeg");
    expect(detectFileType(new TextEncoder().encode("%PDF-1.7"))?.mime).toBe("application/pdf");
  });
  it("rejects other content", () => expect(detectFileType(new TextEncoder().encode("<script>"))).toBeNull());
});

describe("validation", () => {
  const valid = {
    provinceId: "13", regencyId: "1371", districtId: "1371010", locationDetail: "Dekat terminal",
    intensity: "LOW", areaContext: "Sekolah", notes: "Pengamatan sore hari, sekitar 2 orang.",
    accuracyDeclared: "true", submissionKey: crypto.randomUUID(),
  };
  it("accepts a valid anonymous report", () => expect(reportInputSchema.safeParse(valid).success).toBe(true));
  it("requires the accuracy declaration", () =>
    expect(reportInputSchema.safeParse({ ...valid, accuracyDeclared: "false" }).success).toBe(false));
  it("rejects unknown intensity or context", () => {
    expect(reportInputSchema.safeParse({ ...valid, intensity: "EXTREME" }).success).toBe(false);
    expect(reportInputSchema.safeParse({ ...valid, areaContext: "Mars" }).success).toBe(false);
  });
  it("requires a reason to reject", () => {
    expect(moderationSchema.safeParse({ action: "REJECT" }).success).toBe(false);
    expect(moderationSchema.safeParse({ action: "REJECT", reason: "Tidak sesuai" }).success).toBe(true);
    expect(moderationSchema.safeParse({ action: "VERIFY", moderatorNotes: "Bukti foto jelas." }).success).toBe(true);
    expect(moderationSchema.safeParse({ action: "VERIFY", moderatorNotes: "x".repeat(1001) }).success).toBe(false);
  });
  it("validates report status lookup inputs", () => {
    expect(reportStatusLookupSchema.safeParse({ code: "gt-20261201-ab12cd", accessCode: "ab12-cd34" }).success).toBe(true);
    expect(reportStatusLookupSchema.safeParse({ code: "BAD", accessCode: "ab12cd34" }).success).toBe(false);
    expect(reportStatusLookupSchema.safeParse({ code: "GT-20261201-AB12CD", accessCode: "123" }).success).toBe(false);
  });
});

describe("tracking token", () => {
  it("generates formatted tokens and verifies regardless of hyphens or case", () => {
    const token = generateTrackingToken();
    expect(token).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const hash = hashTrackingToken(token);
    expect(hash).toHaveLength(64);
    expect(verifyTrackingToken(token, hash)).toBe(true);
    expect(verifyTrackingToken(normalizeTrackingToken(token).toLowerCase(), hash)).toBe(true);
    expect(verifyTrackingToken("ZZZZ-ZZZZ", hash)).toBe(false);
    expect(verifyTrackingToken(token, null)).toBe(false);
  });
});
