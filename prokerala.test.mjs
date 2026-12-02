import test from 'node:test';
import assert from 'node:assert/strict';
import { nakshatraFromLongitude, prokeralaAccessToken, prokeralaBirthParams, prokeralaConfigured, prokeralaGet, prokeralaPlanetRows, resetProkeralaTokenForTests } from './prokerala.mjs';

test('Prokerala configuration and birth parameters stay server-side and use ISO timezone', () => {
  assert.equal(prokeralaConfigured({ PROKERALA_CLIENT_ID:'id', PROKERALA_CLIENT_SECRET:'secret' }), true);
  assert.equal(prokeralaConfigured({ PROKERALA_CLIENT_ID:'id' }), false);
  assert.deepEqual(prokeralaBirthParams({ day:11, month:6, year:1981, hour:3, min:52, lat:9.37158, lon:78.83077, tzone:5.5 }), {
    ayanamsa:'1', coordinates:'9.37158,78.83077', datetime:'1981-06-11T03:52:00+05:30', la:'en'
  });
});

test('Prokerala planet positions are converted into Astrovaish chart rows', () => {
  const rows = prokeralaPlanetRows({ data:{ planet_position:[
    { name:'Ascendant', longitude:25.3, degree:25.3, rasi:{ id:0, name:'Mesha' } },
    { name:'Rahu', longitude:305.2, degree:5.2, rasi:{ id:10, name:'Kumbha' }, is_retrograde:true }
  ] } });
  assert.deepEqual(rows, [
    { name:'Ascendant', sign:'Aries', normDegree:25.3, fullDegree:25.3, nakshatra:'Bharani', pada:4, isRetro:false },
    { name:'Rahu', sign:'Aquarius', normDegree:5.2, fullDegree:305.2, nakshatra:'Dhanishta', pada:4, isRetro:true }
  ]);
});

test('Nakshatra and pada are derived deterministically from sidereal longitude', () => {
  assert.deepEqual(nakshatraFromLongitude(162.71), { nakshatra:'Hasta', pada:1 });
  assert.deepEqual(nakshatraFromLongitude(305.2), { nakshatra:'Dhanishta', pada:4 });
  assert.deepEqual(nakshatraFromLongitude(null), { nakshatra:null, pada:null });
});

test('Prokerala OAuth token is reused and API calls use Bearer authentication', async () => {
  resetProkeralaTokenForTests();
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url:String(url), options });
    if (String(url).endsWith('/token')) return { ok:true, async json() { return { access_token:'access-token', expires_in:3600 }; } };
    return { ok:true, async json() { return { status:'ok', data:{ kundli:true } }; } };
  };
  const env = { PROKERALA_CLIENT_ID:'client-id', PROKERALA_CLIENT_SECRET:'client-secret' };
  assert.equal(await prokeralaAccessToken(env, fetchImpl), 'access-token');
  const result = await prokeralaGet('astrology/kundli', { ayanamsa:1, coordinates:'9,78' }, env, fetchImpl);
  assert.equal(result.data.kundli, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.headers.Authorization, 'Bearer access-token');
  assert.match(calls[1].url, /\/v2\/astrology\/kundli\?/);
});
