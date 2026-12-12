# NLEM 2022 Essential Medicines API

Keyless JSON REST API indexing all 463 Schedule I medicines across 29 therapeutic sections and P/S/T healthcare levels from India's National List of Essential Medicines 2022 (`S.O. 5249(E)`). Separate from `india-nppa-api` (DPCO ceiling prices in Rs).

## Endpoints

- `GET /health` — operational readiness, medicine/section counts, and endpoint list (`no-store`)
- `GET /v1/medicines` — filter medicines (`q`, `section`, `level` `P|S|T`, `dosage`, `limit` default `20` max `100`, `offset`)
- `GET /v1/medicines/:serial` — single Schedule I entry lookup by serial number (for example `1.1.1`, `1.1.3`, `25.1.5`)
- `GET /v1/sections` — all 29 therapeutic sections sorted numerically with medicine counts
- `GET /v1/meta` — Gazette `S.O. 5249(E)` metadata, healthcare level legend, and reference disclaimer

## Attribution

Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice.

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-nlem-2022-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [23 more on the About page](https://india-nlem-2022-api.vercel.app/about#more-apis).
<!-- identity:end -->
