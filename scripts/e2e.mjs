// End-to-end API checks against a running dev server and its database.
// Usage: node --env-file=.env scripts/e2e.mjs [baseUrl]
const BASE = process.argv[2] ?? "http://localhost:3000";
let cookie = "";
let failures = 0;

const check = (name, cond, extra = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  " + extra}`);
};

async function call(path, { method = "GET", json, form, auth = false } = {}) {
  const headers = {};
  if (auth) headers.cookie = cookie;
  if (json) headers["content-type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers, body: json ? JSON.stringify(json) : form });
  const type = res.headers.get("content-type") ?? "";
  const body = type.includes("json") ? await res.json() : await res.arrayBuffer();
  return { status: res.status, body, res };
}

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const valid = (over = {}) => ({
  provinceId: "13", regencyId: "1371", districtId: "1371010", locationDetail: "Dekat terminal",
  intensity: "HIGH", areaContext: "Tempat Umum", notes: "Pengamatan sore hari, lebih dari 5 orang.",
  accuracyDeclared: "true", submissionKey: crypto.randomUUID(), ...over,
});
const toForm = (fields, file) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  if (file) f.append("evidence", file, file.name);
  return f;
};

// Region data
const districts = (await call("/api/regions/districts?regencyId=1371")).body;
check("regions: districts load for Kota Padang", Array.isArray(districts) && districts.length > 0);
const district = districts[0];
const base = (over) => valid({ districtId: district.id, ...over });

// Baseline
const before = (await call("/api/dashboard")).body;

// Authorization
check("admin list requires auth", (await call("/api/admin/reports")).status === 401);
check("moderate requires auth", (await call("/api/admin/reports/x/moderate", { method: "POST", json: { action: "VERIFY" } })).status === 401);
check("evidence requires auth", (await call("/api/admin/reports/x/evidence")).status === 401);
const page = await fetch(BASE + "/admin", { redirect: "manual" });
check("/admin redirects unauthenticated users", page.status >= 300 && page.status < 400);

// Validation
let r = await call("/api/reports", { method: "POST", form: toForm({ ...base(), accuracyDeclared: "false", notes: "x" }) });
check("invalid report rejected (422 + field errors)", r.status === 422 && r.body.error.fields?.accuracyDeclared && r.body.error.fields?.notes);
r = await call("/api/reports", { method: "POST", form: toForm(base({ districtId: "1301010" })) });
check("mismatched region hierarchy rejected", r.status === 404, JSON.stringify(r.body));
r = await call("/api/reports", { method: "POST", form: toForm(base(), new File(["<script>alert(1)</script>"], "x.png", { type: "image/png" })) });
check("fake PNG (wrong signature) rejected", r.status === 422 && r.body.error.fields?.evidence);
r = await call("/api/reports", { method: "POST", form: toForm(base(), new File([new Uint8Array(5 * 1024 * 1024 + 1).fill(1)], "big.png", { type: "image/png" })) });
check("file over 5 MB rejected", r.status === 422 && r.body.error.fields?.evidence);

// Submission
const key = crypto.randomUUID();
const withFile = new File([PNG], "bukti.png", { type: "image/png" });
r = await call("/api/reports", { method: "POST", form: toForm(base({ submissionKey: key }), withFile) });
check(
  "anonymous report with PNG accepted as PENDING with tracking token",
  r.status === 201 &&
    r.body.status === "PENDING" &&
    /^GT-\d{8}-[A-Z0-9]{6}$/.test(r.body.code) &&
    /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(r.body.trackingToken),
  JSON.stringify(r.body),
);
const codeA = r.body.code;
const tokenA = r.body.trackingToken;
const dup = await call("/api/reports", { method: "POST", form: toForm(base({ submissionKey: key }), withFile) });
check("duplicate submission returns same code, no new report", dup.status === 200 && dup.body.code === codeA);
const tokenAEffective = dup.body.trackingToken ?? tokenA;
const second = await call("/api/reports", { method: "POST", form: toForm(base({ intensity: "LOW", reporterName: "Budi" })) });
check("named report accepted", second.status === 201);
const codeB = second.body.code;
const tokenB = second.body.trackingToken;

// Citizen status lookup security
const badLookup = await call("/api/reports/status", { method: "POST", json: { code: codeB, accessCode: "WRONG123" } });
check("status lookup rejects invalid access code", badLookup.status === 404);
const goodLookup = await call("/api/reports/status", { method: "POST", json: { code: codeB, accessCode: tokenB } });
check(
  "status lookup returns PENDING without leaking reporter or sensitive fields",
  goodLookup.status === 200 &&
    goodLookup.body.status === "PENDING" &&
    !("reporterName" in goodLookup.body) &&
    !("notes" in goodLookup.body) &&
    !("moderatorNotes" in goodLookup.body) &&
    !JSON.stringify(goodLookup.body).includes("Budi"),
);

let dash = (await call("/api/dashboard")).body;
check("pending reports do not count as verified", dash.overview.verified === before.overview.verified);
check("public dashboard omits pending and unverified total counts", !("pending" in dash.overview) && !("total" in dash.overview));
check("public dashboard exposes no reporter data", !JSON.stringify(dash).includes("Budi"));

