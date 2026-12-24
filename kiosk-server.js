// Servidor local sin dependencias: sirve la interfaz y los endpoints de /api.
// Sirve para probar en el ordenador y para alojarlo en cualquier hosting Node.
// En Vercel no se usa: allí cada archivo de /api es una función por sí mismo.
//
//   node kiosk-server.js        (lee las variables de .env si existe)
'use strict';

const http = require('http');
const fs   = require('fs');
const path = require('path');

const ROOT = __dirname;
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch (e) { /* sin .env: se usan las variables del sistema */ }

const routes = {
  '/api/status':          require('./api/status'),
  '/api/checkout':        require('./api/checkout'),
  '/api/checkout-status': require('./api/checkout-status'),
  '/api/cancel':          require('./api/cancel'),
  '/api/report':          require('./api/report')
};

// Solo se sirven los archivos de la interfaz, nada más del proyecto.
const STATIC_FILES = new Set(['/index.html', '/offline.html', '/styles.css', '/script.js', '/i18n.js', '/sw.js', '/manifest.json',
  '/kiosk.config.json', '/admin.html', '/admin.css', '/admin.js']);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.webp': 'image/webp',
  '.svg':  'image/svg+xml'
};

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10000) { raw = ''; req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function serveStatic(pathname, res) {
  const p = pathname === '/' ? '/index.html' : pathname;
  const allowed = STATIC_FILES.has(p) || /^\/images\/[\w.-]+\.(png|jpg|svg|webp)$/.test(p);
  if (!allowed) { res.writeHead(404); return res.end('No encontrado'); }

  fs.readFile(path.join(ROOT, p), (err, data) => {
    if (err) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(p)] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}

// Mismas cabeceras de seguridad que en Vercel.
const HEADERS = require('./vercel.json').headers[0].headers;

const server = http.createServer(async (req, res) => {
  for (const h of HEADERS) res.setHeader(h.key, h.value);
  const url = new URL(req.url, 'http://localhost');
  const handler = routes[url.pathname];

  if (!handler) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serveStatic(url.pathname, res);
  }

  // Misma forma de req/res que dan las funciones de Vercel.
  req.query = Object.fromEntries(url.searchParams);
  req.body  = req.method === 'POST' ? await readJsonBody(req) : {};
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(obj));
  };

  try {
    await handler(req, res);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.status(500).json({ code: 'server_error' });
  }
});

const port = Number(process.env.PORT) || 4242;
server.listen(port, () => {
  const { config, mode } = require('./lib/sumup');
  const cfg = config();
  const m = mode(cfg);
  console.log(`Quiosco de donaciones — http://localhost:${port}`);
  console.log(`  Modo: ${m === 'live' ? 'REAL (lector ' + cfg.reader + ')' : m === 'demo' ? 'DEMO (pagos simulados)' : 'SIN CONFIGURAR — revisa .env'}`);
  if (m === 'live' && !cfg.kioskToken) console.log('  AVISO: falta KIOSK_TOKEN; los cobros están bloqueados hasta que lo definas.');
});
