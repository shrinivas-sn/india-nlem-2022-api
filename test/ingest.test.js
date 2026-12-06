"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildDatasets, assertCountWithinDropLimit } = require("../ingest/run.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-nlem-2022 ingest pipeline", () => {
  it("builds medicines, sections, and meta from Schedule I raw text without drops", () => {
    const sample = fs.readFileSync(path.join(FIXTURES_DIR, "nlem-2022.sample.txt"), "utf8");
    const out = buildDatasets(sample);
    assert.ok(out.medicines.length >= 12);
    assert.ok(out.sections.length >= 2);
    assert.equal(out.meta.counts.medicines, out.medicines.length);
  });

  it("throws and refuses write on >10% accidental count drop", () => {
    assert.throws(() => assertCountWithinDropLimit(430, 350, "medicines"), /drop/i);
    assert.doesNotThrow(() => assertCountWithinDropLimit(430, 410, "medicines"));
  });
});
