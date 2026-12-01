import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createPremiumReport, createServer, geocodePlace, searchPlaces, validateBirth } from './server.mjs';

const birth = { day: 11, month: 6, year: 1981, hour: 3, min: 52, lat: 9.37158, lon: 78.83077, tzone: 5.5 };

test('birth validation accepts complete details and rejects invalid dates', () => {
  assert.deepEqual(validateBirth(birth), birth);
  assert.throws(() => validateBirth({ ...birth, day: 31, month: 2 }), /real calendar date/);
  assert.throws(() => validateBirth({ ...birth, lat: 100 }), /Check lat/);
});

test('place names are converted into coordinates before calculation', async () => {
  const result = await geocodePlace('Ramanathapuram, Tamil Nadu, India', async url => {
    assert.match(String(url), /city=Ramanathapuram/);
    assert.match(String(url), /state=Tamil\+Nadu/);
    assert.match(String(url), /country=India/);
    return { ok: true, async json() { return [{ display_name: 'Ramanathapuram, Tamil Nadu, India', category: 'place', type: 'town', lat: '9.37158', lon: '78.83077' }]; } };
  });
  assert.deepEqual(result, { place: 'Ramanathapuram, Tamil Nadu, India', lat: 9.37158, lon: 78.83077 });
});

test('birth-place suggestions return readable names and coordinates', async () => {
  const places = await searchPlaces('Ramanathapuram', async url => {
    assert.match(String(url), /name=Ramanathapuram/);
    return { ok: true, async json() { return { results: [{ name: 'Ramanathapuram', admin2: 'Ramanathapuram', admin1: 'Tamil Nadu', country: 'India', latitude: 9.3652, longitude: 78.8343 }] }; } };
  });
  assert.deepEqual(places, [{ place: 'Ramanathapuram, Tamil Nadu, India', lat: 9.3652, lon: 78.8343 }]);
});

test('premium Kundli request uses the white-label 150-page endpoint', async () => {
  const report = await createPremiumReport({
    name: 'Vasanthkumar', gender: 'male', birth: { ...birth, place: 'Ramanathapuram, Tamil Nadu, India' }
  }, async (url, options) => {
    assert.equal(url, 'https://pdf.astrologyapi.com/v1/premium_kundli_report');
    assert.match(options.headers.Authorization, /^Basic /);
    const body = new URLSearchParams(options.body);
    assert.equal(body.get('chart_style'), 'SOUTH_INDIAN');
    assert.equal(body.get('company_name'), 'Astrovaish');
    assert.equal(body.get('place'), 'Ramanathapuram, Tamil Nadu, India');
    return { ok: true, status: 200, async text() { return JSON.stringify({ response: { pdf_url: 'https://example.com/premium.pdf' } }); } };
  }, { ASTROLOGY_USER_ID: 'user', ASTROLOGY_API_KEY: 'key' });
  assert.deepEqual(report, { pdfUrl: 'https://example.com/premium.pdf', name: 'Vasanthkumar' });
});

test('server serves the page and requests credentials before an upstream call', async () => {
  const token = process.env.ASTROLOGY_ACCESS_TOKEN;
  const user = process.env.ASTROLOGY_USER_ID;
  const key = process.env.ASTROLOGY_API_KEY;
  delete process.env.ASTROLOGY_ACCESS_TOKEN;
  delete process.env.ASTROLOGY_USER_ID;
  delete process.env.ASTROLOGY_API_KEY;
  const server = createServer();
  const request = (method, url) => new Promise(resolve => {
    const response = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(body) { resolve({ status: this.status, body: String(body) }); }
    };
    server.emit('request', { method, url }, response);
  });
  try {
    const page = await request('GET', '/');
    assert.equal(page.status, 200);
    assert.match(page.body, /AstroVaish/);
    const status = JSON.parse((await request('GET', '/api/status')).body);
    assert.equal(status.configured, false);
    const response = await request('POST', '/api/chart');
    assert.equal(response.status, 503);
    assert.match(JSON.parse(response.body).error, /credentials/);
  } finally {
    if (token !== undefined) process.env.ASTROLOGY_ACCESS_TOKEN = token;
    if (user !== undefined) process.env.ASTROLOGY_USER_ID = user;
    if (key !== undefined) process.env.ASTROLOGY_API_KEY = key;
  }
});

test('preview login protects the webpage and API routes', async () => {
  process.env.PREVIEW_USER = 'reviewer';
  process.env.PREVIEW_PASSWORD = 'test-secret';
  const server = createServer();
  const request = (url, authorization) => new Promise(resolve => {
    const response = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(body) { resolve({ status: this.status, headers: this.headers, body: String(body) }); }
    };
    server.emit('request', { method: 'GET', url, headers: authorization ? { authorization } : {} }, response);
  });
  try {
    assert.equal((await request('/')).status, 401);
    assert.equal((await request('/api/status')).status, 401);
    const authorization = `Basic ${Buffer.from('reviewer:test-secret').toString('base64')}`;
    assert.equal((await request('/', authorization)).status, 200);
  } finally {
    delete process.env.PREVIEW_USER;
    delete process.env.PREVIEW_PASSWORD;
  }
});

test('report download works from the browser-held chart after a server restart', async () => {
  const server = createServer();
  const payload = JSON.stringify({
    name: 'Download Test', birth,
    results: {
      astro_details: { ok: true, data: { ascendant: 'Aries', sign: 'Virgo', Naksahtra: 'Hasta', Charan: 1 } },
      planets: { ok: true, data: [] }, current_vdasha: { ok: true, data: {} }
    }
  });
  const response = await new Promise(resolve => {
    const request = Readable.from([payload]);
    Object.assign(request, { method: 'POST', url: '/api/report', headers: {} });
    const chunks = [];
    const result = {
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      write(chunk) { chunks.push(Buffer.from(chunk)); },
      end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)); resolve({ status: this.status, headers: this.headers, body: Buffer.concat(chunks) }); }
    };
    server.emit('request', request, result);
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers['Content-Type'], 'application/pdf');
  assert.equal(response.body.subarray(0, 5).toString(), '%PDF-');
});
