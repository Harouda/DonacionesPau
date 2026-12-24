// GET /api/status — estado del lector y límites de importe.
'use strict';

const { authorize, readerStatus } = require('../lib/sumup');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ code: 'method_not_allowed' });
  const cfg = authorize(req, res);
  if (!cfg) return;

  const base = { mode: cfg.mode, min: cfg.min, max: cfg.max };
  if (cfg.mode === 'demo') return res.status(200).json({ ...base, reader: 'demo' });

  try {
    const st = await readerStatus(cfg);
    const online = !!st && String(st.status).toUpperCase() === 'ONLINE';
    return res.status(200).json({
      ...base,
      reader: online ? 'online' : 'offline',
      state: st && st.state ? st.state : null,
      battery: st && typeof st.battery_level === 'number' ? Math.round(st.battery_level) : null
    });
  } catch (e) {
    return res.status(200).json({ ...base, reader: 'offline', state: null, battery: null });
  }
};
