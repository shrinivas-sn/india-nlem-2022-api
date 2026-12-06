# Data Notes — NLEM 2022 Essential Medicines API

Captured: 2026-12-06 from NPPA official Gazette PDF (`nlem-2022pdf-0cd1d2b28855bf30128875ab19fc5304.pdf`, Notification `S.O. 5249(E)`, 11 November 2022, Gazette Part II Section 3(ii)).

## PDF Parsing Finding (`pdftohtml -xml` vs `pdftotext -raw` / `-layout`)
`pdftotext -layout` wraps vertically centered table rows (`1.2.1` Bupivacaine, `1.2.3` Lignocaine + Adrenaline, `23.2.2.2` Sodium valproate) above their serial lines. `pdftotext -raw` without `-enc UTF-8` also turned en-dashes (`–`) into `U+FFFD` replacement characters, missed 2-segment serials in Sections `3`, `13`, `15`, `16`, and `20`, dropped `6.2.1.13` Piperacillin + Tazobactam across the page 70->71 break, truncated Section `2`'s two-line title, leaked Section `2` footnote cross-references into Section `7`, and attached the end-of-schedule note to `29.2`. Switching `ingest/run.js` to `pdftohtml -xml -i -q -stdout` (`parseScheduleXml`) keys off exact `<text left="...">` column boundaries and `<b>` header formatting, producing all **463 medicines** across **29 sections** in numeric order with zero replacement characters.
