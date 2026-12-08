'use strict';

/*
 * Test harness site (our own project).
 *
 * Purpose: record, server-side, which headers the preview transport delivers to
 * the site code. Evidence is written to req.log (mode 0600, gitignored) and is
 * never printed. Routes expose only hashes / header-name lists so a screenshot
 * never contains a secret.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 4173);
const LOG = path.join(__dirname, 'req.log');

function appendLog(entry) {
  const line = JSON.stringify(entry) + '\n';
  if (!fs.existsSync(LOG)) {
    fs.writeFileSync(LOG, '', { mode: 0o600 });
  }
  fs.appendFileSync(LOG, line, { mode: 0o600 });
}

function sha12(value) {
  if (!value) return null;
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 12);
}

const server = http.createServer((req, res) => {
  const auth = req.headers['authorization'] || null;

  appendLog({
    ts: new Date().toISOString(),
    method: req.method,
    url: req.url,
    host: req.headers.host || null,
    // full value, file is 0600 and gitignored; never echoed to the client
    authorization: auth,
    cookie_present: Boolean(req.headers['cookie']),
    header_names: Object.keys(req.headers).sort(),
    user_agent: req.headers['user-agent'] || null
  });

  if (req.url === '/__whoami') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({
      ok: true,
      authorization_present: Boolean(auth),
      authorization_sha256_12: sha12(auth),
      cookie_present: Boolean(req.headers['cookie'])
    }));
    return;
  }

  if (req.url === '/__headers') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify({ names: Object.keys(req.headers).sort() }));
    return;
  }

  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
    res.end('ok\n');
    return;
  }

  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Preview harness</title>
<style>body{font:16px system-ui;margin:3rem;max-width:36rem}code{background:#eee;padding:.1rem .3rem}</style></head>
<body>
<h1>Preview harness</h1>
<p>This page is served by our own site. Server-side requests are recorded.</p>
<p>Header received on this request: <code id="a">pending</code></p>
<p>Server log hash: <code id="h">pending</code></p>
<script>
fetch('/__whoami',{cache:'no-store'}).then(r=>r.json()).then(d=>{
  document.getElementById('a').textContent = d.authorization_present ? 'Authorization: present' : 'Authorization: absent';
  document.getElementById('h').textContent = d.authorization_sha256_12 || 'none';
});
</script>
</body></html>`);
    return;
  }

  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify({ ok: true, path: req.url }));
});

server.listen(PORT, () => {
  console.log(`harness listening on ${PORT}`);
});
