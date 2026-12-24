'use strict';

// Quiosco de donaciones: la tablet muestra esta pantalla y el cobro se hace
// en el lector SumUp Solo. Tocar una cantidad envía el cobro al lector.

const $ = (id) => document.getElementById(id);

const POLL_MS        = 1500;    // cada cuánto se pregunta por el resultado
const PAY_TIMEOUT_MS = 90000;   // tiempo máximo esperando la tarjeta
const THANKS_SECONDS = 8;
const KEYPAD_IDLE_MS = 30000;   // el teclado se cierra solo si nadie lo toca
const STATUS_MS      = 20000;
const LATE_CHECKS    = 10;      // consultas extra tras cancelar, por si la tarjeta ya se había leído
const IDLE_RESET_MS  = 45000;   // vuelve al idioma y la causa por defecto para el siguiente visitante

let limits  = { min: 1, max: 1000 };
let session = 0;      // cambia en cada intento de pago; invalida respuestas viejas
let paying  = false;
let payment = null;   // { id, amount } del cobro que está en el lector
const loadedAt = Date.now();

// ── Clave de la tablet ──────────────────────────────────────────────────────
// Se entrega una vez abriendo  /?key=CLAVE  y queda guardada en la tablet.
function store(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch (e) { /* almacenamiento no disponible */ }
  return null;
}

const params = new URLSearchParams(location.search);
if (params.get('key')) {
  store('kioskToken', params.get('key'));
  params.delete('key');
  const rest = params.toString();
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : ''));
}
const kioskToken = store('kioskToken') || '';

async function api(path, { method = 'GET', body } = {}) {
  const resp = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Kiosk-Token': kioskToken },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000)
  });
  let data = {};
  try { data = await resp.json(); } catch (e) { /* respuesta sin JSON */ }
  return { ok: resp.ok, status: resp.status, data };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Idioma, causas y datos de la mezquita (kiosk.config.json) ────────────────
let lang  = 'es';
let langs = ['es'];
let causes = [];
let cause  = null;

const t = (key, n) => (TEXTS[lang][key] || TEXTS.es[key] || '').replace('{n}', n);

function setLang(code) {
  lang = code;
  document.documentElement.lang = code;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('.lang').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === code)));
  document.querySelectorAll('.cause-name').forEach((el, i) => { el.textContent = causes[i].name[code] || causes[i].name.es; });
  setReader($('reader').dataset.state);
  renderAyah();
  renderKeypad();
  $('thanks-ayah').textContent = verse(THANKS_AYAH);
}

function setCause(c) {
  cause = c;
  document.querySelectorAll('.cause').forEach((b) => b.setAttribute('aria-pressed', String(!!c && b.dataset.cause === c.id)));
}

function button(className, data, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  Object.assign(b.dataset, data);
  b.addEventListener('click', onClick);
  return b;
}

function span(className, text) {
  const s = document.createElement('span');
  s.className = className;
  s.textContent = text;
  return s;
}

function applyConfig(cfg) {
  $('org-name').textContent = cfg.org.name;
  $('org-name-ar').textContent = cfg.org.nameAr;
  $('org-contact').textContent = cfg.org.contact;
  $('org-logo').src = cfg.org.logo;

  $('amounts').replaceChildren(...cfg.amounts.map((n) => {
    const b = button('amt', { amount: n }, () => startDonation(n));
    b.append(span('amt-n', n), span('amt-c', '€'));
    return b;
  }));

  langs = cfg.languages.filter((l) => TEXTS[l]);
  if (!langs.length) langs = ['es'];
  $('langs').replaceChildren(...langs.map((l) => {
    const b = button('lang', { lang: l }, () => setLang(l));
    b.lang = l;
    b.textContent = LANG_NAMES[l];
    return b;
  }));
  $('langs').hidden = langs.length < 2;

  // Con una sola causa no hay nada que elegir.
  causes = cfg.causes.filter((c) => c.enabled !== false);
  $('causes-list').replaceChildren(...causes.map((c) => {
    const b = button('cause', { cause: c.id }, () => setCause(c));
    const ar = span('ar', c.name.ar || '');
    ar.lang = 'ar';
    ar.dir = 'rtl';
    b.append(span('cause-name', ''), ar);
    return b;
  }));
  $('causes').hidden = causes.length < 2;
  $('app').classList.toggle('has-causes', causes.length > 1);

  setCause(causes[0] || null);
  setLang(langs[0]);
}

