'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const causes = require('../lib/causes');
const report = require('../lib/report');
const TZ = 'Europe/Madrid';

function call(handler, { method = 'GET', headers = {}, query = {}, body = {} } = {}) {
  return new Promise((resolve, reject) => {
    const res = {
      code: 200, setHeader() {},
      status(c) { this.code = c; return this; },
      json(data) { resolve({ status: this.code, data }); }
    };
    Promise.resolve(handler({ method, headers, query, body }, res)).catch(reject);
  });
}

function setEnv(vars) {
  for (const k of ['SUMUP_API_KEY', 'SUMUP_MERCHANT_CODE', 'SUMUP_READER_ID', 'SUMUP_DEMO', 'KIOSK_TOKEN', 'ADMIN_TOKEN', 'MAX_AMOUNT']) delete process.env[k];
  Object.assign(process.env, vars);
}
const LIVE = { SUMUP_API_KEY: 'x', SUMUP_MERCHANT_CODE: 'M1', SUMUP_READER_ID: 'rdr_1', KIOSK_TOKEN: 'tablet', ADMIN_TOKEN: 'una-clave-de-prueba-larga' };

const pay = (o) => ({ id: Math.random().toString(), type: 'PAYMENT', status: 'SUCCESSFUL', amount: 10, refunded_amount: 0,
  timestamp: '2026-03-10T12:00:00Z', product_summary: 'Donación · Mezquita', ...o });

test('causas: por defecto la primera; desconocidas y desactivadas se rechazan', () => {
  assert.equal(causes.findCause(undefined).id, 'general');
  assert.equal(causes.findCause('noexiste'), null);
  assert.equal(causes.findCause('zakat'), null);
});

test('causas: la descripción se recupera del historial, también la antigua', () => {
  for (const c of causes.kiosk.causes) assert.equal(causes.causeFromDescription(causes.describe(c)), c.name.es);
  assert.equal(causes.causeFromDescription('Donación mezquita'), 'Mezquita');
  assert.equal(causes.causeFromDescription('Café'), null);
});

test('fechas: medianoche de Madrid en invierno, verano y cambio de hora', () => {
  assert.equal(report.startOfDay('2026-01-15', TZ).toISOString(), '2026-01-14T23:00:00.000Z');
  assert.equal(report.startOfDay('2026-07-15', TZ).toISOString(), '2026-07-14T22:00:00.000Z');
  assert.equal(report.startOfDay('2026-03-29', TZ).toISOString(), '2026-03-28T23:00:00.000Z');
  assert.equal(report.startOfDay('2026-03-30', TZ).toISOString(), '2026-03-29T22:00:00.000Z');
});

test('periodos no válidos', () => {
  assert.ok(report.parseRange('2026-01-01', '2026-12-31'));
  assert.equal(report.parseRange('2026-02-30', '2026-03-01'), null);
  assert.equal(report.parseRange('2026-03-02', '2026-03-01'), null);
  assert.equal(report.parseRange('2024-01-01', '2026-01-01'), null);
});

test('resumen: devoluciones, otros cobros, fallidos y día local', () => {
  const s = report.summarize([
    pay({ amount: 0.1 }), pay({ amount: 0.2 }),
    pay({ amount: 20, refunded_amount: 5 }),
    pay({ amount: 50, status: 'REFUNDED' }),
    pay({ amount: 99, status: 'FAILED' }),
    pay({ amount: 99, type: 'REFUND' }),
    pay({ product_summary: 'Café' }),
    pay({ amount: 7, timestamp: '2026-03-09T23:30:00Z' })   // ya es día 10 en Madrid
  ], { from: '2026-03-10', to: '2026-03-11' }, TZ);
  assert.equal(s.total, 22.3);
  assert.equal(s.count, 4);
  assert.equal(s.others, 1);
  assert.deepEqual(s.byDay, [{ day: '2026-03-10', amount: 22.3 }, { day: '2026-03-11', amount: 0 }]);
  assert.deepEqual(s.byCause, [{ name: 'Mezquita', amount: 22.3, count: 4 }]);
});

test('historial: sigue las páginas, conserva los filtros y no duplica', async () => {
  const urls = [];
  const pages = [
    { items: [pay({ id: 'a' }), pay({ id: 'b' })], links: [{ rel: 'next', href: 'limit=2&newest_ref=b' }] },
    { items: [pay({ id: 'b' }), pay({ id: 'c' })], links: [] }
  ];
  const r = await report.fetchHistory(async (u) => { urls.push(u); return { ok: true, status: 200, body: pages[urls.length - 1] }; },
    'M1', { from: '2026-03-01', to: '2026-03-31' }, TZ);
  assert.deepEqual(r.items.map((i) => i.id), ['a', 'b', 'c']);
  assert.equal(r.truncated, false);
  const q = new URL(urls[1], 'https://x').searchParams;
  assert.equal(q.get('newest_ref'), 'b');
  assert.deepEqual(q.getAll('statuses[]'), ['SUCCESSFUL', 'REFUNDED']);
});

test('historial: un error de SumUp no se convierte en un total incompleto', async () => {
  await assert.rejects(report.fetchHistory(async () => ({ ok: false, status: 500 }), 'M1', { from: '2026-03-01', to: '2026-03-02' }, TZ));
});

test('panel: la clave de la tablet no sirve y hace falta ADMIN_TOKEN largo', async () => {
  const handler = require('../api/report');
  const query = { from: '2026-03-01', to: '2026-03-02' };
  setEnv(LIVE);
  assert.equal((await call(handler, { query })).status, 401);
  assert.equal((await call(handler, { query, headers: { 'x-admin-token': 'tablet' } })).status, 401);
  setEnv({ ...LIVE, ADMIN_TOKEN: 'corta' });
  assert.equal((await call(handler, { query, headers: { 'x-admin-token': 'corta' } })).status, 503);
});

test('cobro: importe y causa se validan, y SumUp recibe la descripción', async (t) => {
  const handler = require('../api/checkout');
  const headers = { 'x-kiosk-token': 'tablet' };
  setEnv(LIVE);
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    sent.push(JSON.parse(opts.body));
    return new Response(JSON.stringify({ data: { client_transaction_id: 'tx-1' } }), { status: 201 });
  });
  assert.equal((await call(handler, { method: 'POST', body: { amount: 10 } })).status, 401);
  assert.equal((await call(handler, { method: 'POST', headers, body: { amount: 0 } })).status, 400);
  assert.equal((await call(handler, { method: 'POST', headers, body: { amount: 10, cause: 'x' } })).status, 400);
  assert.equal(sent.length, 0);
  const ok = await call(handler, { method: 'POST', headers, body: { amount: 10, cause: 'general' } });
  assert.deepEqual(ok, { status: 200, data: { id: 'tx-1' } });
  assert.equal(sent[0].description, 'Donación · Mezquita');
  assert.equal(sent[0].total_amount.value, 1000);
});
