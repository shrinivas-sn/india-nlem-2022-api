"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { parseScheduleXml } = require("../ingest/parse.js");
const { isUnchanged, buildDatasets, assertCountWithinDropLimit } = require("../ingest/run.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-nlem-2022 ingest pipeline", () => {
  it("builds medicines, sections, and meta from Schedule I raw text without drops", () => {
    const sample = fs.readFileSync(path.join(FIXTURES_DIR, "nlem-2022.sample.txt"), "utf8");
    const out = buildDatasets(sample);
    assert.ok(out.medicines.length >= 12);
    assert.ok(out.sections.length >= 2);
    assert.equal(out.meta.counts.medicines, out.medicines.length);
  });

  it("parses pdftohtml XML coordinates across page breaks and 2-part serials", () => {
    const xml = `<page number="63" height="1262" width="893">
      <text top="500" left="415"><b>Section 3</b></text>
      <text top="530" left="250"><b>Antiallergics and Medicines used in Anaphylaxis</b></text>
      <text top="653" left="91">3.1</text>
      <text top="653" left="180">Adrenaline</text>
      <text top="653" left="381">P,S,T</text>
      <text top="653" left="506">Injection 1 mg/mL</text>
    </page>
    <page number="70" height="1262" width="893">
      <text top="500" left="415"><b>Section 6</b></text>
      <text top="530" left="250"><b>Anti-infective Medicines</b></text>
      <text top="741" left="91"><b>6.2.1</b></text>
      <text top="741" left="162"><b>Beta-lactam Medicines</b></text>
      <text top="983" left="91">6.2.1.12</text>
      <text top="983" left="180">Cloxacillin</text>
      <text top="983" left="381">P,S,T</text>
      <text top="983" left="506">Capsule 500 mg</text>
      <text top="1124" left="180">Piperacillin (A) + Tazobactam</text>
      <text top="1143" left="180">(B)</text>
      <text top="1068" left="506">Powder for Injection 1000 mg</text>
    </page>
    <page number="71" height="1262" width="893">
      <text top="91" left="91">6.2.1.13</text>
      <text top="91" left="381">T</text>
      <text top="91" left="506">(A) + 250 mg (B)</text>
    </page>`;
    const { sections, medicines } = parseScheduleXml(xml);
    assert.equal(sections.length, 2);
    const adr = medicines.find((m) => m.serial === "3.1");
    assert.equal(adr.name, "Adrenaline");
    const pip = medicines.find((m) => m.serial === "6.2.1.13");
    assert.equal(pip.name, "Piperacillin (A) + Tazobactam (B)");
    assert.deepEqual(pip.levels, ["T"]);
  });

  it("throws and refuses write on >10% accidental count drop", () => {
    assert.throws(() => assertCountWithinDropLimit(430, 350, "medicines"), /drop/i);
    assert.doesNotThrow(() => assertCountWithinDropLimit(430, 410, "medicines"));
  });

  it("recognises a refresh that changed nothing", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "same-"));
    try {
      fs.writeFileSync(path.join(dir, "a.json"), "[1]\n");
      assert.equal(isUnchanged(dir, { "a.json": "[1]\n" }), true);
      assert.equal(isUnchanged(dir, { "a.json": "[2]\n" }), false);
      assert.equal(isUnchanged(dir, { "a.json": "[1]\n", "b.json": "[]\n" }), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