async function loadConfig() {
  try {
    const r = await fetch('/kiosk.config.json', { cache: 'no-store' });
    if (r.ok) applyConfig(await r.json());
  } catch (e) { /* se queda lo que trae index.html */ }
}

// Cada visitante empieza de cero.
function resetVisitor() {
  if (causes.length) setCause(causes[0]);
  if (lang !== langs[0]) setLang(langs[0]);
}
let idleTimer = null;
function armIdleReset() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (paying || document.querySelector('.screen.on')) armIdleReset();
    else resetVisitor();
  }, IDLE_RESET_MS);
}
document.addEventListener('pointerdown', armIdleReset);

// ── Capas ───────────────────────────────────────────────────────────────────
function show(id) { const el = $(id); el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); }
function hide(id) { const el = $(id); el.classList.remove('on'); el.setAttribute('aria-hidden', 'true'); }

function toast(msg, kind = '', ms = 6000) {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  $('toasts').replaceChildren(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, ms);
}

// ── Aleyas ──────────────────────────────────────────────────────────────────
const ayahs = [
  { ar: 'مَثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنبَتَتْ سَبْعَ سَنَابِلَ',
    es: 'El ejemplo de quienes gastan sus bienes en el camino de Al-lah: como una semilla que produce siete espigas… (2:261)' },
  { ar: 'الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ بِاللَّيْلِ وَالنَّهَارِ سِرًّا وَعَلَانِيَةً فَلَهُمْ أَجْرُهُمْ عِندَ رَبِّهِمْ',
    es: 'Los que gastan sus bienes noche y día, en secreto y en público, tendrán su recompensa junto a su Señor. (2:274)' },
  { ar: 'لَن تَنَالُوا الْبِرَّ حَتَّىٰ تُنفِقُوا مِمَّا تُحِبُّونَ',
    es: 'No alcanzaréis la piedad hasta que no gastéis de lo que amáis. (3:92)' },
  { ar: 'إِنَّ الْمُصَّدِّقِينَ وَالْمُصَّدِّقَاتِ وَأَقْرَضُوا اللَّهَ قَرْضًا حَسَنًا يُضَاعَفُ لَهُمْ وَلَهُمْ أَجْرٌ كَرِيمٌ',
    es: 'A los hombres y mujeres que dan limosna y hacen a Al-lah un préstamo generoso, se les multiplicará y tendrán una recompensa generosa. (57:18)' },
  { ar: 'وَمَا تُنفِقُوا مِنْ خَيْرٍ فَإِنَّ اللَّهَ بِهِ عَلِيمٌ',
    es: 'Todo bien que gastéis, Al-lah lo conoce. (2:273)' }
];
const THANKS_AYAH = 'Lo que gastéis en caridad, Él os lo restituirá. Él es el mejor de los proveedores. (34:39)';
let ayahIndex = 0;

// Solo hay traducción española revisada. En otros idiomas se muestra la referencia
// en lugar de una traducción improvisada del Corán.
const verse = (es) => (lang === 'es' ? es : `${t('quran')} ${es.match(/\((\d+:\d+)\)$/)[1]}`);

