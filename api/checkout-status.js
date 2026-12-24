// GET /api/checkout-status?id=<client_transaction_id> — resultado de un cobro.
// Responde { status: 'pending'|'successful'|'failed', found, reader_state }.
//
// No guarda nada en memoria: pregunta a SumUp por la transacción, así funciona
// igual en un servidor normal que en funciones serverless.
'use strict';

const { authorize, sumup, readerStatus, log } = require('../lib/sumup');

const ID_RE = /^[A-Za-z0-9_-]{6,80}$/;

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ code: 'method_not_allowed' });
  const cfg = authorize(req, res);
  if (!cfg) return;

  const id = String((req.query && req.query.id) || '');
  if (!ID_RE.test(id)) return res.status(400).json({ code: 'invalid_id' });

  if (cfg.mode === 'demo') {
    const started = Number(id.replace('demo-', ''));
    const done = Number.isFinite(started) && Date.now() - started >= 3000;
    return res.status(200).json({ status: done ? 'successful' : 'pending', found: true, reader_state: null, demo: true });
  }

  const txPath = `/v2.1/merchants/${encodeURIComponent(cfg.merchant)}/transactions?client_transaction_id=${encodeURIComponent(id)}`;

  // La transacción no existe en SumUp hasta que el donante acerca la tarjeta.
  // Mientras tanto, el estado del lector indica si sigue esperando o ha vuelto a reposo.
  const [tx, reader] = await Promise.all([
    sumup(txPath).catch(() => null),
    readerStatus(cfg).catch(() => null)
  ]);

  const readerState = reader && reader.state ? String(reader.state).toUpperCase() : null;
  const found = !!(tx && tx.ok && tx.body);
  const txStatus = found ? String(tx.body.status || '').toUpperCase() : '';

  let status = 'pending';
  if (txStatus === 'SUCCESSFUL') status = 'successful';
  else if (txStatus === 'FAILED' || txStatus === 'CANCELLED') status = 'failed';

  if (status !== 'pending') log('checkout-result', { id, status, txStatus });

  return res.status(200).json({ status, found, reader_state: readerState });
};
