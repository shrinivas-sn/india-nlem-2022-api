import React from 'react';
import about from '../content/about.json';
import { ATTRIBUTION, DISPLAY_UPDATED, SITE_NAME } from '../content/site';
import snapshot from '../generated/snapshot.json';

export default function AboutPage() {
  return (
    <div className="page-stack">
      <section className="card">
        <h1>About {SITE_NAME}</h1>
        <p className="hero-lead">{about.summary}</p>
        <p className="about-updated">{`Last updated: ${DISPLAY_UPDATED}`}</p>

        <h2>What problem it solves</h2>
        <p>{about.problem}</p>

        <h2>Why this API was built</h2>
        <p>{about.whyBuilt}</p>

        <h2>How it is produced</h2>
        <p>{about.howMade}</p>

        <h2>Intended audience</h2>
        <ul className="about-list">
          {about.audiences.map((aud) => (
            <li key={aud}>{aud}</li>
          ))}
        </ul>

        <h2>Provenance &amp; Disclaimer</h2>
        <dl className="about-dl">
          <dt>Primary Source</dt>
          <dd>{ATTRIBUTION}</dd>
          <dt>Coverage</dt>
          <dd>{`${snapshot.meta.counts.medicines} Schedule I medicines across ${snapshot.meta.counts.sections} therapeutic sections`}</dd>
          <dt>Last Fetch</dt>
          <dd className="mono">{snapshot.meta.fetched_at}</dd>
        </dl>

        <h2>Report Bugs, Data Errors, or Requests</h2>
        <p>
          Spotted a Gazette serial mismatch or API bug? Contact the maintainer at{' '}
          <a href="https://www.shrinivasn.com/">shrinivasn.com</a> with the Schedule I serial number.
        </p>
      </section>
    </div>
  );
}
