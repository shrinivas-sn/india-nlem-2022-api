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

## D-AUDIT — Production Readiness & Non-Fixture Spot-Checks (2026-12-06)

- **Decision:** **`prod-audit-passed`**
- **Automated Verification (`SITE_URL=https://india-nlem-2022-api.vercel.app`):**
  - `npm run verify` exited `0` (7 ingest + backend tests, SSR test, Vite client+SSR build + prerender of 7 routes + `404.html`, dist test, and `verify-seo` `0 errors, 0 warnings`).
  - `real-data-gate.js` returned `PASS (0 finding(s))`.
  - `manifest.js validate` exited `0`; `sync-identity.js --check` returned `OK 1 projects`.
- **Non-Fixture Side-by-Side Spot-Checks vs Live NPPA `nlem-2022pdf-0cd1d2b28855bf30128875ab19fc5304.pdf` (`S.O. 5249(E)`, 2,503,423 bytes):**
  1. `2.1.3` **Ibuprofen** (`has_footnote: true`): `levels: ["P", "S", "T"]`, `dosage_forms: ["Tablet 200 mg", "Tablet 400 mg", "Oral liquid 100 mg/5 mL (p)"]`, full Section `2` title (`"Analgesics, Antipyretics, Non-steroidal Anti-inflammatory Drugs (NSAIDs), Medicines used to treat Gout and Disease Modifying Agents used in Rheumatoid Disorders"`), Subsection `2.1` — exact match.
  2. `5.1.1` **Carbamazepine** (`has_footnote: true`): `levels: ["P", "S", "T"]`, `dosage_forms: ["Tablet 100 mg", "Tablet 200 mg", "Tablet 400 mg", "Modified Release –", "Tablet 200 mg", "Tablet 400 mg", "Oral liquid 100 mg/5 mL (p)"]`, Section `5`, Subsection `5.1` — exact match (en-dash preserved cleanly in UTF-8).
  3. `12.1.1` **Fluorescein** (`has_footnote: false`): `levels: ["S", "T"]`, `dosage_forms: ["Ophthalmic Strips"]`, Section `12` (`"Diagnostic agents"`), Subsection `12.1` (`"12.1 - Ophthalmic Medicines"`) — exact match.
- **8-Dimension Prod-Bug-Auditor & Security/Slop Remediation Summary:**
  - Switched `ingest/run.js` + `ingest/parse.js` to `pdftohtml -xml` (`parseScheduleXml`) so all 463 medicines across all 29 ordered sections parse cleanly without `U+FFFD` replacement characters, dropped 2-segment serials (`3.1..3.6`, `13.1..13.2`, `15.1..15.4`, `16.1..16.4`, `20.1..20.3`), dropped page-split `6.2.1.13` Piperacillin + Tazobactam, split `24.1.2`, truncated Section `2` title, Section `7` footnote leakage, or trailing `29.2` note bleed.
  - Updated `frontend/src/content/about.json` (`ABOUT-TEMPLATE.md`), `AboutPage.jsx` (`#contact` topic selector, `notProvided`, `Person` attribution), `Layout.jsx` footer byline, `geo.mjs` (`openapi.json` `info.contact`), and `prerender.mjs` (`Person` `@id` JSON-LD).
  - Scorecard: Security **Pass**, Error Handling & Resilience **Pass**, Observability **Pass**, Test Coverage & CI **Pass**, Scalability / Performance **Pass**, Deployment Hygiene **Pass**, Data Integrity **Pass**, Docs / Operability **Pass** (`0` open confirmed/plausible findings).
