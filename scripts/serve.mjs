import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';

const root = resolve(process.argv[2] || 'vanilla');
const port = Number(process.argv[3] || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
const compressible = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.svg',
  '.webmanifest',
  '.txt',
  '.xml',
]);

function resolveFile(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
  const base = join(root, clean);
  if (!base.startsWith(root)) return null;
  const candidates = [base, `${base}.html`, join(base, 'index.html')];
  for (const c of candidates) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}

const BUILD = String(Date.now());

async function send(req, res, file, status = 200) {
  const ext = extname(file);
  const headers = { 'Content-Type': types[ext] || 'application/octet-stream' };
  if (ext === '.html' && !(req.headers.cookie || '').includes(`itm-build=${BUILD}`)) {
    headers['Clear-Site-Data'] = '"cache"';
    headers['Set-Cookie'] = `itm-build=${BUILD}; Path=/; SameSite=Lax`;
  }
  if (ext === '.woff2') headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else if (/[-.][A-Za-z0-9_]{8}\.(js|css)$/.test(file) && file.includes('dist'))
    headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else if (file.includes('data')) headers['Cache-Control'] = 'public, max-age=300';
  else headers['Cache-Control'] = 'no-cache';
  if (compressible.has(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    const body = gzipSync(await readFile(file));
    res.writeHead(status, {
      ...headers,
      'Content-Encoding': 'gzip',
      'Content-Length': body.length,
    });
    res.end(body);
    return;
  }
  res.writeHead(status, headers);
  createReadStream(file).pipe(res);
}

async function handleApi(req, res, url) {
  const own = join(root, 'api', 'news.js');
  const file = existsSync(own) ? own : join(root, '..', 'api', 'news.js');
  if (!existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end('{"error":"NOT_FOUND"}');
    return;
  }
  const mod = await import(pathToFileURL(file).href);
  const response = await mod.GET(new Request(url));
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname.startsWith('/api/news')) return await handleApi(req, res, url);
    const file = resolveFile(url.pathname);
    if (file) return await send(req, res, file);
    const notFound = join(root, '404.html');
    if (existsSync(notFound)) return await send(req, res, notFound, 404);
    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
}).listen(port, () => console.log(`serve: ${root} → http://localhost:${port}`));
