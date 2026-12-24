// POST /api/cancel — cancela el cobro que el lector tenga en pantalla.
// Solo funciona mientras el lector espera la tarjeta o el PIN; SumUp no confirma el resultado.
'use strict';

const { authorize, sumup, readerPath, log } = require('../lib/sumup');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ code: 'method_not_allowed' });
  const cfg = authorize(req, res);
  if (!cfg) return;

  if (cfg.mode === 'demo') return res.status(200).json({ ok: true, demo: true });

  try {
    const r = await sumup(readerPath(cfg, '/terminate'), { method: 'POST' });
    log('checkout-terminate', { ok: r.ok, status: r.status });
    return res.status(200).json({ ok: r.ok });
  } catch (e) {
    return res.status(200).json({ ok: false });
  }
};
