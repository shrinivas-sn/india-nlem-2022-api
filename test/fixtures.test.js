"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseSchedule } = require("../ingest/parse.js");

const FIXTURES_DIR = path.join(__dirname, "fixtures");

describe("india-nlem-2022 Schedule I layout parser", () => {
  it("parses multi-line medicine names, multi-line dosages, and P/S/T levels cleanly", () => {
    const text = fs.readFileSync(path.join(FIXTURES_DIR, "nlem-2022.sample.txt"), "utf8");
    const { sections, medicines } = parseSchedule(text);
    assert.ok(sections.length >= 2, "expected multiple sections in fixture");
    assert.ok(medicines.length >= 12, "expected medicines across sections 1 and 23");

    const halothane = medicines.find((m) => m.serial === "1.1.1");
    assert.ok(halothane);
    assert.equal(halothane.name, "Halothane");
    assert.deepEqual(halothane.levels, ["S", "T"]);

    const lidoAdr = medicines.find((m) => m.serial === "1.2.3");
    assert.ok(lidoAdr, "1.2.3 multi-line name missing");
    assert.match(lidoAdr.name, /Lignocaine/i);

    const valproate = medicines.find((m) => m.serial === "23.2.2.2");
    assert.ok(valproate, "23.2.2.2 delayed-line name missing");
    assert.match(valproate.name, /Sodium valproate/i);
    assert.deepEqual(valproate.levels, ["P", "S", "T"]);
    assert.ok(valproate.dosage_forms.length >= 5, "dosages for Sodium valproate merged");
  });
});