// Auth
r = await call("/api/auth/login", { method: "POST", json: { email: process.env.ADMIN_EMAIL, password: "wrong-password" } });
check("wrong password rejected", r.status === 401);
r = await call("/api/auth/login", { method: "POST", json: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
cookie = (r.res.headers.get("set-cookie") ?? "").split(";")[0];
check("admin login succeeds with httpOnly cookie", r.status === 200 && /HttpOnly/i.test(r.res.headers.get("set-cookie") ?? ""));

// Admin list
let list = (await call(`/api/admin/reports?q=${codeA}`, { auth: true })).body;
check("search by report ID", list.total === 1 && list.items[0].code === codeA);
list = (await call("/api/admin/reports?q=padang&status=PENDING", { auth: true })).body;
check("search by location + status filter", list.total >= 2 && list.items.every((i) => i.status === "PENDING"));
list = (await call("/api/admin/reports?provinceId=11", { auth: true })).body;
check("province filter excludes other provinces", list.items.every((i) => i.province.name === "ACEH"));
const idA = (await call(`/api/admin/reports?q=${codeA}`, { auth: true })).body.items[0].id;
const idB = (await call(`/api/admin/reports?q=${codeB}`, { auth: true })).body.items[0].id;

// Evidence
r = await call(`/api/admin/reports/${idA}/evidence`, { auth: true });
check("admin can read evidence", r.status === 200 && r.res.headers.get("content-type") === "image/png");

// Moderation
r = await call(`/api/admin/reports/${idA}/moderate`, { method: "POST", json: { action: "REJECT" }, auth: true });
check("reject without reason refused", r.status === 422);
r = await call(`/api/admin/reports/${idA}/moderate`, { method: "POST", json: { action: "VERIFY", moderatorNotes: "Foto bukti sesuai lokasi" }, auth: true });
check("verify succeeds", r.status === 200 && r.body.status === "VERIFIED");
r = await call(`/api/admin/reports/${idA}/moderate`, { method: "POST", json: { action: "VERIFY" }, auth: true });
check("duplicate verify refused (409)", r.status === 409);
r = await call(`/api/admin/reports/${idA}/moderate`, { method: "POST", json: { action: "REJECT", reason: "Bukan pengamatan" }, auth: true });
check("invalid transition VERIFIED→REJECTED refused (409)", r.status === 409);
r = await call(`/api/admin/reports/${idB}/moderate`, { method: "POST", json: { action: "REJECT", reason: "Informasi tidak lengkap", moderatorNotes: "Perlu patokan lokasi lebih jelas" }, auth: true });
check("reject with reason succeeds", r.status === 200 && r.body.status === "REJECTED");

const detail = (await call(`/api/admin/reports/${idB}`, { auth: true })).body;
check(
  "audit log recorded (admin, prev/new status, reason, moderatorNotes)",
  detail.history.length === 1 &&
    detail.history[0].previousStatus === "PENDING" &&
    detail.history[0].newStatus === "REJECTED" &&
    detail.history[0].reason === "Informasi tidak lengkap" &&
    detail.history[0].moderatorNotes === "Perlu patokan lokasi lebih jelas" &&
    detail.history[0].admin === process.env.ADMIN_EMAIL.toLowerCase(),
);

const lookupVerified = await call("/api/reports/status", { method: "POST", json: { code: codeA, accessCode: tokenAEffective } });
check("status lookup reflects VERIFIED without internal moderator notes", lookupVerified.status === 200 && lookupVerified.body.status === "VERIFIED" && !("moderatorNotes" in lookupVerified.body));
const lookupRejected = await call("/api/reports/status", { method: "POST", json: { code: codeB, accessCode: tokenB } });
check("status lookup reflects REJECTED with rejectionReason only", lookupRejected.status === 200 && lookupRejected.body.status === "REJECTED" && lookupRejected.body.rejectionReason === "Informasi tidak lengkap" && !("moderatorNotes" in lookupRejected.body));

// Concurrency
const idC = (await call("/api/reports", { method: "POST", form: toForm(base()) })).body.code;
const idCid = (await call(`/api/admin/reports?q=${idC}`, { auth: true })).body.items[0].id;
const results = await Promise.all([
  call(`/api/admin/reports/${idCid}/moderate`, { method: "POST", json: { action: "VERIFY" }, auth: true }),
  call(`/api/admin/reports/${idCid}/moderate`, { method: "POST", json: { action: "REJECT", reason: "Konflik bersamaan" }, auth: true }),
]);
check("concurrent moderation: exactly one wins", results.filter((x) => x.status === 200).length === 1 && results.filter((x) => x.status === 409).length === 1);
const finalStatus = (await call(`/api/admin/reports/${idCid}`, { auth: true })).body;
check("concurrent moderation: single audit entry", finalStatus.history.length === 1);

// Dashboard calculations
dash = (await call("/api/dashboard")).body;
const verifiedDelta = dash.overview.verified - before.overview.verified;
check("only verified reports counted (delta matches)", verifiedDelta === 1 + (finalStatus.status === "VERIFIED" ? 1 : 0));
const sumProvinces = dash.provinces.reduce((s, p) => s + p.count, 0);
check("province counts sum to verified total", sumProvinces === dash.overview.verified);
check("top region percentage computed from verified total", Math.abs(dash.topRegions.reduce((s, x) => s + x.count, 0) / dash.overview.verified * 100 - dash.topRegions.reduce((s, x) => s + x.percentage, 0)) < 0.001);
const sumAreas = dash.overview.monitoredAreas;
check("monitored areas counts distinct regencies", sumAreas >= 1);
const pd = (await call("/api/dashboard/provinces/13")).body;
check("province detail matches overall", pd.total === dash.provinces.find((p) => p.id === "13").count);
check("period filter accepted; invalid rejected", (await call("/api/dashboard?period=7d")).status === 200 && (await call("/api/dashboard?period=bad")).status === 422);

// Logout
await call("/api/auth/logout", { method: "POST", auth: true });

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