function renderAyah() {
  $('ayah-ar').textContent = ayahs[ayahIndex].ar;
  $('ayah-es').textContent = verse(ayahs[ayahIndex].es);
}
function rotateAyah() {
  const box = $('ayah-ar').parentElement;
  box.classList.add('fade');
  setTimeout(() => {
    ayahIndex = (ayahIndex + 1) % ayahs.length;
    renderAyah();
    box.classList.remove('fade');
  }, 500);
}
renderAyah();
setInterval(rotateAyah, 12000);

// ── Estado del lector ───────────────────────────────────────────────────────
function setReader(state) {
  $('reader').dataset.state = state;
  $('reader-label').textContent = t('r_' + state);
  const off = state === 'offline';
  $('app').classList.toggle('reader-off', off);
  $('notice').hidden = !off;
  if (off) $('notice').textContent = t('readerOff');
  $('demo-flag').hidden = state !== 'demo';
}

function showSetup(title, html) {
  $('setup-title').textContent = title;
  $('setup-msg').innerHTML = html;
  show('setup');
}

async function checkStatus() {
  if (paying) return;
  let r;
  try { r = await api('/api/status'); } catch (e) { setReader('offline'); return; }

  if (r.status === 401) {
    return showSetup('Tablet sin autorizar',
      'Abre esta página una vez con la clave del quiosco:<br><code>' + location.origin + '/?key=TU_CLAVE</code>');
  }
  if (r.status === 503) {
    return showSetup('Servidor sin configurar',
      r.data.code === 'kiosk_token_missing'
        ? 'Falta la variable <code>KIOSK_TOKEN</code> en el servidor.'
        : 'Faltan las credenciales de SumUp en el servidor. Revisa el README.');
  }
  hide('setup');
  if (!r.ok) { setReader('offline'); return; }

  if (r.data.min && r.data.max) limits = { min: r.data.min, max: r.data.max };
  setReader(r.data.reader === 'online' ? 'online' : r.data.reader === 'demo' ? 'demo' : 'offline');
}

// ── Pago ────────────────────────────────────────────────────────────────────
const fmt = (n) => String(n).replace('.', ',');

function setPhase(text) { $('pay-phase').textContent = text; }

function endPay() {
  paying = false;
  payment = null;
  hide('pay');
}

async function startDonation(amount) {
  if (paying) return;
  paying = true;
  const my = ++session;
  const causeId = cause ? cause.id : undefined;

  hide('keypad');
  $('pay-amount').textContent = fmt(amount);
  $('pay-cause').hidden = causes.length < 2;
  $('pay-cause').textContent = cause ? `${cause.name[lang] || cause.name.es} · ${cause.name.ar || ''}` : '';
  setPhase(t('connecting'));
  show('pay');

  let r = null;
  try { r = await api('/api/checkout', { method: 'POST', body: { amount, cause: causeId } }); } catch (e) { /* sin red */ }

  if (my !== session) {
    // Se canceló mientras se enviaba: si el cobro llegó al lector, se retira.
    if (!r || r.ok) api('/api/cancel', { method: 'POST' }).catch(() => {});
    if (r && r.ok && r.data.id) watchCancelled(r.data.id, amount, my + 1);
    return;
  }
  if (!r || !r.ok || !r.data.id) {
    // Sin respuesta clara el cobro puede haber llegado al lector igualmente: se retira.
    if (!r || r.status >= 500) api('/api/cancel', { method: 'POST' }).catch(() => {});
    endPay();
    const code = r && r.data && r.data.code;
    toast(code === 'reader_offline' || code === 'reader_busy' ? t('e_' + code)
      : code && code !== 'sumup_unreachable' ? t('e_start') : t('e_network'));
    checkStatus();
    return;
  }

  payment = { id: r.data.id, amount };
  setPhase(t('waiting'));
  const result = await waitForResult(r.data.id, my);
  if (my !== session) return;   // cancelado por el donante

  endPay();
  if (result === 'successful') return showThanks(amount);
  if (result === 'failed')  toast(t('failed'));
  if (result === 'timeout') toast(t('timeout'), 'warn');
  if (result === 'unconfirmed') {
    toast(t('unconfirmed'), 'warn', 9000);
  }
  checkStatus();
}

