"use strict";

const https = require("node:https");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { parseSchedule, parseScheduleXml } = require("./parse.js");

const LANDING_URL = "https://www.nppa.gov.in/en/nlem2022";
const FALLBACK_PDF_URL = "https://www.nppa.gov.in/storage/uploads/pdf/nlem-2022pdf-0cd1d2b28855bf30128875ab19fc5304.pdf";
const DATA_DIR = path.join(__dirname, "..", "data");

function fetchBuffer(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { family: 4, timeout: 45000, headers: { "User-Agent": "india-nlem-2022-api/0.1" } }, (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
      } else {
        reject(new Error(`HTTP ${res.statusCode} fetching ${url}`));
      }
    });
    req.on("timeout", () => req.destroy(new Error(`Timeout fetching ${url}`)));
    req.on("error", reject);
  });
}

function assertCountWithinDropLimit(prevCount, nextCount, label) {
  if (prevCount > 0 && nextCount < prevCount * 0.9) {
    throw new Error(`${label} count drop > 10% (${prevCount} -> ${nextCount}); refusing write`);
  }
}

function buildDatasets(rawInput, fetchedAt = new Date().toISOString()) {
  const isXml = String(rawInput || "").includes("<page number=");
  const { sections, medicines } = isXml ? parseScheduleXml(rawInput) : parseSchedule(rawInput);
  return {
    sections,
    medicines,
    meta: {
      source: "National Pharmaceutical Pricing Authority (NPPA) — Gazette S.O. 5249(E)",
      attribution: "Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice.",
      source_url: LANDING_URL,
      fetched_at: fetchedAt,
      counts: {
        sections: sections.length,
        medicines: medicines.length,
      },
    },
  };
}

async function discoverPdfUrl() {
  try {
    const html = (await fetchBuffer(LANDING_URL)).toString("utf8");
    const m = /href=["'](https?:\/\/[^"']*nlem[^"']*\.pdf|\/storage\/uploads\/pdf\/[^"']*nlem[^"']*\.pdf)["']/i.exec(html);
    if (m) return m[1].startsWith("http") ? m[1] : `https://www.nppa.gov.in${m[1]}`;
  } catch {
    // Fall back to known direct official NPPA storage URL if landing HTML changes.
  }
  return FALLBACK_PDF_URL;
}

/** True when every data file already holds this content, so a refresh with no news leaves no commit. */
function isUnchanged(outDir, files) {
  return Object.entries(files).every(([name, text]) => {
    const p = path.join(outDir, name);
    return fs.existsSync(p) && fs.readFileSync(p, "utf8").replaceAll("\r\n", "\n") === text;
  });
}

async function run({ outDir = DATA_DIR, pdfPath = null } = {}) {
  let rawPath = pdfPath;
  let tmpPath = null;
  if (!rawPath) {
    const pdfUrl = await discoverPdfUrl();
    const buf = await fetchBuffer(pdfUrl);
    tmpPath = path.join(outDir, ".tmp-nlem2022.pdf");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(tmpPath, buf);
    rawPath = tmpPath;
  }

  let extracted;
  try {
    extracted = execFileSync("pdftohtml", ["-xml", "-i", "-q", "-stdout", rawPath], {
      encoding: "utf8",
      maxBuffer: 25 * 1024 * 1024,
    });
  } finally {
    if (tmpPath && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }

  const next = buildDatasets(extracted);

  const metaPath = path.join(outDir, "meta.json");
  if (fs.existsSync(metaPath)) {
    const prev = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    assertCountWithinDropLimit(prev.counts?.medicines || 0, next.medicines.length, "medicines");
  }

  fs.mkdirSync(outDir, { recursive: true });
  const files = {
    "medicines.json": `${JSON.stringify(next.medicines, null, 2)}\n`,
    "sections.json": `${JSON.stringify(next.sections, null, 2)}\n`,
  };
  if (fs.existsSync(metaPath) && isUnchanged(outDir, files)) {
    next.meta.fetched_at = JSON.parse(fs.readFileSync(metaPath, "utf8")).fetched_at;
  }
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(outDir, name), text);
  fs.writeFileSync(metaPath, `${JSON.stringify(next.meta, null, 2)}\n`);
  console.log(`sections=${next.sections.length} medicines=${next.medicines.length}`);
  return next;
}

if (require.main === module) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { run, isUnchanged, buildDatasets, assertCountWithinDropLimit };
