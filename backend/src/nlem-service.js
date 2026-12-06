'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ATTRIBUTION =
  'Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice.';
const SOURCE_NAME = 'National Pharmaceutical Pricing Authority (NPPA) — Gazette S.O. 5249(E)';
const SOURCE_URL = 'https://www.nppa.gov.in/en/nlem2022';
const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const MAX_QUERY_LEN = 120;
const VALID_LEVELS = new Set(['P', 'S', 'T']);

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function readJson(dir, name) {
  return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
}

function normFold(text) {
  return String(text || '').normalize('NFKC').toLowerCase();
}

function rejectBracketedKeys(query) {
  for (const key of Object.keys(query || {})) {
    if (key.includes('[') || key.includes(']')) {
      throw new ApiError(400, 'INVALID_PARAM', 'Nested or array query parameters are not supported.');
    }
  }
}

function cleanStringParam(raw, name) {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be a string.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > MAX_QUERY_LEN) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' exceeds ${MAX_QUERY_LEN} characters.`);
  }
  return trimmed;
}

function parseIntRange(raw, name, defaultVal, minVal, maxVal) {
  if (raw === undefined || raw === '') return defaultVal;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw.trim())) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be an integer between ${minVal} and ${maxVal}.`);
  }
  const n = Number(raw.trim());
  if (!Number.isInteger(n) || n < minVal || n > maxVal) {
    throw new ApiError(400, 'INVALID_PARAM', `'${name}' must be an integer between ${minVal} and ${maxVal}.`);
  }
  return n;
}

/** CONVENTIONS: an unknown enum-like value is a 404 that lists the valid values. */
function unknownValue(name, value, valid) {
  return new ApiError(404, `UNKNOWN_${name.toUpperCase()}`, `Unknown ${name} '${String(value).slice(0, 64)}'. Valid values: ${valid.join(', ')}.`, {
    valid_values: valid,
  });
}

function parseLevel(raw) {
  if (raw === undefined || raw === '') return undefined;
  if (typeof raw !== 'string') {
    throw new ApiError(400, 'INVALID_PARAM', "'level' must be one of: P, S, T.");
  }
  const up = raw.trim().toUpperCase();
  if (!up) return undefined;
  if (!VALID_LEVELS.has(up)) {
    throw unknownValue('level', up, ['P', 'S', 'T']);
  }
  return up;
}

function createNlemService({ dataDir = DEFAULT_DATA_DIR } = {}) {
  const medicines = readJson(dataDir, 'medicines.json');
  const rawSections = readJson(dataDir, 'sections.json');
  const meta = readJson(dataDir, 'meta.json');

  const countsBySection = new Map();
  for (const med of medicines) {
    const key = String(med.section_no || '');
    countsBySection.set(key, (countsBySection.get(key) || 0) + 1);
  }

  const sections = [...rawSections]
    .map((s) => ({
      ...s,
      medicine_count: countsBySection.get(String(s.section_no || '')) || 0,
    }))
    .sort((a, b) => Number(a.section_no || 0) - Number(b.section_no || 0));

  const bySerial = new Map(medicines.map((m) => [String(m.serial || '').toLowerCase(), m]));

  const indexed = medicines.map((m) => ({
    raw: m,
    sectionNo: String(m.section_no || ''),
    sectionText: normFold(`${m.section_title || ''} ${m.subsection || ''}`),
    levelsSet: new Set(Array.isArray(m.levels) ? m.levels.map((l) => String(l).toUpperCase()) : []),
    dosageHay: normFold(Array.isArray(m.dosage_forms) ? m.dosage_forms.join(' ') : ''),
    searchHay: normFold(
      `${m.serial || ''} ${m.name || ''} ${m.section_title || ''} ${m.subsection || ''} ${(m.dosage_forms || []).join(' ')}`,
    ),
  }));

  function getMedicines(query = {}) {
    rejectBracketedKeys(query);
    const q = cleanStringParam(query.q, 'q');
    const section = cleanStringParam(query.section, 'section');
    const level = parseLevel(query.level);
    const dosage = cleanStringParam(query.dosage, 'dosage');
    const limit = parseIntRange(query.limit, 'limit', 20, 1, 100);
    const offset = parseIntRange(query.offset, 'offset', 0, 0, 10000);

    const qLow = q ? normFold(q) : null;
    const secLow = section ? normFold(section) : null;
    const secIsNum = section ? /^\d+$/.test(section) : false;
    const dosLow = dosage ? normFold(dosage) : null;
    if (secLow && !indexed.some((e) => (secIsNum ? e.sectionNo === section : e.sectionText.includes(secLow)))) {
      throw unknownValue('section', section, sections.map((s) => s.section_no));
    }

    const matched = [];
    for (const entry of indexed) {
      if (qLow && !entry.searchHay.includes(qLow)) continue;
      if (secLow) {
        if (secIsNum) {
          if (entry.sectionNo !== section) continue;
        } else if (!entry.sectionText.includes(secLow)) {
          continue;
        }
      }
      if (level && !entry.levelsSet.has(level)) continue;
      if (dosLow && !entry.dosageHay.includes(dosLow)) continue;
      matched.push(entry.raw);
    }

    return {
      items: matched.slice(offset, offset + limit),
      totalMatched: matched.length,
      filters: {
        q: q ?? null,
        section: section ?? null,
        level: level ?? null,
        dosage: dosage ?? null,
        limit,
        offset,
      },
    };
  }

  function getMedicineBySerial(serial) {
    const key = String(serial || '').trim().toLowerCase();
    const hit = bySerial.get(key);
    if (!hit) {
      throw new ApiError(404, 'NOT_FOUND', `Medicine serial '${String(serial).slice(0, 32)}' not found.`);
    }
    return hit;
  }

  function getSections() {
    return sections;
  }

  function getMeta() {
    return {
      ...meta,
      gazette: 'S.O. 5249(E)',
      levels: ['P', 'S', 'T'],
      disclaimer: 'For reference only, not medical advice.',
    };
  }

  return {
    getMedicines,
    getMedicineBySerial,
    getSections,
    getMeta,
    attribution: ATTRIBUTION,
    sourceName: SOURCE_NAME,
    sourceUrl: SOURCE_URL,
  };
}

module.exports = {
  ApiError,
  ATTRIBUTION,
  SOURCE_NAME,
  SOURCE_URL,
  createNlemService,
};
