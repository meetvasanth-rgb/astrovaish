import test from 'node:test';
import assert from 'node:assert/strict';
import {annualDashaTiming,buildAnnualDashaTiming} from './annual-dasha-temples.mjs';
import {annualFixtureDasha} from './fixtures/vedic-annual.mjs';

const profile={name:'Annual Sample',gender:'female',birth:{year:1991,month:6,day:11,hour:9,min:44,lat:13.08,lon:80.27,place:'Chennai',tzone:5.5}};

test('annual timing shows only verified dates and relevant temples in all five languages',()=>{
  const source=annualFixtureDasha(profile);
  for(const [language,script]of [['en',/Alangudi/],['ta',/ஆலங்குடி/],['hi',/आलंगुडी/],['ml',/ആലങ്കുടി/],['te',/ఆలంగుడి/]]){
    const timing=buildAnnualDashaTiming(source,profile,language);
    assert.equal(timing.periods.length,2);
    assert(script.test(JSON.stringify(timing)));
    for(const period of timing.periods){
      assert.deepEqual(Object.keys(period).sort(),['date','temples','title']);
      assert.equal(period.temples.length,2);
      assert(period.temples.every(temple=>temple.url.startsWith('https://thanjavurtourism.org/')));
    }
  }
  const timing=buildAnnualDashaTiming(source,profile,'en');
  assert.match(timing.periods[0].date,/1 January 2027.*29 January 2027/);
  assert.match(timing.periods[1].date,/30 January 2027.*31 December 2027/);
  assert.match(timing.periods[0].temples[1].title,/Thingalur/);
  assert.match(timing.periods[1].temples[1].title,/Vaitheeswaran/);
  const wrong=structuredClone(source);wrong.maha_dasha.Jupiter.antar_dasha.Mars.start_time='2027-01-31';
  assert.throws(()=>buildAnnualDashaTiming(wrong,profile,'en'),/could not be verified/);
  assert.throws(()=>buildAnnualDashaTiming(source,{...profile,birth:{...profile.birth,min:45}},'en'),/could not be verified/);
});

test('the annual Dasha schedule uses Vedic credentials, the actual profile and no PDF credits',async()=>{
  const env={DIVINEAPI_VEDIC_API_KEY:'vedic-key',DIVINEAPI_VEDIC_ACCESS_TOKEN:'vedic-token',DIVINEAPI_API_KEY:'pdf-key'};
  const timing=await annualDashaTiming(profile,'en',env,async(url,options)=>{
    assert.equal(url,'https://astroapi-3.divineapi.com/indian-api/v1/vimshottari-dasha');
    assert.equal(options.body.get('api_key'),'vedic-key');
    assert.equal(options.headers.Authorization,'Bearer vedic-token');
    assert.equal(options.body.get('gender'),'female');
    assert.equal(options.body.get('full_name'),profile.name);
    assert.equal(options.body.get('dasha_type'),'antar-dasha');
    return Response.json({success:1,data:annualFixtureDasha(profile)});
  });
  assert.equal(timing.periods.length,2);
  await assert.rejects(annualDashaTiming(profile,'en',env,async()=>Response.json({success:0,message:'not authorized'})),/could not be verified/);
});

test('temple regions follow chart layout independently of the selected language',()=>{
 const source=annualFixtureDasha(profile);
 for(const language of ['en','ta','hi','ml','te']){
  const north=buildAnnualDashaTiming(source,{...profile,chartLayout:'north'},language);
  const south=buildAnnualDashaTiming(source,{...profile,chartLayout:'south'},language);
  assert(north.periods.flatMap(p=>p.temples).every(t=>!t.url.startsWith('https://thanjavurtourism.org/')));
  assert(south.periods.flatMap(p=>p.temples).every(t=>t.url.startsWith('https://thanjavurtourism.org/')));
 }
 const nodeSource={...source,maha_dasha:{Rahu:{antar_dasha:{Ketu:{start_time:'2026-01-01',end_time:'2028-01-01'}}}}};
 const north=buildAnnualDashaTiming(nodeSource,{...profile,chartLayout:'north'},'en');
 assert.equal(north.periods[0].temples.length,1);assert.equal(north.periods[0].temples[0].planet,'Rahu / Ketu');
 assert.match(north.periods[0].temples[0].title,/Dwarka, New Delhi/);
});
