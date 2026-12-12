import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { useSiteOrigin } from '../lib/site';

const LEVELS = [
  { value: 'P', label: 'P — Primary Healthcare' },
  { value: 'S', label: 'S — Secondary Healthcare' },
  { value: 'T', label: 'T — Tertiary Healthcare' },
];

export default function HomePage() {
  const origin = useSiteOrigin();
  const [queryText, setQueryText] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [items, setItems] = useState(snapshot.medicines);
  const [totalMatched, setTotalMatched] = useState(snapshot.meta.counts.medicines);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function runFilter(e) {
    e.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (sectionFilter) params.set('section', sectionFilter);
    if (levelFilter) params.set('level', levelFilter);
    params.set('limit', '12');

    try {
      const res = await fetch(`/v1/medicines?${params.toString()}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error?.message || `HTTP ${res.status}`);
      } else {
        setItems(json.data);
        setTotalMatched(json.meta?.total_matched ?? json.data.length);
      }
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>NLEM 2022 API: National List of Essential Medicines</h1>
        <p className="hero-lead">
          Keyless JSON REST API indexing all {snapshot.meta.counts.medicines} Schedule I essential medicines across {snapshot.meta.counts.sections} therapeutic sections from India&apos;s National List of Essential Medicines 2022 (Gazette S.O. 5249(E)). For reference only, not medical advice.
        </p>

        <div className="metric-grid">
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.medicines}</span>
            <span className="metric-label">Schedule I Medicines</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">{snapshot.meta.counts.sections}</span>
            <span className="metric-label">Therapeutic Sections</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">P · S · T</span>
            <span className="metric-label">Healthcare Tiers</span>
          </div>
          <div className="metric-cell">
            <span className="metric-num">S.O. 5249(E)</span>
            <span className="metric-label">Gazette Reference</span>
          </div>
        </div>

        <div className="hero-actions">
          <Link to="/nlem-2022-list" className="btn-primary">
            NLEM 2022 medicine list
          </Link>
          <Link to="/playground" className="btn-secondary">
            Open Playground
          </Link>
          <Link to="/docs" className="btn-secondary">
            Read API Docs
          </Link>
        </div>
      </section>

      <section className="card">
        <h2>Schedule I Essential Medicines</h2>
        <p className="section-sub">
          Filter official Schedule I records live via <code>GET /v1/medicines</code>. Showing up to 12 of {totalMatched} matching items.
        </p>

        <form className="lookup-form" onSubmit={runFilter}>
          <div className="field-group">
            <label htmlFor="home-query">Medicine Name, Serial or Dosage</label>
            <input
              id="home-query"
              type="text"
              placeholder="e.g. Halothane, Ketamine, 25.1.5"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </div>

          <CustomSelect
            id="home-section"
            label="Therapeutic Section"
            value={sectionFilter}
            onChange={setSectionFilter}
            options={snapshot.sections.map((s) => ({
              value: s.section_no,
              label: `${s.section_no}. ${s.title}`,
            }))}
            placeholder="All sections"
          />

          <CustomSelect
            id="home-level"
            label="Healthcare Level"
            value={levelFilter}
            onChange={setLevelFilter}
            options={LEVELS}
            placeholder="All levels (P/S/T)"
          />

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Searching...' : 'Filter Medicines'}
            </button>
          </div>
        </form>

        {error ? (
          <p className="inline-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Serial</th>
                <th>Medicine Name</th>
                <th>Levels</th>
                <th>Dosage Forms</th>
                <th>Section</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5}>No medicines matched those filters. Clear a field and filter again.</td>
                </tr>
              ) : (
                items.slice(0, 12).map((m) => (
                  <tr key={m.serial}>
                    <td className="mono">{m.serial}</td>
                    <td>
                      <strong>{m.name}</strong>
                    </td>
                    <td>
                      <StatusBadge levels={m.levels} />
                    </td>
                    <td>{(m.dosage_forms || []).join('; ') || '—'}</td>
                    <td>{`${m.section_no}. ${m.section_title}`}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="split-grid">
        <div className="card">
          <h2>Therapeutic Sections</h2>
          <p className="section-sub">
            Sample sections returned by <code>GET /v1/sections</code>.
          </p>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Title</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.sections.slice(0, 6).map((s) => (
                  <tr key={s.section_no}>
                    <td className="mono">{s.section_no}</td>
                    <td>{s.title}</td>
                    <td className="mono">{s.medicine_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2>Quickstart Request</h2>
          <p className="section-sub">
            Retrieve a medicine entry by Schedule I serial or filter Primary healthcare essential formulations.
          </p>
          <CodeSnippet language="bash" code={`curl -s "${origin}/v1/medicines/1.1.3"`} />
          <p className="section-sub">
            Read the <Link to="/guides/querying-pst-levels-and-therapeutic-sections">P/S/T levels &amp; sections guide</Link> or check <Link to="/status">dataset status</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
