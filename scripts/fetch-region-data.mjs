// One-off: downloads administrative regions (emsifa/api-wilayah-indonesia) and
// province boundaries (ans-4175/peta-indonesia-geojson) into data/.
// Province codes follow Kemendagri codes. The GeoJSON uses legacy codes for Papua.
import { writeFileSync, mkdirSync } from "node:fs";

const API = "https://emsifa.github.io/api-wilayah-indonesia/api";
const GEO =
  "https://raw.githubusercontent.com/ans-4175/peta-indonesia-geojson/master/indonesia-prov.geojson";
const GEO_CODE_FIX = { 91: "94", 92: "91" }; // geojson Papua/Papua Barat -> Kemendagri

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
};

const pool = async (items, size, fn) => {
  const out = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  }
  return out;
};

const round = (c) => (typeof c[0] === "number" ? c.map((n) => Math.round(n * 1000) / 1000) : c.map(round));

mkdirSync("data", { recursive: true });

const provinces = await getJson(`${API}/provinces.json`);
const regencies = (
  await pool(provinces, 8, async (p) => (await getJson(`${API}/regencies/${p.id}.json`)).map((r) => ({ id: r.id, provinceId: p.id, name: r.name })))
).flat();
const districts = (
  await pool(regencies, 16, async (r) => (await getJson(`${API}/districts/${r.id}.json`)).map((d) => ({ id: d.id, regencyId: r.id, name: d.name })))
).flat();

writeFileSync("data/regions.json", JSON.stringify({ provinces, regencies, districts }));

const geo = await getJson(GEO);
const features = geo.features.map((f) => {
  const code = GEO_CODE_FIX[f.properties.kode] ?? String(f.properties.kode);
  return { type: "Feature", properties: { code }, geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) } };
});
const missing = provinces.filter((p) => !features.some((f) => f.properties.code === p.id));
if (missing.length) throw new Error("Provinces without geometry: " + missing.map((p) => p.name));
mkdirSync("public/geo", { recursive: true });
writeFileSync("public/geo/provinces.geojson", JSON.stringify({ type: "FeatureCollection", features }));
console.log(provinces.length, regencies.length, districts.length, features.length);
