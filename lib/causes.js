// Causas de donación (kiosk.config.json).
//
// No hay base de datos: la causa viaja en la descripción del cobro y SumUp la
// devuelve en el historial (product_summary). De ahí salen las cuentas del panel.
'use strict';

const kiosk = require('../kiosk.config.json');

const PREFIX = 'Donación · ';
const LEGACY = 'Donación mezquita';   // descripción que se usaba antes de tener causas

const activeCauses = (cfg = kiosk) => cfg.causes.filter((c) => c.enabled !== false);

// Sin id se usa la primera causa activa; con un id desconocido o desactivado, null.
function findCause(id, cfg = kiosk) {
  const list = activeCauses(cfg);
  if (id === undefined || id === null || id === '') return list[0] || null;
  return list.find((c) => c.id === id) || null;
}

const describe = (cause) => PREFIX + cause.name.es;

// Descripción → nombre de la causa, o null si el cobro no es una donación del quiosco.
function causeFromDescription(text, cfg = kiosk) {
  const s = String(text || '').trim();
  if (s === LEGACY) return cfg.causes[0].name.es;
  return s.startsWith(PREFIX) ? s.slice(PREFIX.length) : null;
}

module.exports = { kiosk, activeCauses, findCause, describe, causeFromDescription };
