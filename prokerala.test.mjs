import test from 'node:test';
import assert from 'node:assert/strict';
import { nakshatraFromLongitude, prokeralaAccessToken, prokeralaBirthParams, prokeralaConfigured, prokeralaGet, prokeralaNodeCycle, prokeralaPlanetRows, resetProkeralaTokenForTests, TransitProviderUnavailable } from './prokerala.mjs';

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

test('rate limits and depleted credits stop repeat calls during the recovery window', async () => {
  for (const status of [429,403]) {
    resetProkeralaTokenForTests();
    const env={PROKERALA_CLIENT_ID:'id',PROKERALA_CLIENT_SECRET:'secret'};
    let calls=0;
    const fetchImpl=async url=>{
      calls++;
      if(String(url).endsWith('/token'))return Response.json({access_token:'token'});
      return Response.json({errors:[{detail:'Your account does not have sufficient credit balance to execute this request.'}]},
        {status,headers:status===429?{'Retry-After':'30'}:{}});
    };
    await assert.rejects(prokeralaGet('astrology/planet-position',{},env,fetchImpl),error=>
      error instanceof TransitProviderUnavailable && error.retryAfter===(status===429?30:300));
    await assert.rejects(prokeralaGet('astrology/dasha-periods',{},env,fetchImpl),TransitProviderUnavailable);
    assert.equal(calls,2);
  }
  resetProkeralaTokenForTests();
});

test('Prokerala node cycle promotes a near-future ingress and finds its Nakshatra stages', async () => {
  resetProkeralaTokenForTests();
  let positionCalls=0;
  const fetchImpl=async url=>{
    if(String(url).endsWith('/token'))return {ok:true,async json(){return {access_token:'token',expires_in:3600};}};
    positionCalls++;
    const date=new URL(String(url)).searchParams.get('datetime').slice(0,10);
    const days=(new Date(`${date}T00:00:00Z`)-new Date('2026-12-05T00:00:00Z'))/86_400_000;
    const rahuLongitude=((300-days*0.05295)%360+360)%360;
    const rasi=Math.floor(rahuLongitude/30),ketuLongitude=(rahuLongitude+180)%360,ketuRasi=Math.floor(ketuLongitude/30);
    return {ok:true,async json(){return {data:{planet_position:[
      {name:'Rahu',longitude:rahuLongitude,degree:rahuLongitude%30,rasi:{id:rasi}},
      {name:'Ketu',longitude:ketuLongitude,degree:ketuLongitude%30,rasi:{id:ketuRasi}}
    ]}};}};
  };
  const input={birth:{day:11,month:6,year:1981,hour:3,min:52,lat:9.37,lon:78.83,tzone:5.5},referenceDate:new Date('2026-12-02T00:00:00Z'),env:{PROKERALA_CLIENT_ID:'id',PROKERALA_CLIENT_SECRET:'secret'},fetchImpl};
  const [cycle,duplicate]=await Promise.all([prokeralaNodeCycle(input),prokeralaNodeCycle(input)]);
  assert.equal(duplicate,cycle);
  assert.equal(positionCalls,2);
  assert.equal(cycle.useUpcoming,true);
  assert.equal(cycle.selected.start,'2026-12-05');
  assert.match(cycle.selected.end,/2028-06-2[34]/);
  assert.equal(cycle.selected.rahu.sign,'Capricorn');
  assert.ok(cycle.selected.stages.length>=3);
  assert.equal(cycle.apiCalls,2);
});
