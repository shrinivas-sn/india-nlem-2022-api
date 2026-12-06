# Candidate: NLEM 2022 Essential Medicines API

Date: 2026-12-06
Researched by: api-idea-scout (validation mode, Task 4.1 of `PLAN-next-apis.md`). Area: health and essential medicines.

## Idea

A free, keyless REST API serving India's **National List of Essential Medicines (NLEM) 2022** — Schedule I substituted into the Drugs (Prices Control) Order, 2013 via Ministry of Chemicals and Fertilizers Notification `S.O. 5249(E)` dated `11 November 2022` — indexed by section (`1`–`29`), serial code (e.g. `1.1.1`), medicine name, healthcare essentiality level (`P` Primary, `S` Secondary, `T` Tertiary), and dosage form(s)/strength(s).

Problem it solves: Clinical decision tools, hospital formulary apps, public-health dashboards, and procurement scripts need a machine-readable directory of India's complete NLEM 2022 schedule by healthcare tier (`P`/`S`/`T`), rather than parsing a 7,187-line bilingual Gazette PDF by hand.

## Gates

- `dedupe-gate`: `ask-user` (`nppa-ceiling-prices` `0.82`, `none` `0.18`).
- **Scope distinction vs `india-nppa-api` (`projects/india-nppa-api/`):** `india-nppa-api` serves DPCO 2013 ceiling prices (Rs per unit) for **267 price-capped formulations in 5 therapeutic categories** (`anti-cancer`, `cardio`, `anti-diabetes`, `anti-hiv`, `anti-tb`) and explicitly lists the broader schedule under `not_provided`. `NLEM 2022` has **no prices** and covers **all therapeutic sections (`Section 1` to `Section 29`, ~384+ essential medicines / 446 numbered entries)** with `P`/`S`/`T` healthcare essentiality levels across all clinical areas (anaesthesia, analgesics, antidotes, anti-infectives, cardiovascular, dermatologicals, gastrointestinal, hormones, vaccines, COVID-19, etc.). Flagged transparently in `PLAN-next-apis.md` for owner awareness when approving the build queue.

## Data source

- Authority: National Pharmaceutical Pricing Authority (NPPA), Department of Pharmaceuticals, Ministry of Chemicals & Fertilizers, Government of India.
- Landing page: `https://www.nppa.gov.in/en/nlem2022`
- Official PDF: `https://www.nppa.gov.in/storage/uploads/pdf/nlem-2022pdf-0cd1d2b28855bf30128875ab19fc5304.pdf` (Gazette of India Extraordinary, Part II, Section 3, Sub-section (ii), `S.O. 5249(E)`, 11 November 2022; Hindi text lines 1–3547, English Schedule I lines 3548–7187 in `pdftotext -layout` extraction).
- Format: Bilingual Gazette PDF with clean embedded text layer (`pdftotext -layout` preserves columns: `serial`, `Medicine`, `Level of Healthcare (P,S,T)`, `Dosage form(s) and strength(s)`).

## Real records pulled

Extracted with `pdftotext -layout` from the downloaded NPPA `nlem-2022pdf` file:

| Serial | Medicine | Level of Healthcare | Dosage form(s) and strength(s) | Source location |
|---|---|---|---|---|
| `1.1.1` | Halothane | `S,T` | `Liquid for inhalation` | `nlem2022.pdf` L3587 (`Section 1.1`) |
| `1.1.3` | Ketamine | `P,S,T` | `Injection 10 mg/mL`; `Injection 50 mg/mL` | `nlem2022.pdf` L3591–L3593 (`Section 1.1`) |
| `2.1.5` | Paracetamol | — | Listed under Section 2.1 (`Tablet 500 mg` etc.) | Prior validation pass (`pdftotext -layout`) |
| `1.2.1` | Bupivacaine | `S,T` | `Injection 0.25 %`; `Injection 0.5 %`; `Injection 0.5 % with 7.5 % glucose`; `Topical forms 2-5 %` | `nlem2022.pdf` L3617–L3623 (`Section 1.2`) |
| `1.3.1` | Atropine | `P,S,T` | `Injection 0.6 mg/mL` (also cross-referenced in `4.2.1`, `21.5.1`) | `nlem2022.pdf` L3645–L3655 (`Section 1.3`) |
| `25.1.5` | Ringer lactate | `P,S,T` | `Injection (as per IP)` | `nlem2022.pdf` end-of-schedule sample |

