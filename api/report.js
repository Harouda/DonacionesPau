// GET /api/report?from=AAAA-MM-DD&to=AAAA-MM-DD — cuentas para el panel de la junta.
// Usa ADMIN_TOKEN, distinto de la clave de la tablet: la tablet no puede ver las cuentas.
'use strict';

const { authorizeAdmin, sumup, log } = require('../lib/sumup');
const { kiosk, activeCauses, describe } = require('../lib/causes');
const { parseRange, fetchHistory, summarize, demoItems } = require('../lib/report');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ code: 'method_not_allowed' });
  const cfg = authorizeAdmin(req, res);
  if (!cfg) return;

  const q = req.query || {};
  const range = parseRange(String(q.from || ''), String(q.to || ''));
  if (!range) return res.status(400).json({ code: 'invalid_range', message: 'Elige un periodo válido, de un año como máximo.' });

  const tz = kiosk.timezone;
  res.setHeader('Cache-Control', 'no-store');

  if (cfg.mode === 'demo') {
    const items = demoItems(range, tz, activeCauses().map(describe));
    return res.status(200).json({ ...summarize(items, range, tz), org: kiosk.org.name, truncated: false, demo: true });
  }

  try {
    const { items, truncated } = await fetchHistory((path) => sumup(path), cfg.merchant, range, tz);
    return res.status(200).json({ ...summarize(items, range, tz), org: kiosk.org.name, truncated });
  } catch (e) {
    log('report-error', { error: e.message, status: e.status });
    const denied = e.status === 401 || e.status === 403;
    return res.status(502).json({
      code: 'sumup_error',
      message: denied ? 'La clave de SumUp no tiene permiso para leer el historial.' : 'SumUp no responde. Inténtalo de nuevo.'
    });
  }
};
