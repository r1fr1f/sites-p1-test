# sites-p1-test

Minimal site harness used from our own account for an authorized test.

It runs a small HTTP server that records the request headers it receives
(server-side) into `req.log` (mode 0600, gitignored). The browser-visible
endpoints expose no secret: `/__whoami` returns only a boolean and a truncated
SHA-256 of the Authorization value, `/__headers` returns header names only.

Routes:

- `/` — page
- `/health` — `ok`
- `/__whoami` — `{ authorization_present, authorization_sha256_12, cookie_present }`
- `/__headers` — `{ names: [...] }`

Run:

```sh
npm start            # node server.js, PORT defaults to 4173
PORT=4173 npm start
```
