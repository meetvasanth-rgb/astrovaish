import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {readFile} from 'node:fs/promises';
import {createServer} from './server.mjs';
import {launchPrices,effectivePrice} from './launch-catalog.mjs';
import {cleanFunnelEvent,createRateGate} from './launch-ops.mjs';
import {crisisReply} from './chat-safety.mjs';
import {divineDashaFacts} from './shared-report-chart.mjs';
const request=(server,path,{method='GET',body={},headers={}}={})=>new Promise(resolve=>{const req=Object.assign(Readable.from(method==='POST'?[JSON.stringify(body)]:[]),{url:path,method,headers:{'content-type':'application/json',...headers}});server.emit('request',req,{writeHead(status,headers){this.status=status;this.headers=headers;},end(body){resolve({status:this.status,headers:this.headers,text:String(body),json:()=>JSON.parse(body)});}});});
test('all public price surfaces and metadata use the same complete launch ladder',async()=>{
 const server=createServer(),catalog=(await request(server,'/api/report-catalog?public=1')).json();
 for(const [report,paise]of Object.entries(launchPrices)){
  assert.equal(effectivePrice(report,null,{}).regularPaise,paise);
  const response=await request(server,'/reports?report='+report),html=response.text;
  assert.equal(response.status,200);assert.match(html,new RegExp('canonical[^>]*report='+report));
  const seed=JSON.parse(html.match(/id="launch-catalog-seed">([^<]+)<\/script>/)[1]);
  assert.deepEqual(seed[report],catalog[report]);
  if(catalog[report].amount!=null)assert.match(html,new RegExp('"price":"'+catalog[report].amount+'"'));
  assert.ok(!html.includes('₹75'));
 }
 const copy=JSON.parse(await readFile(new URL('./public/launch-content.json',import.meta.url)));
 for(const lang of copy.languages)for(const report of ['vedic-life','horoscope-2027'])assert.equal(copy.chapters[report][lang].length,6);
 assert.equal((await request(server,'/faq')).status,200);assert.equal((await request(server,'/sitemap.xml')).status,200);assert.equal((await request(server,'/robots.txt')).status,200);
});
test('analytics drops birth details, customer identities, questions and payment references',async()=>{
 const clean=cleanFunnelEvent({event:'pay_click',report:'vedic-life',language:'ta',route:'/reports',birth:{year:1990},email:'private@example.test',question:'private',orderId:'secret'});
 assert.deepEqual(clean,{event:'pay_click',route:'/reports',report:'vedic-life',language:'ta'});assert.equal(cleanFunnelEvent({event:'arbitrary'}),null);
 const gate=createRateGate();assert.equal(gate('one',{limit:1,now:1,windowMs:10}),true);assert.equal(gate('one',{limit:1,now:2}),false);assert.equal(gate('one',{limit:1,now:11}),true);
 const server=createServer();assert.equal((await request(server,'/api/events',{method:'POST',headers:{'sec-fetch-site':'cross-site'},body:{event:'landing'}})).status,400);
});
test('crisis replies pause astrology in all five languages without a provider call',()=>{
 for(const language of ['en','ta','hi','ml','te']){const reply=crisisReply('I want to kill myself',language);assert.ok(reply.length>100);assert.ok(!/dosha|Jupiter|buy|purchase/i.test(reply));}
 assert.equal(crisisReply('Tell me about my career','en'),null);
});
test('chat timing uses the same date boundaries and validates the DivineAPI birth identity',()=>{
 const birth={year:1990,month:1,day:2,hour:8,min:30,tzone:5.5};const data={date:'1990-01-02',time:'08:30:00',maha_dasha:{Jupiter:{antar_dasha:{Moon:{start_time:'2026-01-01',end_time:'2027-01-30'},Mars:{start_time:'2027-01-30',end_time:'2028-01-01'}}}}};
 const before=divineDashaFacts(data,birth,new Date('2027-01-29T12:00:00Z')),after=divineDashaFacts(data,birth,new Date('2027-01-30T00:00:00Z'));
 assert.equal(before.current.minor.planet,'Moon');assert.equal(after.current.minor.planet,'Mars');assert.equal(after.current.minor.start,'2027-01-30');assert.throws(()=>divineDashaFacts({...data,date:'1991-01-02'},birth));
});

test('saved family profiles are private, require permission and can be deleted only by their owner',async()=>{
 const {registerUser,createSession}=await import('./auth.mjs');const server=createServer();
 const buyer=await registerUser({name:'Fictional Family Owner',email:'family-owner@example.test',password:'fixture-family-password'}),other=await registerUser({name:'Fictional Other',email:'family-other@example.test',password:'fixture-family-password'});
 const cookie=async user=>({cookie:'astrovaish_session='+(await createSession(user.id)).token});const headers=await cookie(buyer),otherHeaders=await cookie(other);
 const profile={name:'Fictional Family Member',gender:'female',chartLayout:'north',birth:{day:2,month:1,year:1990,hour:8,min:30,lat:13.08,lon:80.27,place:'Chennai, India',timeZone:'Asia/Kolkata'}};
 assert.equal((await request(server,'/api/family-charts')).status,401);
 assert.equal((await request(server,'/api/family-charts',{method:'POST',headers,body:profile})).status,400);
 const saved=await request(server,'/api/family-charts',{method:'POST',headers,body:{...profile,hasPermission:true}});assert.equal(saved.status,201);const id=saved.json().profile.id;
 assert.equal((await request(server,'/api/family-charts',{headers})).json().profiles.length,1);assert.equal((await request(server,'/api/family-charts',{headers:otherHeaders})).json().profiles.length,0);
 assert.equal((await request(server,'/api/family-charts/'+id,{method:'DELETE',headers:otherHeaders})).status,404);
 assert.equal((await request(server,'/api/family-charts/'+id,{method:'DELETE',headers})).status,200);assert.equal((await request(server,'/api/family-charts',{headers})).json().profiles.length,0);
});

test('all five AI personas receive identical verified Lagna, Moon and DivineAPI Dasha facts',async()=>{
 const {chartContext,createMeeraReply}=await import('./ai-chat.mjs');const rows=[{name:'Ascendant',sign:'Aries',normDegree:10},{name:'Moon',sign:'Virgo',normDegree:12,nakshatra:'Hasta',nakshatra_pad:1},{name:'Jupiter',sign:'Taurus',normDegree:15}];
 const chart=chartContext(rows,{major:{planet:'Jupiter',start:'2020-01-01',end:'2036-01-01'},minor:{planet:'Mars',start:'2027-01-30',end:'2028-01-01'}});const inputs=[];
 for(const specialist of ['meera','arjun','lakshmi','ananya','rishi']){
  const reply=await createMeeraReply({specialist,question:'What are my Ascendant, Moon sign and current Dasha?',chart,language:'en',asOf:new Date('2027-02-01T12:00:00Z')},{CLAUDE_API_KEY:'fixture-not-a-real-key'},async(url,options)=>{const body=JSON.parse(options.body);inputs.push(body.system);return Response.json({content:[{type:'text',text:'Your Ascendant is Aries and Moon is Virgo. Jupiter–Mars is active from 30 January 2027.'}],stop_reason:'end_turn'});});assert.match(reply,/Aries/);assert.match(reply,/Virgo/);
 }
 assert.equal(inputs.length,5);for(const prompt of inputs){assert.match(prompt,/Aries/);assert.match(prompt,/Virgo/);assert.match(prompt,/Jupiter/);assert.match(prompt,/2027-01-30/);}
});
