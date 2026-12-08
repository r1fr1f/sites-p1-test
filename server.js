'use strict';

// Preview proxy diagnostics: records header NAMES, presence and lengths only.
// No header values, no cookies, no tokens are stored or printed.

const http = require('http');
const fs = require('fs');

const argPort = (() => {
  const i = process.argv.indexOf('--port');
  return i >= 0 ? Number(process.argv[i + 1]) : null;
})();
const PORT = Number(process.env.PORT || argPort || 3000);
const rec = [];
const seen = new Set();

const server = http.createServer((req, res) => {
  const h = req.headers;
  const auth = h.authorization || '';
  const cookie = h.cookie || '';
  const key = req.method + ' ' + req.url + ' ' + (h['user-agent'] || '');
  const entry = {
    ts: new Date().toISOString(),
    method: req.method,
    path: req.url,
    host: h.host || null,
    header_names: Object.keys(h).sort(),
    authorization_present: Boolean(auth),
    authorization_len: auth.length,
    authorization_is_bearer: /^Bearer\s/i.test(auth),
    cookie_present: Boolean(cookie),
    cookie_len: cookie.length,
    cookie_names: cookie.split(';').map(c => c.split('=')[0].trim()).filter(Boolean)
  };
  if (!seen.has(key + entry.ts.slice(0, 16))) {
    seen.add(key + entry.ts.slice(0, 16));
    rec.push(entry);
    try { fs.appendFileSync('req.log', JSON.stringify(entry) + '\n', { mode: 0o600 }); } catch (e) {}
  }

  if (req.url.startsWith('/__report')) {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(rec));
    return;
  }
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
    res.end('ok\n');
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end('<!doctype html><meta charset="utf-8"><title>Portal harness</title>' +
    '<h1>Portal harness</h1><p>headers: ' + Object.keys(h).sort().join(', ') + '</p>');
});

server.listen(PORT, () => {
  console.log('listening ' + PORT);
});
