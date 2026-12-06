import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA_DIR = join(ROOT, 'data');
const OUT_FILE = join(ROOT, 'frontend', 'src', 'generated', 'snapshot.json');

function loadJson(name) {
  return JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8'));
}

const meta = loadJson('meta.json');
const medicines = loadJson('medicines.json');
const rawSections = loadJson('sections.json');

const counts = new Map();
for (const m of medicines) {
  const key = String(m.section_no || '');
  counts.set(key, (counts.get(key) || 0) + 1);
}

const sections = [...rawSections]
  .map((s) => ({ ...s, medicine_count: counts.get(String(s.section_no || '')) || 0 }))
  .sort((a, b) => Number(a.section_no || 0) - Number(b.section_no || 0));

const snapshot = {
  meta,
  sections,
  medicines: medicines.slice(0, 12),
};

mkdirSync(dirname(OUT_FILE), { recursive: true });
writeFileSync(OUT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log(`Wrote ${OUT_FILE} (${snapshot.medicines.length} medicines, ${sections.length} sections).`);
