'use strict';

const $ = (id) => document.getElementById(id);
const TOKEN_KEY = 'adminToken';
const SHOWN = 25;

const euros  = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
const euros0 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const dayFmt   = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const timeFmt  = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid' });

let report  = null;
let request = 0;

// ── Periodos ────────────────────────────────────────────────────────────────
const iso = (d) => d.toISOString().slice(0, 10);

function presetRange(name) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
  const [y, m, d] = today.split('-').map(Number);
  if (name === 'week') return [iso(new Date(Date.UTC(y, m - 1, d - 6))), today];
  if (name === 'last') return [iso(new Date(Date.UTC(y, m - 2, 1))), iso(new Date(Date.UTC(y, m - 1, 0)))];
  if (name === 'year') return [`${y}-01-01`, today];
  return [iso(new Date(Date.UTC(y, m - 1, 1))), today];
}

function pick(name) {
  const [from, to] = presetRange(name);
  $('from').value = from;
  $('to').value = to;
  markPreset(name);
  load();
}

function markPreset(name) {
  document.querySelectorAll('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === name)));
}

// ── Carga ───────────────────────────────────────────────────────────────────
function showLogin(message = '') {
  $('panel').hidden = true;
  $('login').hidden = false;
  $('login-error').textContent = message;
  $('token').focus();
}

async function load() {
  const my = ++request;
  $('error').textContent = '';
  $('report').classList.add('loading');
  $('csv').disabled = true;
  const token = sessionStorage.getItem(TOKEN_KEY) || '';

  let resp = null, data = {};
  try {
    resp = await fetch(`/api/report?${new URLSearchParams({ from: $('from').value, to: $('to').value })}`,
      { headers: { 'X-Admin-Token': token }, cache: 'no-store' });
    data = await resp.json();
  } catch (e) { /* se trata abajo */ }
  if (my !== request) return;   // ya se ha pedido otro periodo

  if (resp && resp.status === 401) {
    sessionStorage.removeItem(TOKEN_KEY);
    return showLogin(token ? 'Clave incorrecta.' : '');
  }
  $('login').hidden = true;
  $('panel').hidden = false;
  $('report').classList.remove('loading');
  $('report').hidden = !(resp && resp.ok);
  if (!resp || !resp.ok) {
    report = null;
    $('error').textContent = data.message || 'No se han podido cargar las cuentas. Inténtalo de nuevo.';
    return;
  }
  report = data;
  render();
}

// ── Pantalla ────────────────────────────────────────────────────────────────
function row(cells) {
  const tr = document.createElement('tr');
  for (const [text, numeric] of cells) {
    const td = document.createElement('td');
    td.textContent = text;
    if (numeric) td.className = 'n';
    tr.append(td);
  }
  return tr;
}

function render() {
  const r = report;
  $('org').textContent = r.org;
  $('demo').hidden = !r.demo;
  $('total').textContent = euros.format(r.total);
  $('count').textContent = r.count;
  $('average').textContent = r.count ? euros.format(r.average) : '—';
  $('csv').disabled = !r.donations.length;

  const notes = ['Importe bruto, con devoluciones ya restadas y sin descontar la comisión de SumUp. No incluye efectivo.'];
  if (r.others) notes.push(`Hay ${r.others} cobros de la misma cuenta que no son donaciones del quiosco y no se cuentan.`);
  if (r.truncated) notes.push('Hay demasiadas operaciones y faltan las más antiguas: elige un periodo más corto.');
  $('notes').textContent = notes.join(' ');

  $('causes').replaceChildren(...(r.byCause.length
    ? r.byCause.map((c) => row([[c.name], [c.count, true], [euros.format(c.amount), true]]))
    : [row([['Sin donaciones en este periodo'], ['', true], ['', true]])]));
  $('donations').replaceChildren(...r.donations.slice(0, SHOWN).map((d) => row([
    [timeFmt.format(new Date(d.time))], [d.cause],
    [d.refunded ? `${euros.format(d.amount)} (devuelta)` : euros.format(d.amount), true]
  ])));
  $('more').textContent = r.donations.length > SHOWN
    ? `Se ven las ${SHOWN} últimas de ${r.donations.length}. El CSV las incluye todas.` : '';

  renderChart(r.byDay);
}

function niceMax(v) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 5, 10].map((k) => k * p).find((x) => x >= v);
}

