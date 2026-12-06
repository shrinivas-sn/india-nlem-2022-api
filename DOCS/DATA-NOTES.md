# Data Notes — NLEM 2022 Essential Medicines API

Captured: 2026-12-06 from NPPA official Gazette PDF (`nlem-2022pdf-0cd1d2b28855bf30128875ab19fc5304.pdf`, Notification `S.O. 5249(E)`, 11 November 2022, Gazette Part II Section 3(ii)).

## PDF Parsing Finding (`pdftotext -raw` vs `-layout`)
`pdftotext -layout` wraps vertically centered table rows (`1.2.1` Bupivacaine, `1.2.3` Lignocaine + Adrenaline, `23.2.2.2` Sodium valproate) above their serial lines. Using `pdftotext -raw` outputs the PDF content stream strictly row-by-row, cell-by-cell (`serial` -> `name` -> `levels (P,S,T)` -> `dosage_forms`), giving exact alignment with zero row bleed.
