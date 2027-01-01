import test from'node:test';import assert from'node:assert/strict';
import{predictionPanchang,predictionWindow}from'./daily-predictions.mjs';
import{resetProkeralaTokenForTests}from'./prokerala.mjs';

test('the public Panchang selects the actual local-noon tithi and star without birth details',async()=>{
 resetProkeralaTokenForTests();let requests=0;
 const env={PROKERALA_CLIENT_ID:'public-panchang-test',PROKERALA_CLIENT_SECRET:'fixture'},location={lat:13.08,lon:80.27},window=predictionWindow('Asia/Kolkata',new Date('2027-01-01T12:00:00+05:30'));
 const request=async target=>{const url=new URL(target);if(url.pathname==='/token')return Response.json({access_token:'fixture',expires_in:3600});requests++;assert.equal(url.pathname,'/v2/astrology/panchang');assert.equal(url.searchParams.get('coordinates'),'13.08,80.27');assert.equal(url.searchParams.get('ayanamsa'),'1');assert.match(url.searchParams.get('datetime'),/2027-01-01T12:00:00\+05:30/);assert(!url.searchParams.has('name'));
  return Response.json({data:{sunrise:'2027-01-01T06:34:50+05:30',sunset:'2027-01-01T17:49:44+05:30',tithi:[{name:'Ashtami',start:'2026-12-31T10:00:00+05:30',end:'2027-01-01T09:00:00+05:30'},{name:'Navami',paksha:'Krishna Paksha',start:'2027-01-01T09:00:01+05:30',end:'2027-01-02T10:00:00+05:30'}],nakshatra:[{name:'Chitra',start:'2026-12-31T16:00:00+05:30',end:'2027-01-01T17:00:00+05:30'}]}});
 };
 const result=await predictionPanchang(window,location,{env,fetchImpl:request});assert.equal(requests,1);assert.equal(result.tithi.name,'Navami');assert.equal(result.nakshatra.name,'Chitra');assert.equal(result.reference,'2027-01-01T12:00:00+05:30');
 await assert.rejects(predictionPanchang(window,location,{env,fetchImpl:async()=>Response.json({data:{}})}),/unavailable/);
});
