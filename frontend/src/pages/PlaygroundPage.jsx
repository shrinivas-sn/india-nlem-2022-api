import React, { useEffect, useRef, useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import snapshot from '../generated/snapshot.json';
import { useSiteOrigin } from '../lib/site';

const ENDPOINTS = [
  { value: '/v1/medicines', label: 'GET /v1/medicines' },
  { value: '/v1/medicines/1.1.1', label: 'GET /v1/medicines/1.1.1 (Halothane)' },
  { value: '/v1/medicines/1.1.3', label: 'GET /v1/medicines/1.1.3 (Ketamine)' },
  { value: '/v1/medicines/25.1.5', label: 'GET /v1/medicines/25.1.5 (Ringer lactate)' },
  { value: '/v1/sections', label: 'GET /v1/sections' },
  { value: '/v1/meta', label: 'GET /v1/meta' },
  { value: '/health', label: 'GET /health' },
];

export default function PlaygroundPage() {
  const origin = useSiteOrigin();
  const [endpoint, setEndpoint] = useState('/v1/medicines');
  const [qVal, setQVal] = useState('');
  const [sectionVal, setSectionVal] = useState('');
  const [levelVal, setLevelVal] = useState('');
  const [dosageVal, setDosageVal] = useState('');
  const [limitVal, setLimitVal] = useState('5');
  const [statusCode, setStatusCode] = useState(null);
  const [responseBody, setResponseBody] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function buildPath() {
    if (endpoint !== '/v1/medicines') return endpoint;
    const params = new URLSearchParams();
    if (qVal.trim()) params.set('q', qVal.trim());
    if (sectionVal) params.set('section', sectionVal);
    if (levelVal) params.set('level', levelVal);
    if (dosageVal.trim()) params.set('dosage', dosageVal.trim());
    if (limitVal.trim()) params.set('limit', limitVal.trim());
    const qs = params.toString();
    return qs ? `${endpoint}?${qs}` : endpoint;
  }

  const requestPath = buildPath();

  async function executeQuery(e) {
    e?.preventDefault();
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const res = await fetch(requestPath, { signal: ctrl.signal });
      setStatusCode(res.status);
      setResponseBody(await res.json());
    } catch (err) {
      if (err.name !== 'AbortError') {
        setStatusCode(null);
        setResponseBody({ success: false, error: { code: 'NETWORK_ERROR', message: err.message } });
      }
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Interactive API Playground</h1>
        <p className="hero-lead">
          Query NLEM 2022 Schedule I medicines, P/S/T healthcare levels, dosage forms, and section counts directly in your browser.
        </p>

        <form className="playground-form" onSubmit={executeQuery}>
          <CustomSelect
            id="pg-endpoint"
            label="Endpoint"
            value={endpoint}
            onChange={setEndpoint}
            options={ENDPOINTS}
            placeholder="Select endpoint"
          />

          {endpoint === '/v1/medicines' ? (
            <>
              <div className="field-group">
                <label htmlFor="pg-q">Search (q)</label>
                <input
                  id="pg-q"
                  type="text"
                  placeholder="e.g. Paracetamol"
                  value={qVal}
                  onChange={(e) => setQVal(e.target.value)}
                />
              </div>
              <CustomSelect
                id="pg-section"
                label="Section"
                value={sectionVal}
                onChange={setSectionVal}
                options={snapshot.sections.map((s) => ({
                  value: s.section_no,
                  label: `${s.section_no}. ${s.title}`,
                }))}
                placeholder="Any section"
              />
              <CustomSelect
                id="pg-level"
                label="Level"
                value={levelVal}
                onChange={setLevelVal}
                options={['P', 'S', 'T']}
                placeholder="Any level"
              />
              <div className="field-group">
                <label htmlFor="pg-dosage">Dosage Filter</label>
                <input
                  id="pg-dosage"
                  type="text"
                  placeholder="e.g. Tablet"
                  value={dosageVal}
                  onChange={(e) => setDosageVal(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="pg-limit">Limit</label>
                <input
                  id="pg-limit"
                  type="number"
                  min="1"
                  max="100"
                  value={limitVal}
                  onChange={(e) => setLimitVal(e.target.value)}
                />
              </div>
            </>
          ) : null}

          <div className="lookup-submit">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>

        <CodeSnippet language="bash" code={`curl -s "${origin}${requestPath}"`} />

        {responseBody ? (
          <div className="response-panel" aria-live="polite">
            <div className="response-head">
              <strong>Response</strong>
              {statusCode ? <span className="mono">{`HTTP ${statusCode}`}</span> : null}
            </div>
            <JsonViewer data={responseBody} />
          </div>
        ) : (
          <p className="section-sub">Click Send Request to inspect the live JSON response.</p>
        )}
      </section>
    </div>
  );
}
