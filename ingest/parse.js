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

function decodeXmlText(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseScheduleXml(xmlText) {
  const pageMatches = [...String(xmlText || '').matchAll(/<page number="(\d+)"[^>]*>([\s\S]*?)<\/page>/g)].filter((m) =>
    Number(m[1]) >= 59,
  );
  const sections = [];
  const medicines = [];
  let currentSection = null;
  let currentSub = null;
  let active = null;
  let inFootnote = false;
  let pendingRow = null;
  let readingSecTitle = false;
  let stopAll = false;

  const ensureSection = (num, title = null) => {
    const id = String(num);
    let sec = sections.find((s) => s.section_no === id);
    if (!sec) {
      sec = { section_no: id, title, subsections: [] };
      sections.push(sec);
    } else if (!sec.title && title) {
      sec.title = title;
    } else if (sec.title && title && !sec.title.includes(title)) {
      sec.title = `${sec.title} ${title}`;
    }
    return sec;
  };

  const flushActive = () => {
    if (!active) return;
    const rawName = normaliseSpace(active.nameParts.join(' '));
    const hasFootnote = /\*/.test(rawName);
    let name = rawName.replace(/\*+/g, '').trim();
    if (active.levels.length === 0) {
      const inlineLvl = /\s+([PST](?:\s*,\s*[PST])*)$/.exec(name);
      if (inlineLvl) {
        active.levels = parseLevelsToken(inlineLvl[1]);
        name = name.slice(0, inlineLvl.index).trim();
      }
    }
    const secNo = active.serial.split('.')[0];
    if (!currentSection || currentSection.section_no !== secNo) {
      currentSection = ensureSection(secNo, currentSection ? currentSection.title : null);
    }
    const isReal = active.levels.length > 0 || Number(secNo) >= 28;
    if (active.serial && name && isReal) {
      medicines.push({
        serial: active.serial,
        name,
        levels: active.levels,
        dosage_forms: active.dosageForms,
        section_no: secNo,
        section_title: currentSection ? currentSection.title : null,
        subsection: currentSub,
        has_footnote: hasFootnote,
        source_url: 'https://www.nppa.gov.in/en/nlem2022',
        attribution:
          'Data: National List of Essential Medicines 2022 (NPPA / Gazette S.O. 5249(E)). For reference only, not medical advice.',
      });
    }
    active = null;
  };

  for (const pm of pageMatches) {
    if (stopAll) break;
    const rawTokens = [...pm[2].matchAll(/<text top="(\d+)" left="(\d+)"[^>]*>([\s\S]*?)<\/text>/g)]
      .map((t) => ({
        top: Number(t[1]),
        left: Number(t[2]),
        text: decodeXmlText(t[3]),
        bold: t[0].includes('<b>'),
      }))
      .filter((t) => t.text && t.top >= 75);

    const tokens = [];
    for (const tk of rawTokens) {
      const col = tk.left < 150 ? 'serial' : tk.left < 360 ? 'med' : tk.left < 490 ? 'lvl' : 'dosage';
      const prev = tokens[tokens.length - 1];
      if (prev && Math.abs(prev.top - tk.top) <= 2 && prev.col === col && prev.bold === tk.bold) {
        prev.text = normaliseSpace(`${prev.text} ${tk.text}`);
      } else if (
        prev &&
        Math.abs(prev.top - tk.top) <= 2 &&
        prev.bold &&
        tk.bold &&
        prev.left < 150 &&
        tk.left >= 150 &&
        tk.left < 360 &&
        /^\d+\.\d+/.test(prev.text)
      ) {
        prev.text = normaliseSpace(`${prev.text} - ${tk.text}`);
      } else {
        tokens.push({ ...tk, col });
      }
    }

    for (let i = 0; i < tokens.length; i += 1) {
      const tk = tokens[i];
      const t = tk.text;
      if (
        /^(?:Medicine|Level|of|Healthcare|Level of|Dosage form\(s\) and strength\(s\)|SCHEDULE-I|National List of Essential Medicines|\(Symbols|\(See paragraphs)$/i.test(
          t,
        ) &&
        tk.bold
      ) {
        if (/^Medicine$/i.test(t) || /^Dosage form/i.test(t)) inFootnote = false;
        readingSecTitle = false;
        continue;
      }
      if (/^In case of these biologicals/i.test(t) || /^Note\s*:/i.test(t)) {
        readingSecTitle = false;
      }
      if (/^All modified release formulations/i.test(t) || /^Explanation\.?$/i.test(t)) {
        flushActive();
        stopAll = true;
        break;
      }
      if (tk.left <= 105 && (/^\*/.test(t) || /^Note\s*:/i.test(t) || /^[A-Z]\.$/.test(t))) {
        flushActive();
        inFootnote = true;
        readingSecTitle = false;
        continue;
      }

      const secM = /^Section\s+(\d+)\s*$/i.exec(t);
      if (secM) {
        flushActive();
        inFootnote = false;
        currentSection = ensureSection(secM[1], null);
        currentSub = null;
        readingSecTitle = true;
        continue;
      }

      if (readingSecTitle) {
        if (!/^(?:Section\s+)?\d+\.\d+/i.test(t) && !/^Medicine\b/i.test(t) && !/^In case\b/i.test(t)) {
          ensureSection(currentSection.section_no, t);
          continue;
        }
        readingSecTitle = false;
      }

      // Bold numbered headings end a footnote; some have no dash ("4.2 Specific") and 18.6 is centred.
      if (tk.bold) {
        const subM = /^(?:Section\s+)?(\d+\.\d+(?:\.\d+)?)\s*(?:-\s*|\s)([A-Za-z].*)$/i.exec(t);
        if (subM && (tk.left <= 115 || /^\d+\.\d+(?:\.\d+)?\s*-/.test(t))) {
          flushActive();
          inFootnote = false;
          currentSub = normaliseSpace(`${subM[1]} - ${subM[2]}`);
          const secNo = subM[1].split('.')[0];
          currentSection = ensureSection(secNo);
          if (!currentSection.subsections.includes(currentSub)) currentSection.subsections.push(currentSub);
          continue;
        }
      }

      const itemRe = /^(\d+\.\d+(?:\.\d+)?(?:\.\d+)?)$/;
      if (inFootnote) {
        if (tk.left < 150 && !tk.bold && itemRe.test(t)) {
          inFootnote = false;
        } else {
          continue;
        }
      }

      if (tk.left < 150 && !tk.bold && itemRe.test(t)) {
        if (pendingRow) {
          active = { serial: t, nameParts: pendingRow.nameParts, levels: [], dosageForms: pendingRow.dosageForms };
          pendingRow = null;
        } else {
          flushActive();
          active = { serial: t, nameParts: [], levels: [], dosageForms: [] };
        }
        continue;
      }

      const curSecNum = currentSection ? Number(currentSection.section_no) : 0;
      if (tk.left < 150 && curSecNum >= 27) {
        const m2 = /^(\d+\.\d+(?:\.\d+)?)\s+(.+)$/.exec(t);
        if (m2) {
          flushActive();
          active = { serial: m2[1], nameParts: [m2[2]], levels: [], dosageForms: [] };
          continue;
        }
      }

      if (tk.col === 'med' && active && active.levels.length > 0 && Number(active.serial.split('.')[0]) < 28) {
        flushActive();
        pendingRow = { nameParts: [t], dosageForms: [] };
        continue;
      }

      if (pendingRow) {
        if (tk.col === 'med') pendingRow.nameParts.push(t);
        else if (tk.col === 'dosage') pendingRow.dosageForms.push(t);
        continue;
      }

      if (!active) continue;
      if (tk.col === 'med') {
        active.nameParts.push(t);
      } else if (tk.col === 'lvl') {
        const lvls = parseLevelsToken(t);
        if (lvls.length) active.levels = [...new Set([...active.levels, ...lvls])];
        else if (Number(active.serial.split('.')[0]) >= 28) active.nameParts.push(t);
      } else if (tk.col === 'dosage') {
        active.dosageForms.push(t);
      }
    }
  }
  flushActive();
  return { sections, medicines };
}

module.exports = { parseSchedule, parseScheduleXml };
