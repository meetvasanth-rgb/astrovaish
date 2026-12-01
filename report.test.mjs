import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKundliPdf } from './plain-report.mjs';

const birth = { day: 11, month: 6, year: 1981, hour: 3, min: 52, lat: 9.37158, lon: 78.83077, tzone: 5.5 };
const planets = [
  ['Ascendant', 'Aries', 1, 'Bharani', 25.35], ['Sun', 'Taurus', 2, 'Mrigashirsha', 26.33],
  ['Moon', 'Virgo', 6, 'Hasta', 12.71], ['Mars', 'Taurus', 2, 'Rohini', 10.47],
  ['Mercury', 'Gemini', 3, 'Ardra', 11.54], ['Jupiter', 'Virgo', 6, 'Uttara Phalguni', 7.15],
  ['Venus', 'Gemini', 3, 'Ardra', 13.33], ['Saturn', 'Virgo', 6, 'Uttara Phalguni', 9.43],
  ['Rahu', 'Cancer', 4, 'Pushya', 10.4], ['Ketu', 'Capricorn', 10, 'Shravana', 10.4]
].map(([name, sign, house, nakshatra, normDegree]) => ({ name, sign, house, nakshatra, normDegree }));

test('plain-language Kundli PDF is generated from cached chart-shaped data', async () => {
  const pdf = await buildKundliPdf({
    name: 'vasanthkumar', birth,
    results: {
      astro_details: { ok: true, data: { ascendant: 'Aries', sign: 'Virgo', Naksahtra: 'Hasta', Charan: 1 } },
      planets: { ok: true, data: planets },
      current_vdasha: { ok: true, data: {
        major: { planet: 'Jupiter', start: '31-5-2014', end: '31-5-2030' },
        minor: { planet: 'Moon', start: '30-9-2025', end: '30-1-2027' },
        sub_minor: { planet: 'Venus', start: '16-10-2026', end: '5-1-2027' }
      } }
    }
  });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pdf.length > 10_000);
  assert.ok((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length >= 70);
});
