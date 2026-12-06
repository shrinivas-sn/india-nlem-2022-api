'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/app');
const { ATTRIBUTION } = require('../src/nlem-service');

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function getJson(baseUrl, path) {
  const res = await fetch(`${baseUrl}${path}`);
  return { status: res.status, headers: res.headers, body: await res.json() };
}

test('known-truth NLEM 2022 medicines: 1.1.1 Halothane, 1.1.3 Ketamine, and 25.1.5 Ringer lactate', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    const m1 = await getJson(url, '/v1/medicines/1.1.1');
    assert.equal(m1.status, 200);
    assert.equal(m1.body.success, true);
    assert.equal(m1.body.data.name, 'Halothane');
    assert.deepEqual(m1.body.data.levels, ['S', 'T']);
    assert.equal(m1.body.meta.attribution, ATTRIBUTION);

    const m2 = await getJson(url, '/v1/medicines/1.1.3');
    assert.equal(m2.status, 200);
    assert.equal(m2.body.data.name, 'Ketamine');
    assert.deepEqual(m2.body.data.levels, ['P', 'S', 'T']);

    const m3 = await getJson(url, '/v1/medicines/25.1.5');
    assert.equal(m3.status, 200);
    assert.equal(m3.body.data.name, 'Ringer lactate');
    assert.deepEqual(m3.body.data.dosage_forms, ['Injection (as per IP)']);

    const m4 = await getJson(url, '/v1/medicines/2.1.3');
    assert.equal(m4.status, 200);
    assert.equal(m4.body.data.name, 'Ibuprofen');
    assert.match(m4.body.data.section_title, /Rheumatoid Disorders/);

    const m5 = await getJson(url, '/v1/medicines/5.1.1');
    assert.equal(m5.status, 200);
    assert.equal(m5.body.data.name, 'Carbamazepine');
    assert.ok(!JSON.stringify(m5.body.data).includes('\uFFFD'));

    const m6 = await getJson(url, '/v1/medicines/12.1.1');
    assert.equal(m6.status, 200);
    assert.equal(m6.body.data.name, 'Fluorescein');
    assert.deepEqual(m6.body.data.levels, ['S', 'T']);

    const m7 = await getJson(url, '/v1/medicines/6.2.1.13');
    assert.equal(m7.status, 200);
    assert.equal(m7.body.data.name, 'Piperacillin (A) + Tazobactam (B)');
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('filtering by section, P/S/T level, dosage, sections list, meta, and CORS *', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    const health = await getJson(url, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.headers.get('access-control-allow-origin'), '*');
    assert.equal(health.body.data.counts.medicines, 463);

    const primary = await getJson(url, '/v1/medicines?level=p&dosage=Tablet&limit=10');
    assert.equal(primary.status, 200);
    assert.equal(primary.body.data.length, 10);
    assert.ok(primary.body.data.every((x) => x.levels.includes('P')));

    const sec1 = await getJson(url, '/v1/medicines?section=1&limit=100');
    assert.equal(sec1.status, 200);
    assert.ok(sec1.body.data.every((x) => x.section_no === '1'));

    for (const offset of [0, 100, 200, 300, 400]) {
      const page = await getJson(url, `/v1/medicines?limit=100&offset=${offset}`);
      for (const m of page.body.data) {
        if (m.subsection) assert.ok(m.serial.startsWith(`${m.subsection.split(' ')[0]}.`), `${m.serial} filed under ${m.subsection}`);
      }
    }
    const antivenom = await getJson(url, '/v1/medicines/4.2.10');
    assert.equal(antivenom.body.data.subsection, '4.2 - Specific');

    const sections = await getJson(url, '/v1/sections');
    assert.equal(sections.status, 200);
    assert.equal(sections.body.data.length, 29);
    assert.equal(sections.body.data[0].section_no, '1');

    const meta = await getJson(url, '/v1/meta');
    assert.equal(meta.status, 200);
    assert.equal(meta.body.data.gazette, 'S.O. 5249(E)');
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('validation returns 400 on bad level/limit/hostile params, 404 on unknown serial, and 429 on rate limit', async () => {
  const { app } = createApp({ rateLimit: false, quiet: true });
  const { server, url } = await listen(app);
  try {
    for (const bad of [
      '/v1/medicines?limit=101',
      '/v1/medicines?limit=0',
      '/v1/medicines?section[a]=1',
      '/v1/medicines?q=a&q=b',
      '/v1/medicines/%',
    ]) {
      const res = await getJson(url, bad);
      assert.equal(res.status, 400, bad);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'INVALID_PARAM');
    }

    for (const [path404, code] of [
      ['/v1/medicines?level=Q', 'UNKNOWN_LEVEL'],
      ['/v1/medicines?section=99', 'UNKNOWN_SECTION'],
    ]) {
      const res = await getJson(url, path404);
      assert.equal(res.status, 404, path404);
      assert.equal(res.body.error.code, code);
      assert.match(res.body.error.message, /Valid values: /);
    }

    const notFound = await getJson(url, '/v1/medicines/99.99.99');
    assert.equal(notFound.status, 404);
    assert.equal(notFound.body.error.code, 'NOT_FOUND');
  } finally {
    await new Promise((r) => server.close(r));
  }

  const rlApp = createApp({ rateLimitMax: 1, quiet: true }).app;
  const rl = await listen(rlApp);
  try {
    const first = await getJson(rl.url, '/v1/sections');
    assert.equal(first.status, 200);
    const second = await getJson(rl.url, '/v1/sections');
    assert.equal(second.status, 429);
    assert.equal(second.body.error.code, 'RATE_LIMITED');
  } finally {
    await new Promise((r) => rl.server.close(r));
  }
});
