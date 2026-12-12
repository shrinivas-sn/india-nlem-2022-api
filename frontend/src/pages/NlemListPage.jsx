import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import nlemData from '../generated/nlem-2022-list.json';
import { useSiteOrigin } from '../lib/site';

export default function NlemListPage() {
  const origin = useSiteOrigin();
  const [queryText, setQueryText] = useState('');
  const [sectionNo, setSectionNo] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [dosageForm, setDosageForm] = useState('ALL');

  const filteredMedicines = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return nlemData.medicines.filter((m) => {
      if (sectionNo !== 'ALL' && m.section_no !== sectionNo) return false;
      if (level !== 'ALL' && !(m.levels || []).includes(level)) return false;
      if (dosageForm !== 'ALL' && !(m.dosage_forms || []).includes(dosageForm)) return false;
      if (
        q &&
        !`${m.name} ${m.serial} ${m.section_title} ${(m.dosage_forms || []).join(' ')}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [queryText, sectionNo, level, dosageForm]);

  return (
    <div className="page-stack">
      <section className="card">
        <h1>NLEM 2022 medicine list</h1>
        <p className="hero-lead">
          {nlemData.meta.counts.medicines} Schedule I entries covering {nlemData.meta.counts.distinct_medicines}{' '}
          distinct medicine names across {nlemData.meta.counts.sections} therapeutic sections ({nlemData.meta.source}).
          Some medicines appear under multiple therapeutic sections or indications, so total entries differ from distinct
          medicine names — see{' '}
          <Link to="/guides/why-a-medicine-appears-more-than-once-in-nlem-2022">
            why a medicine appears more than once in NLEM 2022
          </Link>
          . For reference only, not medical advice.
        </p>

        <div className="filter-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
          <label>
            <span>Search medicine or serial</span>
            <input
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="e.g. paracetamol, metformin, 1.1.1"
            />
          </label>
          <label>
            <span>Therapeutic Section</span>
            <select value={sectionNo} onChange={(e) => setSectionNo(e.target.value)}>
              <option value="ALL">All Sections ({nlemData.sections.length})</option>
              {nlemData.sections.map((s) => (
                <option key={s.section_no} value={String(s.section_no)}>
                  {s.section_no}. {s.section_title} ({s.medicine_count})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Care Level (P/S/T)</span>
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="ALL">All Levels</option>
              <option value="P">P — Primary</option>
              <option value="S">S — Secondary</option>
              <option value="T">T — Tertiary</option>
            </select>
          </label>
          <label>
            <span>Dosage Form</span>
            <select value={dosageForm} onChange={(e) => setDosageForm(e.target.value)}>
              <option value="ALL">All Forms</option>
              {nlemData.dosage_forms.map((form) => (
                <option key={form} value={form}>
                  {form}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="muted" style={{ marginTop: 10 }}>
          Showing {filteredMedicines.length} of {nlemData.medicines.length} Schedule I entries.
        </p>
      </section>

      <section className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Serial</th>
                <th>Medicine Name</th>
                <th>Levels</th>
                <th>Dosage Forms</th>
                <th>Therapeutic Section</th>
              </tr>
            </thead>
            <tbody>
              {filteredMedicines.map((m) => (
                <tr key={`${m.serial}-${m.name}`}>
                  <td>{m.serial}</td>
                  <td>{m.name}</td>
                  <td>{(m.levels || []).join(', ')}</td>
                  <td>{(m.dosage_forms || []).join('; ')}</td>
                  <td>
                    {m.section_no}. {m.section_title}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Use this as an API</h2>
        <p>Filter Schedule I medicines by section, healthcare tier (P/S/T), or dosage form over keyless JSON.</p>
        <CodeSnippet code={`curl -s "${origin}/v1/medicines?level=P&limit=25"`} />
        <p>
          <Link to="/docs">Read /v1/medicines &amp; /v1/sections documentation</Link>
        </p>
      </section>
    </div>
  );
}
