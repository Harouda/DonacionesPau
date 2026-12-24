// POST /api/checkout  { amount, cause }  — envía el cobro al lector Solo.
// Responde { id }: el client_transaction_id con el que luego se consulta el resultado.
'use strict';

const { authorize, sumup, readerPath, parseAmount, sumupErrorType, log } = require('../lib/sumup');
const { findCause, describe } = require('../lib/causes');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ code: 'method_not_allowed' });
  const cfg = authorize(req, res);
  if (!cfg) return;

  const amount = parseAmount(req.body && req.body.amount, cfg);
  if (amount === null) {
    return res.status(400).json({
      code: 'invalid_amount',
      message: `El importe debe estar entre ${cfg.min} y ${cfg.max} €.`
    });
  }

  const cause = findCause(req.body.cause);
  if (!cause) return res.status(400).json({ code: 'invalid_cause', message: 'Esa causa no está disponible.' });

  if (cfg.mode === 'demo') {
    log('demo-checkout', { amount, cause: cause.id });
    return res.status(200).json({ id: `demo-${Date.now()}`, demo: true });
  }

  const body = {
    total_amount: { currency: cfg.currency, minor_unit: 2, value: Math.round(amount * 100) },
    description: describe(cause)
  };
  if (cfg.affiliateKey && cfg.appId) {
    body.affiliate = { app_id: cfg.appId, key: cfg.affiliateKey };
  }

  try {
    const r = await sumup(readerPath(cfg, '/checkout'), { method: 'POST', body });
    const id = r.body && (r.body.data || r.body).client_transaction_id;

    if (r.ok && id) {
      log('checkout-started', { amount, cause: cause.id, id });
      return res.status(200).json({ id });
    }

    const type = sumupErrorType(r.body);
    log('checkout-rejected', { amount, status: r.status, type, body: r.body });

    if (type === 'READER_OFFLINE') {
      return res.status(409).json({ code: 'reader_offline', message: 'El lector está apagado o sin conexión.' });
    }
    if (type === 'READER_BUSY') {
      return res.status(409).json({ code: 'reader_busy', message: 'El lector está ocupado. Inténtalo en unos segundos.' });
    }
    return res.status(502).json({ code: 'sumup_error', message: 'No se ha podido iniciar el cobro en el lector.' });
  } catch (e) {
    log('checkout-error', { amount, error: e.message });
    return res.status(502).json({ code: 'sumup_unreachable', message: 'No hay conexión con SumUp.' });
  }
};
