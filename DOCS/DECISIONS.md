# Decisions — NLEM 2022 Essential Medicines API

## D-LIC — Licence, Gazette Basis & Scope Boundary (2026-12-06)

- **Decision:** **`go`** — Official National List of Essential Medicines 2022 Schedule I PDF hosted on `https://www.nppa.gov.in/en/nlem2022` (`S.O. 5249(E)`, Gazette of India Extraordinary Part II Sec. 3(ii), 11 November 2022) under `https://www.nppa.gov.in/en/copyrightpolicy` + Copyright Act 1957 `s.52(1)(q)(i)`.

### 1. Licence Clause (`https://www.nppa.gov.in/en/copyrightpolicy`, HTTP `200`, verified 2026-12-06)
> "Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission. This is subject to the material being reproduced accurately and not being used in a derogatory manner or in a misleading context. Where the material is being published or issued to others, the source must be prominently acknowledged."

### 2. Duplication & `dedupe-gate` Owner Confirmation (2026-12-06)
- `public-apis`, `npm` (`nlem`), `PyPI` (`nlem` `404`): `0` matches; Apify `india-medicine-facts` is paid/keyed.
- `dedupe-gate` returned `ask-user` (`nppa-ceiling-prices` `0.82` vs `none` `0.18`).
- **Owner confirmation (`2026-12-06`):** `"Build Phase 7 as a separate API (approve standalone NLEM 2022 scope)"` — keeping `india-nppa-api` (267 ceiling-priced DPCO drugs in 5 categories) and `india-nlem-2022-api` (~384+ essential medicines across 27+ sections & `P`/`S`/`T` healthcare tiers, zero prices) completely distinct.

## D-DESIGN — Endpoints, Storage & Portal (2026-12-06 — Owner Approved)

- **Approval state:** Approved as standalone Phase 7 scope by owner on `2026-12-06`.

### Endpoints (`/v1`, CORS `*`, envelope `{ status, count, meta, data }`)

| Method & Path | Params | Behavior |
|---|---|---|
| `GET /health` | — | Health check |
| `GET /v1/medicines` | `q`, `section`, `level` (`P` \| `S` \| `T`), `dosage`, `limit` (default `20`, max `100`), `offset` | Filter & search NLEM 2022 Schedule I medicines (`400` on invalid `level` or `limit > 100`) |
| `GET /v1/medicines/:serial` | `:serial` (e.g. `1.1.1`, `23.2.2.2`) | Exact Schedule I serial lookup (`404` if unknown) |
| `GET /v1/sections` | — | Distinct therapeutic sections (`1`–`29`) with medicine counts & subsections |
| `GET /v1/meta` | — | Schedule metadata, Gazette `S.O. 5249(E)` reference, counts |

### Storage, Attribution & Portal
- **Storage:** Committed JSON (`data/medicines.json`, `data/sections.json`, `data/meta.json`; `< 1 MB`, D5).
- **Attribution:** `"Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice."`
- **Portal pages (`CONVENTIONS.md`):** `/`, `/docs`, `/playground`, `/guides`, `/status`, `/about`.