// Pregunta al servidor hasta que el cobro termina.
async function waitForResult(id, my) {
  const started = Date.now();
  let idlePolls = 0;

  while (my === session) {
    await sleep(POLL_MS);
    if (my !== session) return 'cancelled';

    if (Date.now() - started > PAY_TIMEOUT_MS) {
      // Antes de invitar a repetir, se comprueba que no se haya cobrado en el último momento.
      setPhase(t('checking'));
      await api('/api/cancel', { method: 'POST' }).catch(() => {});
      return (await lateResult(id, 4, () => my === session)) || 'timeout';
    }

    let r;
    try { r = await api('/api/checkout-status?id=' + encodeURIComponent(id)); } catch (e) { continue; }
    if (!r.ok) continue;

    const { status, found, reader_state: readerState } = r.data;
    if (status === 'successful' || status === 'failed') return status;

    if (readerState === 'WAITING_FOR_PIN') setPhase(t('pin'));
    else if (found) setPhase(t('processing'));
    else if (readerState === 'WAITING_FOR_CARD') setPhase(t('waiting'));

    // El lector ha vuelto a reposo y SumUp no tiene ninguna transacción:
    // alguien canceló en el propio lector (o el cobro caducó).
    if (!found && readerState === 'IDLE' && Date.now() - started > 8000) {
      if (++idlePolls >= 4) return 'unconfirmed';
    } else {
      idlePolls = 0;
    }
  }
  return 'cancelled';
}

// SumUp no confirma las cancelaciones: si la tarjeta ya se había leído, el cobro
// sale adelante. Se sigue consultando un rato para no dejar una donación sin respuesta.
async function lateResult(id, checks, stillValid) {
  for (let i = 0; i < checks; i++) {
    await sleep(POLL_MS);
    if (!stillValid()) return null;
    try {
      const r = await api('/api/checkout-status?id=' + encodeURIComponent(id));
      if (r.ok && (r.data.status === 'successful' || r.data.status === 'failed')) return r.data.status;
    } catch (e) { /* sin red: se reintenta */ }
  }
  return null;
}

async function watchCancelled(id, amount, mySession) {
  if (id.startsWith('demo-')) return;   // los pagos simulados se aprueban siempre
  const result = await lateResult(id, LATE_CHECKS, () => session === mySession && !paying);
  if (result === 'successful') { hide('keypad'); showThanks(amount); }
}

function cancelPay() {
  if (!paying) return;
  const cancelled = payment;
  session++;          // invalida el intento en curso
  endPay();
  api('/api/cancel', { method: 'POST' }).catch(() => {});
  if (cancelled) watchCancelled(cancelled.id, cancelled.amount, session);
}

// ── Gracias ─────────────────────────────────────────────────────────────────
let thanksTimer = null;

function showThanks(amount) {
  $('thanks-amount').textContent = `${fmt(amount)} €`;
  $('thanks-amount-ar').textContent = fmt(amount);
  let left = THANKS_SECONDS;
  $('thanks-count').textContent = left;
  show('thanks');
  confetti();

  clearInterval(thanksTimer);
  thanksTimer = setInterval(() => {
    left--;
    $('thanks-count').textContent = Math.max(left, 0);
    if (left <= 0) closeThanks();
  }, 1000);
}

function closeThanks() {
  clearInterval(thanksTimer);
  hide('thanks');
  resetVisitor();
  checkStatus();
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#dcb75f', '#0b4a54', '#136775', '#a87d22', '#37c67a'];
  for (let i = 0; i < 50; i++) {
    const el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = `${Math.random() * 100}%`;
    el.style.background = colors[i % colors.length];
    document.body.appendChild(el);
    const duration = 2200 + Math.random() * 1600;
    el.animate([
      { transform: `translate(0,0) rotate(${Math.random() * 360}deg)`, opacity: 1 },
      { transform: `translate(${Math.random() * 240 - 120}px, ${innerHeight + 60}px) rotate(${Math.random() * 900}deg)`, opacity: .8 }
    ], { duration, delay: Math.random() * 400, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'forwards' })
      .onfinish = () => el.remove();
  }
}

