import { db } from "@/lib/db";
import { notFound } from "@/lib/errors";

export async function listProvinces() {
  return db.province.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
}

export async function listRegencies(provinceId: string) {
  return db.regency.findMany({ where: { provinceId }, select: { id: true, name: true }, orderBy: { name: "asc" } });
}

export async function listDistricts(regencyId: string) {
  return db.district.findMany({ where: { regencyId }, select: { id: true, name: true }, orderBy: { name: "asc" } });
}

/** Throws unless the district belongs to the regency, which belongs to the province. */
export async function assertRegionHierarchy(provinceId: string, regencyId: string, districtId: string) {
  const district = await db.district.findUnique({
    where: { id: districtId },
    select: { regencyId: true, regency: { select: { provinceId: true } } },
  });
  if (!district || district.regencyId !== regencyId || district.regency.provinceId !== provinceId) {
    throw notFound("Kombinasi provinsi, kabupaten/kota, dan kecamatan");
  }
}
