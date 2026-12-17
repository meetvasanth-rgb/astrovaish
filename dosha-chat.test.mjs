import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createSession,registerUser,saveBirthProfile,saveDoshaScreening } from './auth.mjs';
import { meeraCalendarDay } from './ai-chat.mjs';
import { doshaCheckStatus } from './dosha-chat.mjs';
import { createServer } from './server.mjs';

const birth = {day:1,month:1,year:1990,hour:6,min:30,lat:13,lon:80,tzone:5.5,place:'Chennai, India'};

test('parigaram asks for the current city and uses only matching, confirmed doshas',async t=>{
  const oldKey = process.env.ASTROLOGY_ACCESS_TOKEN;
  process.env.ASTROLOGY_ACCESS_TOKEN='test';
  t.after(()=>{
    if (oldKey===undefined) delete process.env.ASTROLOGY_ACCESS_TOKEN;
    else process.env.ASTROLOGY_ACCESS_TOKEN=oldKey;
  });
  const calls = [];
  t.mock.method(globalThis,'fetch',async url=>{
    const target = new URL(url);
    calls.push(target.pathname);
    if (target.hostname==='nominatim.openstreetmap.org') {
      const query = target.searchParams.get('q');
      if (query==='Unknownville') return Response.json([]);
      const north = query==='Gaya';
      return Response.json([{
        category:'place',type:'city',lat:north?'24.79':'9.93',lon:north?'85.00':'78.12',
        display_name:north?'Gaya, Bihar, India':'Madurai, Tamil Nadu, India'
      }]);
    }
    assert.equal(target.hostname,'json.astrologyapi.com');
    assert.equal(target.pathname,'/v1/pitra_dosha_report');
    return Response.json({is_pitri_dosha_present:false});
  });
  const reader = await registerUser({name:'Sample Reader',email:'dosha-chat-1@example.com',password:'test-password-321'});
  const another = await registerUser({name:'Another Reader',email:'dosha-chat-2@example.com',password:'test-password-321'});
  await saveBirthProfile(reader.id,{birth});
  await saveBirthProfile(another.id,{birth});
  await saveDoshaScreening(reader.id,birth,{pitru:'present',mangal:'cancelled',kaalSarpa:'review',sadeSati:'inactive'},meeraCalendarDay(new Date()));
  const session = await createSession(reader.id);
  const anotherSession = await createSession(another.id);
  const server = createServer();
  function request(question,{token=session.token,language='en',path='/api/ai-chat'}={}) {
    return new Promise(resolve=>{
      const req = Object.assign(Readable.from(question ? [JSON.stringify({question,language,specialist:'meera',birth:{...birth,min:31}})] : []),{
        url:path,method:question?'POST':'GET',headers:{'content-type':'application/json',cookie:'astrovaish_session='+token}
      });
      server.emit('request',req,{
        writeHead(status){this.status=status;},
        end(body){resolve({status:this.status,...JSON.parse(body)});}
      });
    });
  }
  assert.match((await request('What parigaram suits my chart?')).reply,/Which city or district/);
  assert.deepEqual(calls,[]);
  assert.deepEqual((await request('',{path:'/api/ai-chat/followups?specialist=meera'})).questions,[]);
  assert.match((await request('Unknownville')).reply,/state or country/);
  const local = await request('I am in Madurai');
  assert.equal(local.status,200);
  assert.match(local.reply,/Devipattinam.*\n.*\n\n• .*Rameswaram/s);
  assert.equal([...local.reply.matchAll(/^• /gm)].length,2);
  assert.doesNotMatch(local.reply,/Manglik|Kaal Sarpa|Thirunallar|Gaya/);
  assert.deepEqual(calls,['/search','/search']);
  assert.match((await request('பித்ரு தோஷத்துக்கு என்ன பரிகாரம்?',{language:'ta'})).reply,/ஊர் அல்லது மாவட்டத்தில்/);
  assert.match((await request('நான் மதுரையில் இருக்கிறேன்',{language:'ta'})).reply,/தேவிபட்டினம்/);
  assert.match((await request('What is the Pitru Dosha parigaram?',{token:anotherSession.token})).reply,/Which city/);
  assert.match((await request('Gaya',{token:anotherSession.token})).reply,/None of the doshas/);
  assert.equal(calls.at(-1),'/v1/pitra_dosha_report');
});

test('dosha checks with cancellation, partial findings or an old transit date withhold remedies',()=>{
  assert.equal(doshaCheckStatus('mangal',{is_mars_manglik_cancelled:true,is_present:true}),'review');
  assert.equal(doshaCheckStatus('kaalSarpa',{present:true,type:'Partial Ascending'}),'review');
  assert.equal(doshaCheckStatus('sadeSati',{consideration_date:'15-12-2026',sadhesati_status:true},'2026-12-16'),null);
});
