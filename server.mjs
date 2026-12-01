import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { timingSafeEqual } from 'node:crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
const endpointNames = ['astro_details', 'planets', 'current_vdasha'];
const assetTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

async function loadEnv() {
  try {
    const lines = (await readFile(path.join(root, '.env'), 'utf8')).split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function validateBirth(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Enter valid birth details.');
  const out = {};
  const ranges = { day: [1, 31], month: [1, 12], year: [1800, 2100], hour: [0, 23], min: [0, 59], lat: [-90, 90], lon: [-180, 180], tzone: [-12, 14] };
  for (const [key, [min, max]] of Object.entries(ranges)) {
    const value = input[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(`Check ${key}: expected a number from ${min} to ${max}.`);
    if (['day', 'month', 'year', 'hour', 'min'].includes(key) && !Number.isInteger(value)) throw new Error(`Check ${key}: expected a whole number.`);
    out[key] = value;
  }
  const date = new Date(Date.UTC(out.year, out.month - 1, out.day));
  if (date.getUTCFullYear() !== out.year || date.getUTCMonth() !== out.month - 1 || date.getUTCDate() !== out.day) throw new Error('Enter a real calendar date.');
  return out;
}

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function providerCall(endpoint, birth) {
  const token = process.env.ASTROLOGY_ACCESS_TOKEN;
  const user = process.env.ASTROLOGY_USER_ID;
  const key = process.env.ASTROLOGY_API_KEY;
  const headers = { 'Accept-Language': 'en' };
  let body;
  if (token) {
    headers['x-astrologyapi-key'] = token;
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(birth);
  } else {
    headers.Authorization = `Basic ${Buffer.from(`${user}:${key}`).toString('base64')}`;
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = new URLSearchParams(Object.entries(birth).map(([k, v]) => [k, String(v)])).toString();
  }
  const response = await fetch(`https://json.astrologyapi.com/v1/${endpoint}`, { method: 'POST', headers, body, signal: AbortSignal.timeout(20000) });
  const content = await response.text();
  let data;
  try { data = JSON.parse(content); } catch { data = { message: 'The provider returned a non-JSON response.' }; }
  if (!response.ok) return { ok: false, status: response.status, error: typeof data?.message === 'string' ? data.message.slice(0, 300) : 'The provider rejected this request.' };
  return { ok: true, data };
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const previewUser = process.env.PREVIEW_USER;
    const previewPassword = process.env.PREVIEW_PASSWORD;
    if (previewUser && previewPassword) {
      const expected = Buffer.from(`Basic ${Buffer.from(`${previewUser}:${previewPassword}`).toString('base64')}`);
      const supplied = Buffer.from(req.headers?.authorization || '');
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
        res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="AstroVaish preview"', 'Cache-Control': 'no-store' });
        res.end('Authentication required');
        return;
      }
    }
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (req.method === 'GET' && pathname === '/api/status') {
      return send(res, 200, { configured: Boolean(process.env.ASTROLOGY_ACCESS_TOKEN || (process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY)), mode: process.env.ASTROLOGY_ACCESS_TOKEN ? 'Access token' : 'User ID + API key' });
    }
    if (req.method === 'POST' && pathname === '/api/chart') {
      if (!process.env.ASTROLOGY_ACCESS_TOKEN && !(process.env.ASTROLOGY_USER_ID && process.env.ASTROLOGY_API_KEY)) return send(res, 503, { error: 'Add AstrologyAPI credentials to .env, then restart the server.' });
      try {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 4096) return send(res, 413, { error: 'Request is too large.' });
        }
        const birth = validateBirth(JSON.parse(raw));
        const results = {};
        for (const endpoint of endpointNames) {
          try { results[endpoint] = await providerCall(endpoint, birth); }
          catch { results[endpoint] = { ok: false, error: 'Could not reach AstrologyAPI. Check the connection and try again.' }; }
        }
        return send(res, 200, { birth, results });
      } catch (error) {
        return send(res, 400, { error: error instanceof SyntaxError ? 'Invalid JSON request.' : error.message });
      }
    }
    if (req.method !== 'GET' || !['/', '/index.html', '/app.js', '/styles.css'].includes(pathname)) return send(res, 404, { error: 'Not found.' });
    const filename = pathname === '/' ? 'index.html' : pathname.slice(1);
    try {
      const data = await readFile(path.join(root, 'public', filename));
      res.writeHead(200, { 'Content-Type': assetTypes[path.extname(filename)], 'Cache-Control': 'no-store' });
      res.end(data);
    } catch { send(res, 404, { error: 'Not found.' }); }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await loadEnv();
  const port = Number(process.env.PORT) || 3000;
  if (process.env.RAILWAY_ENVIRONMENT && !(process.env.PREVIEW_USER && process.env.PREVIEW_PASSWORD)) {
    throw new Error('Set PREVIEW_USER and PREVIEW_PASSWORD before exposing this test page on Railway.');
  }
  const host = process.env.RAILWAY_ENVIRONMENT ? '0.0.0.0' : '127.0.0.1';
  createServer().listen(port, host, () => console.log(`AstroVaish test page listening on ${host}:${port}`));
}