## License findings (criterion 1)

`https://www.nppa.gov.in/en/copyrightpolicy` (fetched live, HTTP `200`):
> "Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission. This is subject to the material being reproduced accurately and not being used in a derogatory manner or in a misleading context. Where the material is being published or issued to others, the source must be prominently acknowledged. However, the permission to reproduce this material does not extend to any material on this site, which is explicitly identified as being the copyright of a third party."

Supporting statutory basis (`api-projects/research/_shared/copyright-s52.md`): `S.O. 5249(E)` is a statutory Order published in the Gazette of India (`PART II--SEC. 3(ii)`).

Criterion 1: **pass** — free reproduction permitted with accurate rendering and prominent attribution (`NPPA / Department of Pharmaceuticals, S.O. 5249(E), Gazette of India`).

## Duplication check (criterion 2)

- `public-apis/public-apis` README: `0` hits for `NLEM` or `essential medicines India`.
- `npm` registry (`nlem`): `0` matching packages.
- `PyPI` (`nlem`): HTTP `404`.
- GitHub search: only consumer apps (`prince28-hlt01-genericfinder`, `-Med-Guide`), no hosted REST API.
- Apify `india-medicine-facts`: paid/keyed actor, fails `competitor_bar` (`free: true`, keyless).

Criterion 2: **pass**.

## Update cadence (criterion 3)

- Statutory NLEM revisions occur every few years (~2011, 2015, 2022), with interim Schedule-I amendments notified in the Gazette/NPPA (`nppa.gov.in/en/nlem2022`). A monthly check on `nppa.gov.in/en/nlem2022` cleanly monitors updates with near-zero maintenance cost.

Criterion 3: **pass**.

## Scope sketch (criterion 4)

- Dataset size: ~384 essential medicines / 446 numbered lines across 27+ therapeutic sections (`committed-json`, < 1 MB).
- Candidate endpoints (`/v1`):
  - `GET /health`
  - `GET /v1/medicines?q=&section=&level=&dosage=&limit=&offset=`
  - `GET /v1/medicines/:serial` (e.g. `1.1.1`)
  - `GET /v1/sections`
  - `GET /v1/meta`

Criterion 4: **pass**.

## Awesome-list fit (criterion 5)

Keyless, HTTPS, CORS `*`, JSON envelopes under `/v1`, live root portal + `/docs`.

Criterion 5: **pass**.

## Scorecard (`rules.json`)

| # | Criterion | Result |
|---|---|---|
| 1 | Source and redistribution | **pass** — `nppa.gov.in/en/copyrightpolicy` + Gazette `S.O. 5249(E)` |
| 2 | Not already well-served | **pass** — `0` public-apis/npm/PyPI matches; Apify paid/keyed |
| 3 | Sane update cadence | **pass** — Statutory multi-year schedule; monthly check |
| 4 | Buildable v1 scope | **pass** — Clean English `pdftotext -layout` Schedule I (< 1 MB) |
| 5 | Awesome-list fit | **pass** — Keyless REST + portal |

- **Ranking score:** `gap_strength=2` (paid Apify actor + consumer repos exist, no free hosted NLEM API; `3*2=6`) + `demand=1` (`2*1=2`) + `data_quality=2` (`2*2=4`) + `scope_small=1` (`1`) + `cadence_cronable=1` (`1`) = **14 / 21**.

## Verdict: go
