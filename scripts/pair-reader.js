// Vincula el lector Solo con la cuenta de SumUp y muestra su ID.
//
//   node scripts/pair-reader.js CODIGO     vincula (código de Conexiones → API → Conectar en el Solo)
//   node scripts/pair-reader.js --list     lista los lectores ya vinculados
//
// Necesita SUMUP_API_KEY y SUMUP_MERCHANT_CODE en .env
'use strict';

const path = require('path');
try { process.loadEnvFile(path.join(__dirname, '..', '.env')); } catch (e) { /* sin .env */ }

const apiKey   = (process.env.SUMUP_API_KEY || '').trim();
const merchant = (process.env.SUMUP_MERCHANT_CODE || '').trim();
const arg      = (process.argv[2] || '').trim();

async function call(method, body) {
  const resp = await fetch(`https://api.sumup.com/v0.1/merchants/${encodeURIComponent(merchant)}/readers`, {
    method,
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await resp.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { data = text; }
  return { ok: resp.ok, status: resp.status, data };
}

(async () => {
  if (!apiKey || !merchant) {
    console.error('Faltan SUMUP_API_KEY y SUMUP_MERCHANT_CODE en .env');
    process.exit(1);
  }
  if (!arg) {
    console.error('Uso: node scripts/pair-reader.js CODIGO   |   node scripts/pair-reader.js --list');
    process.exit(1);
  }

  if (arg === '--list') {
    const r = await call('GET');
    console.log(JSON.stringify(r.data, null, 2));
    process.exit(r.ok ? 0 : 1);
  }

  const r = await call('POST', { pairing_code: arg.toUpperCase(), name: 'Quiosco de donaciones' });
  if (!r.ok) {
    console.error(`SumUp ha rechazado la vinculación (HTTP ${r.status}):`);
    console.error(JSON.stringify(r.data, null, 2));
    console.error('El código caduca a los 5 minutos: genera uno nuevo en el Solo y repite.');
    process.exit(1);
  }
  console.log('Lector vinculado. Añade esta línea a .env (y a las variables del hosting):\n');
  console.log(`SUMUP_READER_ID=${r.data.id}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
