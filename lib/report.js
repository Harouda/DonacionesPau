// Cuentas del panel a partir del historial de transacciones de SumUp.
'use strict';

const { causeFromDescription } = require('./causes');

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;
const PAGE = 100;
const MAX_PAGES = 60;

// ── Fechas ──────────────────────────────────────────────────────────────────
const localDay = (date, tz) => new Intl.DateTimeFormat('en-CA', {
  timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'
}).format(date);

function isDay(s) {
  if (!DAY_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function addDays(day, n) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function offsetMs(ms, tz) {
  const p = {};
  for (const { type, value } of new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
  }).formatToParts(new Date(ms))) p[type] = Number(value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

// Medianoche local de un día, como instante UTC (respeta el cambio de hora).
function startOfDay(day, tz) {
  const wall = Date.parse(`${day}T00:00:00Z`);
  const guess = wall - offsetMs(wall, tz);
  return new Date(wall - offsetMs(guess, tz));
}

function parseRange(from, to) {
  if (!isDay(from) || !isDay(to) || from > to) return null;
  const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  return days <= MAX_DAYS ? { from, to } : null;
}

// ── Lectura del historial ───────────────────────────────────────────────────
// `get` recibe una ruta de la API y devuelve { ok, status, body }.
async function fetchHistory(get, merchant, { from, to }, tz) {
  const base = `/v2.1/merchants/${encodeURIComponent(merchant)}/transactions/history`;
  const query = new URLSearchParams([
    ['order', 'descending'],
    ['limit', String(PAGE)],
    ['oldest_time', startOfDay(from, tz).toISOString()],
    ['newest_time', startOfDay(addDays(to, 1), tz).toISOString()],
    ['types[]', 'PAYMENT'],
    ['statuses[]', 'SUCCESSFUL'],
    ['statuses[]', 'REFUNDED']
  ]);
  const seen = new Map();

  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await get(`${base}?${query}`);
    if (!r.ok || !r.body || !Array.isArray(r.body.items)) {
      throw Object.assign(new Error('history_failed'), { status: r.status });
    }
    const before = seen.size;
    for (const it of r.body.items) seen.set(it.id || it.transaction_id || it.transaction_code, it);

    const next = (r.body.links || []).find((l) => l.rel === 'next');
    if (!next || !next.href || seen.size === before) return { items: [...seen.values()], truncated: false };

    // El enlace trae la referencia de la página siguiente; se conservan nuestros filtros.
    const href = new URLSearchParams(next.href.slice(next.href.indexOf('?') + 1));
    for (const key of ['newest_ref', 'oldest_ref', 'newest_time', 'oldest_time']) {
      if (href.has(key)) query.set(key, href.get(key));
    }
  }
  return { items: [...seen.values()], truncated: true };
}

// ── Resumen ─────────────────────────────────────────────────────────────────
// Se suma en céntimos para que no aparezcan errores de coma flotante.
function netCents(it) {
  const amount = Math.round(Number(it.amount) * 100);
  const refunded = Math.round(Number(it.refunded_amount || 0) * 100);
  if (it.status === 'REFUNDED' && !refunded) return 0;
  return Math.max(amount - refunded, 0);
}

function summarize(items, { from, to }, tz) {
  const days = new Map();
  for (let d = from; d <= to; d = addDays(d, 1)) days.set(d, 0);
  const causes = new Map();
  const donations = [];
  let total = 0, count = 0, others = 0;

  for (const it of items) {
    if (it.type && it.type !== 'PAYMENT') continue;
    if (it.status !== 'SUCCESSFUL' && it.status !== 'REFUNDED') continue;
    const cause = causeFromDescription(it.product_summary);
    if (cause === null) { others++; continue; }
    const day = localDay(new Date(it.timestamp), tz);
    if (!days.has(day)) continue;

    const cents = netCents(it);
    donations.push({
      time: it.timestamp, day, cause, amount: cents / 100,
      refunded: Math.round(Number(it.amount) * 100) - cents > 0,
      code: it.transaction_code || ''
    });
    if (!cents) continue;

    total += cents; count++;
    days.set(day, days.get(day) + cents);
    const c = causes.get(cause) || { cents: 0, count: 0 };
    c.cents += cents; c.count++;
    causes.set(cause, c);
  }

  donations.sort((a, b) => (a.time < b.time ? 1 : -1));
  return {
    from, to,
    total: total / 100,
    count,
    average: count ? Math.round(total / count) / 100 : 0,
    others,
    byDay: [...days].map(([day, cents]) => ({ day, amount: cents / 100 })),
    byCause: [...causes].map(([name, c]) => ({ name, amount: c.cents / 100, count: c.count }))
      .sort((a, b) => b.amount - a.amount),
    donations
  };
}

// Datos inventados para el modo demo: siempre los mismos para un mismo día.
function demoItems({ from, to }, tz, causes, now = Date.now()) {
  const items = [];
  const amounts = [5, 5, 10, 10, 10, 20, 20, 50];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    let seed = Number(d.replaceAll('-', '')) % 2147483647;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 5; i++) rnd();
    const friday = new Date(`${d}T00:00:00Z`).getUTCDay() === 5;
    const n = Math.floor(rnd() * 5) + (friday ? 14 : 2);
    for (let i = 0; i < n; i++) {
      const t = startOfDay(d, tz).getTime() + (12 + rnd() * 9) * 3600000;
      const cause = causes[Math.floor(rnd() * causes.length)];
      const amount = amounts[Math.floor(rnd() * amounts.length)];
      if (t > now) continue;
      items.push({
        id: `${d}-${i}`, type: 'PAYMENT', status: 'SUCCESSFUL', amount, refunded_amount: 0,
        timestamp: new Date(t).toISOString(), transaction_code: `DEMO${d.replaceAll('-', '')}${i}`,
        product_summary: cause
      });
    }
  }
  return items;
}

module.exports = { localDay, addDays, startOfDay, parseRange, fetchHistory, summarize, demoItems };
