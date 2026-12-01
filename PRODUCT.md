# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Public readers:** Citizens, researchers, and institutional stakeholders inspecting verified regional observation distributions, intensity breakdowns, and top-reporting areas on `/`.
- **Community observers:** Members of the public submitting structured field observation reports (optionally anonymously) via `/lapor`.
- **Administrators / moderators:** Seeded internal reviewers authenticating at `/admin/login` to inspect evidence and verify or reject pending submissions at `/admin`.

## Product Purpose

GovTaluak is a regional monitoring and community observation reporting system (`Pemantauan Wilayah · Indonesia`). It collects structured location-bound observations from the public, routes them through administrator moderation, and publishes aggregated statistics only for verified reports.

## Positioning

GovTaluak strictly separates raw submissions from public statistics: only `VERIFIED` reports appear on the public dashboard, accompanied by an explicit methodological guardrail (`"Jumlah laporan bukan prevalensi penggunaan."`). Reporter identities and uploaded evidence remain private to authenticated moderators.

## Operating Context

- **Public dashboard (`/`):** Period-filtered overview (`7d`, `30d`, `90d`, `365d`, `all`), province-level choropleth and sortable table fallback, province detail drill-down (intensity distribution, regency ranking, area contexts), and top-5 regency/city rankings.
- **Community reporting (`/lapor`):** Four-part guided submission covering Kemendagri region hierarchy (Province → Regency → District + location detail), observation intensity (`LOW` / `MEDIUM` / `HIGH`), area context, privacy-safe notes, optional evidence file (`JPG`, `PNG`, `PDF`), optional reporter name, and accuracy declaration, returning an idempotent report code (`GT-YYYYMMDD-XXXXXX`).
- **Admin moderation (`/admin`):** Queue tabs (`Menunggu`, `Terverifikasi`, `Ditolak`, `Semua`), keyword/province filtering, evidence inspection, and irreversible `VERIFY` or `REJECT` actions (with mandatory rejection reason) recorded in an audit log.

## Capabilities and Constraints

- **Geographic coverage:** 34 Indonesian provinces with Kemendagri province/regency/district codes (`data/regions.json`) and province-level GeoJSON boundaries (`public/geo/provinces.geojson`); newer Papua provinces are not included. Map granularity is province-level, with regency/district detail in panels and tables.
- **Observation taxonomy:** Intensity tiers (`LOW`: 1–2 people, `MEDIUM`: 3–5 people, `HIGH`: >5 people) and area contexts (`Sekolah`, `Kampus`, `Tempat Umum`, `Transportasi Umum`, `Pusat Perbelanjaan`, `Permukiman`, `Lainnya`).
- **Privacy & evidence rules:** Reporter name is optional and never exposed publicly; observation notes prohibit personal names, faces, or identifying details. Evidence uploads are limited to `JPG`, `PNG`, and `PDF` up to 5 MB, stored outside web-served paths (`storage/evidence`), and served only through authenticated admin endpoints.
- **Access control & integrity:** Administrator accounts are seeded only (no public registration); submissions use idempotency keys (`submissionKey`) and in-memory rate limiting.
- **Language:** Indonesian (`id`).

## Brand Commitments

- **Official name:** GovTaluak.
- **Voice & terminology:** Formal institutional Indonesian using general regional observation wording (`observasi masyarakat`, `intensitas penggunaan yang teramati`, `"Jumlah laporan bukan prevalensi penggunaan."`). External draft names (`LapOREL`) and narrower subject labels from reference mockups are not part of GovTaluak's product identity.

## Evidence on Hand

- Working Next.js 15 application with Prisma/SQLite data layer (`prisma/schema.prisma`), Kemendagri region dataset (`data/regions.json`), province boundary polygons (`public/geo/provinces.geojson`), and unit tests (`tests/unit.test.ts`).
- Sample uploaded evidence fixtures under `storage/evidence/`.
- Public statistics on `/` reflect live database records rather than static marketing numbers.

## Product Principles

1. **Verification before publication:** Unverified and rejected reports never enter public maps, counts, or rankings.
2. **Honest data framing:** Present verified report volume transparently without implying population-wide prevalence.
3. **Privacy by default:** Keep reporter attribution optional, omit personal identifiers from public views, and isolate uploaded evidence to moderators.
4. **Accountable moderation:** Enforce deliberate confirmation, mandatory rejection reasons, and an immutable moderation history.
5. **Accessible civic participation:** Make reporting, spatial exploration, and moderation reliable across desktop and mobile web browsers.

## Accessibility & Inclusion

- **Standard:** WCAG 2.2 AA across desktop and mobile web browsers (`lang="id"`).
- **Functional commitments:** Color is never the sole carrier of status or intensity; interactive maps pair with keyboard-accessible province selectors and sortable data tables; forms provide labels, hints, inline errors, and focusable error summaries; motion respects `prefers-reduced-motion`.
