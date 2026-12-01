# GovTaluak

Sistem informasi pemantauan wilayah dan pelaporan observasi masyarakat. Three modules: public dashboard, community reporting, administrator moderation.

## Stack and why

| Layer | Choice | Reason |
|---|---|---|
| App | Next.js 15 (App Router) + TypeScript | One deployable for UI and API; type safety end to end |
| DB | Prisma + SQLite (dev) | No PostgreSQL/Docker was available on the dev machine. Production: change `provider` to `postgresql` in `prisma/schema.prisma` and create a fresh migration |
| Auth | bcrypt + signed JWT in an httpOnly cookie, re-checked against the DB on every privileged call | No third-party auth dependency; admins are seeded, never self-registered |
| Map | Leaflet + province GeoJSON | Real boundaries (`public/geo/provinces.geojson`), no tile server needed |
| Validation | zod | Same rules on every API entry point |

## Setup

```bash
npm install
cp .env.example .env     # set SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD (>= 10 chars)
npx prisma db push
npm run db:seed          # loads regions + creates the first admin
npm run dev
```

## Structure

- `src/lib/services/` — data access and business rules (`reports`, `moderation`, `stats`, `regions`). `stats.ts` is the single source of truth for all public numbers (VERIFIED only).
- `src/app/api/` — thin route handlers wrapped by `route()` for centralized error handling.
- `src/components/` — UI by module, shared primitives in `ui/`.
- `src/app/globals.css` — design tokens and components.
- `data/regions.json` — provinces/regencies/districts from emsifa/api-wilayah-indonesia (Kemendagri codes). Regenerate with `node scripts/fetch-region-data.mjs`.

## Tests

```bash
npm test                                       # unit tests
node --env-file=.env scripts/e2e.mjs           # API end-to-end against the running dev server (writes test reports into the DB)
```

## Known limitations

- Region dataset and province boundaries have 34 provinces; newer Papua provinces are not included.
- Map granularity is province-level; regency/district detail is shown in the side panel.
- Rate limiting is in-memory (single instance). Use a shared store if scaled out.
- Evidence is stored on local disk (`storage/evidence`, not web-served). Use object storage in production; no malware scanning is implemented.
- Admin search is case-insensitive on SQLite; on PostgreSQL add `mode: "insensitive"` in `listAdminReports`.
- Area-context categories are a placeholder set in `src/lib/constants.ts` pending confirmation.
- No admin user management UI; additional admins are created by seed script only.