function renderChart(byDay) {
  // Más de dos meses se agrupan por mes para que las barras se puedan leer.
  const monthly = byDay.length > 62;
  let points = byDay.map((d) => ({ label: dayFmt.format(new Date(d.day)), amount: d.amount }));
  if (monthly) {
    const months = new Map();
    for (const d of byDay) months.set(d.day.slice(0, 7), (months.get(d.day.slice(0, 7)) || 0) + d.amount);
    points = [...months].map(([m, amount]) => ({ label: monthFmt.format(new Date(`${m}-01`)), amount }));
  }
  $('chart-title').textContent = monthly ? 'Por mes' : 'Por día';

  const max = niceMax(Math.max(...points.map((p) => p.amount)));
  $('axis').replaceChildren(...[0, .5, 1].flatMap((f) => {
    const label = document.createElement('span');
    const line = document.createElement('i');
    label.textContent = euros0.format(max * f);
    label.style.top = line.style.top = `${220 * (1 - f)}px`;
    return [label, line];
  }));

  $('bars').setAttribute('aria-label', points.map((p) => `${p.label}: ${euros.format(p.amount)}`).join('; '));
  $('bars').replaceChildren(...points.map((p) => {
    const bar = document.createElement('div');
    const fill = document.createElement('i');
    bar.className = 'bar';
    fill.style.height = `${(p.amount / max) * 100}%`;
    bar.append(fill);
    const tip = () => {
      $('tip').textContent = `${p.label}: ${euros.format(p.amount)}`;
      $('tip').hidden = false;
      const half = $('tip').offsetWidth / 2;
      const x = 56 + bar.offsetLeft + bar.offsetWidth / 2;
      $('tip').style.left = `${Math.max(half, Math.min(x, $('bars').offsetWidth + 56 - half))}px`;
    };
    bar.addEventListener('pointerenter', tip);
    bar.addEventListener('pointerdown', tip);
    bar.addEventListener('pointerleave', () => { $('tip').hidden = true; });
    return bar;
  }));

  const marks = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])];
  $('ticks').replaceChildren(...marks.map((i) => {
    const s = document.createElement('span');
    s.textContent = points[i].label;
    return s;
  }));
}

// ── CSV (punto y coma y coma decimal: se abre directamente en Excel en español) ──
function csvCell(v) {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;   // que Excel no lo tome por una fórmula
  return /[";\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function downloadCsv() {
  const rows = [['Fecha', 'Causa', 'Importe (EUR)', 'Devuelta', 'Código SumUp']];
  for (const d of report.donations) {
    rows.push([timeFmt.format(new Date(d.time)), d.cause, d.amount.toFixed(2).replace('.', ','), d.refunded ? 'sí' : '', d.code]);
  }
  const text = '\ufeff' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = `donaciones${report.demo ? '-DEMO' : ''}_${report.from}_${report.to}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ── Eventos ─────────────────────────────────────────────────────────────────
document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.preset)));
$('filters').addEventListener('submit', (e) => { e.preventDefault(); markPreset(''); load(); });
$('csv').addEventListener('click', downloadCsv);
$('login').addEventListener('submit', (e) => {
  e.preventDefault();
  sessionStorage.setItem(TOKEN_KEY, $('token').value.trim());
  $('token').value = '';
  load();
});
$('logout').addEventListener('click', () => {
  sessionStorage.removeItem(TOKEN_KEY);
  request++;
  showLogin();
});

pick('month');