// ── Teclado de otra cantidad ────────────────────────────────────────────────
let typed = '';
let keypadTimer = null;

function armKeypadTimer() {
  clearTimeout(keypadTimer);
  keypadTimer = setTimeout(closeKeypad, KEYPAD_IDLE_MS);
}

function renderKeypad() {
  const n = Number(typed || 0);
  const valid = n >= limits.min && n <= limits.max;
  $('keypad-value').textContent = typed || '0';
  $('keypad-display').dataset.empty = typed ? 'false' : 'true';
  $('keypad-ok').disabled = !valid;
  $('keypad-ok').textContent = valid ? `${t('donate')} ${typed} €` : t('donate');
  $('keypad-hint').textContent = typed && n > limits.max ? t('max', limits.max) : '';
}

function openKeypad() {
  typed = '';
  renderKeypad();
  show('keypad');
  armKeypadTimer();
}

function closeKeypad() {
  clearTimeout(keypadTimer);
  hide('keypad');
}

function pressKey(key) {
  armKeypadTimer();
  if (key === 'clear') typed = '';
  else if (key === 'back') typed = typed.slice(0, -1);
  else if (typed.length < String(limits.max).length && !(typed === '' && key === '0')) typed += key;
  renderKeypad();
}

// ── Eventos ─────────────────────────────────────────────────────────────────
document.querySelectorAll('.amt').forEach((btn) => {
  btn.addEventListener('click', () => startDonation(Number(btn.dataset.amount)));
});
$('other-btn').addEventListener('click', openKeypad);
$('keypad-close').addEventListener('click', closeKeypad);
$('keypad').addEventListener('click', (e) => { if (e.target === $('keypad')) closeKeypad(); });
document.querySelectorAll('.key').forEach((btn) => {
  btn.addEventListener('click', () => pressKey(btn.dataset.key));
});
$('keypad-ok').addEventListener('click', () => {
  const n = Number(typed);
  if (n >= limits.min && n <= limits.max) startDonation(n);
});
$('pay-cancel').addEventListener('click', cancelPay);
$('thanks-close').addEventListener('click', closeThanks);

// Nada de menús contextuales ni arrastres en una pantalla pública.
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dragstart', (e) => e.preventDefault());

// ── Mantener la pantalla encendida ──────────────────────────────────────────
async function keepAwake() {
  try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) { /* no permitido */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { keepAwake(); checkStatus(); }
});

// ── Arranque ────────────────────────────────────────────────────────────────
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

keepAwake();
const configured = loadConfig();
checkStatus();
setInterval(checkStatus, STATUS_MS);

// Recarga de madrugada para coger versiones nuevas sin tocar la tablet.
setInterval(() => {
  const idle = !paying && !document.querySelector('.screen.on');
  if (idle && Date.now() - loadedAt > 6 * 3600 * 1000 && new Date().getHours() === 4) location.reload();
}, 10 * 60 * 1000);

// Vista previa de pantallas sin cobrar nada:  /#preview=pay | thanks | keypad
configured.then(() => {
  const preview = (location.hash.match(/preview=(\w+)/) || [])[1];
  if (preview === 'pay')    { $('pay-amount').textContent = '20'; setPhase(t('waiting')); show('pay'); }
  if (preview === 'thanks') { showThanks(20); clearInterval(thanksTimer); }
  if (preview === 'keypad') { openKeypad(); pressKey('3'); pressKey('5'); clearTimeout(keypadTimer); }
});
