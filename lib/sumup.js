// Código compartido por los endpoints de /api: configuración, autorización
// del quiosco y llamadas a la API de SumUp (Cloud API para el lector Solo).
'use strict';

const crypto = require('crypto');

const env = (key) => (process.env[key] || '').trim();

function config() {
  const max = Number(env('MAX_AMOUNT'));
  return {
    apiKey:       env('SUMUP_API_KEY'),
    merchant:     env('SUMUP_MERCHANT_CODE'),
    reader:       env('SUMUP_READER_ID'),
    affiliateKey: env('SUMUP_AFFILIATE_KEY'),
    appId:        env('SUMUP_APP_ID'),
    currency:     env('SUMUP_CURRENCY') || 'EUR',
    kioskToken:   env('KIOSK_TOKEN'),
    adminToken:   env('ADMIN_TOKEN'),
    demo:         env('SUMUP_DEMO') === 'true',
    min:          1,
    max:          Number.isFinite(max) && max >= 1 ? max : 1000
  };
}

// 'live'  — hay credenciales de SumUp: se cobra de verdad.
// 'demo'  — SUMUP_DEMO=true y sin credenciales: pagos simulados.
// 'unconfigured' — ni una cosa ni la otra.
function mode(cfg = config()) {
  if (cfg.apiKey && cfg.merchant && cfg.reader) return 'live';
  if (cfg.demo) return 'demo';
  return 'unconfigured';
}

function sameToken(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Comprueba que la petición viene de la tablet (cabecera X-Kiosk-Token).
// Devuelve la configuración si todo está bien; si no, responde y devuelve null.
function authorize(req, res) {
  const cfg = config();
  const m = mode(cfg);

  if (m === 'unconfigured') {
    res.status(503).json({ code: 'not_configured', message: 'El servidor no tiene las credenciales de SumUp.' });
    return null;
  }
  // En modo real el token es obligatorio: sin él cualquiera podría lanzar cobros.
  if (m === 'live' && !cfg.kioskToken) {
    res.status(503).json({ code: 'kiosk_token_missing', message: 'Falta KIOSK_TOKEN en el servidor.' });
    return null;
  }
  if (cfg.kioskToken) {
    const sent = req.headers['x-kiosk-token'];
    if (!sent || !sameToken(sent, cfg.kioskToken)) {
      res.status(401).json({ code: 'unauthorized', message: 'Tablet no autorizada.' });
      return null;
    }
  }
  return { ...cfg, mode: m };
}

// Igual, pero para el panel de la junta (cabecera X-Admin-Token).
function authorizeAdmin(req, res) {
  const cfg = config();
  const m = mode(cfg);
  if (m === 'unconfigured') {
    res.status(503).json({ code: 'not_configured', message: 'El servidor no tiene las credenciales de SumUp.' });
    return null;
  }
  if (m === 'live' && cfg.adminToken.length < 16) {
    res.status(503).json({ code: 'admin_token_missing', message: 'Falta ADMIN_TOKEN en el servidor (mínimo 16 caracteres).' });
    return null;
  }
  if (cfg.adminToken) {
    const sent = req.headers['x-admin-token'];
    if (!sent || !sameToken(sent, cfg.adminToken)) {
      res.status(401).json({ code: 'unauthorized', message: 'Clave incorrecta.' });
      return null;
    }
  }
  return { ...cfg, mode: m };
}

async function sumup(path, { method = 'GET', body } = {}) {
  const cfg = config();
  const resp = await fetch(`https://api.sumup.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000)
  });
  const text = await resp.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = { raw: text }; }
  return { ok: resp.ok, status: resp.status, body: data };
}

const readerPath = (cfg, tail) =>
  `/v0.1/merchants/${encodeURIComponent(cfg.merchant)}/readers/${encodeURIComponent(cfg.reader)}${tail}`;

// Estado del lector: { status: 'ONLINE'|'OFFLINE', state: 'IDLE'|'WAITING_FOR_CARD'|…, battery_level, … }
async function readerStatus(cfg) {
  const r = await sumup(readerPath(cfg, '/status'));
  if (!r.ok || !r.body) return null;
  return r.body.data || r.body;
}

// Importe en euros → número con dos decimales, o null si no es válido.
function parseAmount(value, cfg) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n * 100) / 100;
  if (rounded < cfg.min || rounded > cfg.max) return null;
  return rounded;
}

function sumupErrorType(body) {
  if (!body) return '';
  const e = body.errors || body;
  return String(e.type || e.error_code || '').toUpperCase();
}

function log(event, data) {
  console.log(JSON.stringify({ t: new Date().toISOString(), event, ...data }));
}

module.exports = { config, mode, authorize, authorizeAdmin, sumup, readerPath, readerStatus, parseAmount, sumupErrorType, log };
