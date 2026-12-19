/**
 * Serves the production web build (dist/, from `npm run build:web`) on http://localhost:8081, as
 * a host serves it once deployed: `npm run serve:web` and `make app-prod`.
 *
 * The web output is "single": one index.html holds every route, so a page path that matches no
 * file (/profile, /match?id=...) gets index.html, and the router shows the page. `expo serve`
 * answers 404 there, which broke a reload or a notification opening /profile. A missing file
 * with an extension (/_expo/static/js/old.js) stays a 404, so a stale script never gets HTML.
 *
 * Local use only: no compression, no HTTPS. Plain Node, no dependency.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/**
 * The file of dist/ to send for a URL path, or null for a 404. A path leaving dist/ (..) is
 * refused; a page path without a matching file gets index.html.
 */
function resolveFile(root, urlPath, exists) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const file = path.join(root, path.normalize(decoded));
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  if (exists(file)) return file;
  if (path.extname(decoded) === '') return path.join(root, 'index.html');
  return null;
}

/** Cache headers: the hashed scripts forever, the rest (index.html, sw.js) always checked. */
function cacheControl(urlPath) {
  return urlPath.startsWith('/_expo/static/') ? 'public, max-age=31536000, immutable' : 'no-cache';
}

function serve(root, port) {
  const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
  const server = http.createServer((request, response) => {
    const urlPath = new URL(request.url, 'http://localhost').pathname;
    const file = resolveFile(root, urlPath, isFile);
    if (!file || !isFile(file)) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Not Found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'Cache-Control': cacheControl(urlPath),
    });
    if (request.method === 'HEAD') return response.end();
    fs.createReadStream(file).pipe(response);
  });
  server.listen(port, () => console.log(`Production web build: http://localhost:${port}`));
  return server;
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..', 'dist');
  if (!fs.existsSync(path.join(root, 'index.html'))) {
    console.error('No build in app/dist: run `npm run build:web` first (or `make app-prod`).');
    process.exit(1);
  }
  serve(root, Number(process.env.PORT) || 8081);
}

module.exports = { resolveFile, cacheControl };
