'use strict';
// Read-only design preview. It is independent of Next.js and product services.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const DEFAULT_HTML = path.join(__dirname, '../docs/design/game9k-design-review.html');
const HTML_PATHS = new Set(['/', '/index.html', '/game9k-design-review.html']);
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";

function parsePort(value = '3026') {
  if (!/^\d+$/.test(String(value))) throw new Error('Design review port must be an integer from 1 to 65535.');
  const port = Number(value);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('Design review port must be an integer from 1 to 65535.');
  return port;
}

function createDesignReviewServer({htmlPath = DEFAULT_HTML} = {}) {
  const server = http.createServer({maxHeaderSize: 8192}, async (req, res) => {
    // No origin/host allowlist: Arena's iframe preview uses a proxy hostname.
    // Do not add X-Frame-Options or frame-ancestors 'self' here.
    const headers = {
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Content-Security-Policy': CSP,
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    };
    function send(status, body, type = 'text/plain; charset=utf-8', extra = {}) {
      const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body);
      res.writeHead(status, {...headers, 'Content-Type': type, 'Content-Length': bytes.length, ...extra});
      res.end(req.method === 'HEAD' ? undefined : bytes);
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      req.resume();
      return send(405, 'Read-only design preview. Only GET and HEAD are supported.\n', undefined, {Allow: 'GET, HEAD'});
    }
    let pathname;
    try {
      if (!req.url.startsWith('/') || req.url.includes('\\')) throw new Error('Invalid path');
      pathname = new URL(req.url, 'http://design.invalid').pathname;
    } catch {
      return send(400, 'Invalid request path.\n');
    }
    // Deliberately not a general-purpose file server. No directory listings,
    // repo files, symlinks selected by URL, environment values or upload route.
    if (!HTML_PATHS.has(pathname) && pathname !== '/download' && pathname !== '/healthz') {
      return send(404, 'Design preview route not found.\n');
    }
    let html;
    try {
      html = await fs.readFile(htmlPath);
    } catch {
      return send(503, 'Design preview is temporarily unavailable.\n');
    }
    if (pathname === '/healthz') {
      const source = html.toString('utf8');
      return send(200, JSON.stringify({
        status: 'ok',
        artifact: 'game9k-design-review',
        designVersion: source.match(/<meta name="game9k-design-version" content="([\w.-]+)">/)?.[1] || 'unknown',
        screens: [...source.matchAll(/^screen\('/gm)].length,
        sha256: crypto.createHash('sha256').update(html).digest('hex'),
      }) + '\n', 'application/json; charset=utf-8');
    }
    return send(200, html, 'text/html; charset=utf-8', pathname === '/download'
      ? {'Content-Disposition': 'attachment; filename="game9k-design-review.html"'} : {});
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
  server.keepAliveTimeout = 3000;
  return server;
}

if (require.main === module) {
  let port;
  try {
    port = parsePort(process.env.DESIGN_REVIEW_PORT || '3026');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
  if (port) {
    const server = createDesignReviewServer();
    server.on('error', error => {
      console.error(error.code === 'EADDRINUSE' ? 'Design review port is already in use.' : 'Could not start design review.');
      process.exitCode = 1;
    });
    server.listen(port, '0.0.0.0', () => console.log(`Design review ready on 0.0.0.0:${port}. Static HTML only; no product backend.`));
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 5000).unref();
    });
  }
}

module.exports = {createDesignReviewServer, parsePort};
