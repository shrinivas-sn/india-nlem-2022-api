"use strict";

function normaliseSpace(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function parseLevelsToken(token) {
  return [...new Set(String(token || "").split(",").map((x) => x.trim().toUpperCase()).filter((x) => ["P", "S", "T"].includes(x)))];
}

function parseSchedule(rawText) {
  const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
  const sections = [];
  const medicines = [];

  let currentSection = null;
  let currentSub = null;
  let active = null;
  let inFootnote = false;

  const ensureSection = (num, title = null) => {
    const id = String(num);
    let sec = sections.find((s) => s.section_no === id);
    if (!sec) {
      sec = { section_no: id, title, subsections: [] };
      sections.push(sec);
    } else if (!sec.title && title) {
      sec.title = title;
    }
    return sec;
  };

  const flushActive = () => {
    if (!active) return;
    const rawName = normaliseSpace(active.nameParts.join(" "));
    const footnotes = (rawName.match(/\*+/g) || []).length;
    const name = rawName.replace(/\*+/g, "").trim();
    const secNo = active.serial.split(".")[0];
    if (!currentSection || currentSection.section_no !== secNo) {
      currentSection = ensureSection(secNo, currentSection ? currentSection.title : null);
    }
    const isRealMedicine = active.levels.length > 0 || Number(secNo) >= 28;
    if (active.serial && name && isRealMedicine) {
      medicines.push({
        serial: active.serial,
        name,
        levels: active.levels,
        dosage_forms: active.dosageForms,
        section_no: secNo,
        section_title: currentSection ? currentSection.title : null,
        subsection: currentSub,
        has_footnote: footnotes > 0,
        source_url: "https://www.nppa.gov.in/en/nlem2022",
        attribution: "Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice.",
      });
    }
    active = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const t = normaliseSpace(lines[i]);
    if (!t) continue;
    if (/THE GAZETTE OF INDIA/i.test(t) || /PART\s+II--SEC/i.test(t) || /\[.*II.*3\(ii\)\]/.test(t) || /\[\s*II--\s*3\(ii\)\]/i.test(t)) {
      inFootnote = false;
      continue;
    }
    if (/^\(?\s*(?:Symbols\s+P,S|levels\s+respectively|\[See\s+paragraphs|"?SCHEDULE-I|National List of Essential Medicines)/i.test(t)) continue;
    if (/^(?:Medicine\s+Level\s+of|Healthcare|Dosage\s+form\(s\)\s+and\s+strength\(s\))$/i.test(t)) {
      inFootnote = false;
      continue;
    }
    if (/^Explanation\.?$/i.test(t) || /^General\s+instructions/i.test(t)) {
      flushActive();
      break;
    }
    if (/^\*/.test(t) || /^Note\s*:/i.test(t) || /^[A-Z]\.\s*Section\s+\d/i.test(t)) {
      flushActive();
      inFootnote = true;
      continue;
    }

    const secMatch = /^Section\s+(\d+)\s*$/i.exec(t);
    if (secMatch) {
      flushActive();
      inFootnote = false;
      let secTitle = null;
      for (let j = i + 1; j < Math.min(i + 4, lines.length); j += 1) {
        const cand = normaliseSpace(lines[j]);
        if (!cand) continue;
        if (/^\d+\.\d+/.test(cand) || /^Medicine\b/i.test(cand)) break;
        secTitle = cand;
        i = j;
        break;
      }
      currentSection = ensureSection(secMatch[1], secTitle);
      currentSub = null;
      continue;
    }

    const subMatch = /^(?:Section\s+)?(\d+\.\d+(?:\.\d+)?)\s*-\s*(.+)$/i.exec(t);
    if (subMatch && !/^[PST,\s]+$/.test(t)) {
      flushActive();
      inFootnote = false;
      currentSub = normaliseSpace(`${subMatch[1]} - ${subMatch[2]}`);
      const secNo = subMatch[1].split(".")[0];
      currentSection = ensureSection(secNo);
      if (!currentSection.subsections.includes(currentSub)) currentSection.subsections.push(currentSub);
      continue;
    }

    const curSecNum = currentSection ? Number(currentSection.section_no) : 0;
    const itemRe = curSecNum >= 26
      ? /^(\d+\.\d+(?:\.\d+)?(?:\.\d+)?)(?:\s+(.*))?$/
      : /^(\d+\.\d+\.\d+(?:\.\d+)?)(?:\s+(.*))?$/;

    if (inFootnote) {
      if (!itemRe.test(t)) continue;
      inFootnote = false;
    }

    const itemStart = itemRe.exec(t);
    if (itemStart) {
      flushActive();
      const serial = itemStart[1];
      const rest = (itemStart[2] || "").trim();
      active = { serial, nameParts: [], levels: [], dosageForms: [], foundLevels: false };
      if (rest) {
        const inlineLvl = /\b([PST](?:\s*,\s*[PST])*)\b(?:\s+(.*))?$/.exec(rest);
        if (inlineLvl && rest.indexOf(inlineLvl[1]) > 0) {
          const idx = rest.lastIndexOf(inlineLvl[1]);
          active.nameParts.push(rest.slice(0, idx).trim());
          active.levels = parseLevelsToken(inlineLvl[1]);
          active.foundLevels = true;
          const after = rest.slice(idx + inlineLvl[1].length).trim();
          if (after) active.dosageForms.push(after);
        } else {
          active.nameParts.push(rest);
        }
      }
      continue;
    }

    if (active) {
      if (Number(active.serial.split(".")[0]) >= 28) {
        active.nameParts.push(t);
        continue;
      }
      if (!active.foundLevels) {
        const lvlOnly = /^([PST](?:\s*,\s*[PST])*)$/.exec(t);
        if (lvlOnly) {
          active.levels = parseLevelsToken(lvlOnly[1]);
          active.foundLevels = true;
          continue;
        }
        const inlineLvl = /\b([PST](?:\s*,\s*[PST])*)\b(?:\s+(.*))?$/.exec(t);
        if (inlineLvl) {
          const idx = t.indexOf(inlineLvl[1]);
          if (idx > 0) active.nameParts.push(t.slice(0, idx).trim());
          active.levels = parseLevelsToken(inlineLvl[1]);
          active.foundLevels = true;
          const after = t.slice(idx + inlineLvl[1].length).trim();
          if (after) active.dosageForms.push(after);
          continue;
        }
        active.nameParts.push(t);
      } else {
        active.dosageForms.push(t);
      }
    }
  }
  flushActive();
  return { sections, medicines };
}

module.exports = { parseSchedule };
