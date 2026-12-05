import { Readable } from 'node:stream';
import assert from 'node:assert/strict';
import test from 'node:test';
import { chartContext } from './ai-chat.mjs';
import { createSession, registerUser, saveBirthProfile } from './auth.mjs';
import { createServer } from './server.mjs';
import { buildWealthReading, wealthMajorPeriods, wealthWindow } from './wealth-report.mjs';

const birth = { day:12,month:3,year:1985,hour:9,min:40,lat:13.08,lon:80.27,tzone:5.5 };
const planets = [
  { name:'Ascendant',sign:'Aries' },{ name:'Sun',sign:'Taurus' },
  { name:'Moon',sign:'Virgo' },{ name:'Mars',sign:'Taurus' },
  { name:'Mercury',sign:'Gemini' },{ name:'Jupiter',sign:'Virgo' },
  { name:'Venus',sign:'Gemini' },{ name:'Saturn',sign:'Virgo' },
  { name:'Rahu',sign:'Cancer' },{ name:'Ketu',sign:'Capricorn' }
];
const rows = [
  {planet:'Jupiter',start:'31-5-2014',end:'31-5-2030'},
  {planet:'Saturn',start:'31-5-2030',end:'31-5-2049'}
];
const sub = new Map([
  ['Jupiter',[
    {planet:'Moon',start:'30-9-2025',end:'30-1-2027'},
    {planet:'Mars',start:'30-1-2027',end:'1-1-2028'},
    {planet:'Rahu',start:'1-1-2028',end:'31-5-2030'}
  ]],
  ['Saturn',[{planet:'Saturn',start:'31-5-2030',end:'5-6-2033'}]]
]);

test('wealth themes change with the chart and the five-year timeline crosses a major Dasha', () => {
  const window = wealthWindow(birth,new Date('2026-12-05T10:00:00Z'));
  const majors = wealthMajorPeriods(rows,window);
  const read = (chart,work,subPeriods=sub) => buildWealthReading({chart:chartContext(chart),majors,subPeriods,window,work});
  const business = read(planets,'business');
  assert.match(business.income[0].body,/own business/);
  assert.match(business.property.body,/property with borrowing/);
  assert.match(business.property.evidence,/Moon in house 6/);
  assert.deepEqual(business.timeline.map(period=>period.major),['Jupiter','Jupiter','Jupiter','Saturn']);
  assert.equal(new Date(business.timeline[1].start).toISOString().slice(0,10),'2027-01-30');
  const different = read(planets.map(row=>row.name==='Ascendant'?{...row,sign:'Cancer'}:row),'employment');
  assert.notEqual(business.property.evidence,different.property.evidence);
  assert.notEqual(business.timeline[0].title,different.timeline[0].title);
  assert.match(different.income[0].body,/employed role/);
  assert.throws(()=>read(planets,'business',new Map([['Jupiter',sub.get('Jupiter')]])),/full five-year Dasha schedule/);
});

test('wealth PDF is private and uses the saved chart plus major and sub-period calculations', async t => {
  t.mock.timers.enable({apis:['Date'],now:new Date('2026-12-05T10:00:00Z')});
  const priorToken = process.env.ASTROLOGY_ACCESS_TOKEN;
  process.env.ASTROLOGY_ACCESS_TOKEN = 'wealth-test-only';
  t.after(() => {
    if (priorToken === undefined) delete process.env.ASTROLOGY_ACCESS_TOKEN;
    else process.env.ASTROLOGY_ACCESS_TOKEN = priorToken;
  });
  const calls = [];
  t.mock.method(globalThis,'fetch',async (url,opts) => {
    const endpoint = new URL(url).pathname.slice(4);
    assert.equal(JSON.parse(opts.body).year,birth.year);
    calls.push(endpoint);
    if (endpoint === 'planets') return Response.json(planets);
    if (endpoint === 'major_vdasha') return Response.json(rows);
    return Response.json(sub.get(endpoint.endsWith('saturn') ? 'Saturn' : 'Jupiter'));
  });
  const server = createServer();
  const request = cookie => new Promise(resolve => {
    const req = Readable.from([Buffer.from(JSON.stringify({work:'business',birth:{year:2001}}))]);
    Object.assign(req,{method:'POST',url:'/api/wealth-report',headers:cookie ? {cookie} : {}});
    server.emit('request',req,{
      writeHead(status,headers) { this.status=status; this.headers=headers; },
      end(body) { resolve({status:this.status,headers:this.headers,body}); }
    });
  });
  const unsigned = await request();
  assert.equal(unsigned.status,401);
  assert.deepEqual(calls,[]);
  const user = await registerUser({name:'Wealth Test',email:'wealth-report-test@example.com',password:'test-password-wealth'});
  const session = await createSession(user.id);
  const cookie = `astrovaish_session=${session.token}`;
  assert.equal((await request(cookie)).status,409);
  await saveBirthProfile(user.id,{name:'Sample Reader',gender:'male',birth});
  const report = await request(cookie);
  assert.equal(report.status,200,report.status === 200 ? '' : String(report.body));
  assert.equal(report.headers['Content-Type'],'application/pdf');
  assert.equal(report.headers['Cache-Control'],'no-store');
  assert.match(report.body.subarray(0,12).toString(),/^%PDF/);
  assert.deepEqual([...calls].sort(),['major_vdasha','planets','sub_vdasha/jupiter','sub_vdasha/saturn']);
});
