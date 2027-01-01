import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {PDFDocument} from 'pdf-lib';
const source=await fs.readFile(new URL('./public/report-samples.js',import.meta.url),'utf8');

test('every report has a complete, publicly packaged sample in all five languages',async()=>{
 const manifest=JSON.parse(await fs.readFile(new URL('./public/report-previews/manifest.json',import.meta.url)));
 assert.equal(Object.keys(manifest.reports).length,8);
 for(const[type,languages]of Object.entries(manifest.reports)){
  assert.deepEqual(Object.keys(languages),['en','ta','hi','ml','te']);
  for(const sample of Object.values(languages)){
   assert.equal(sample.fictional,true);
   const pdf=await PDFDocument.load(await fs.readFile(new URL('./public'+sample.pdf,import.meta.url)));
   assert.equal(pdf.getPageCount(),sample.pages);
   assert(sample.pages>=({matching:25,'vedic-life':25,wealth:25,marriage:25,'horoscope-2027':40,'basic-horoscope':7,'basic-matching':4,'doshas-remedies':3}[type]));
   const png=await fs.readFile(new URL('./public'+sample.image,import.meta.url));assert.equal(png.subarray(1,4).toString(),'PNG');
  }
 }
});

test('native sample downloads follow the selected language and use the existing PDF bridge',async()=>{
 for(const agent of ['AstrovaishAndroid/5','AstrovaishIOS/1']){
  const handlers={},fields={'.preview-download':{},'[data-full-sample-details]':{},'div > p':{},'.preview-page img':{},'.preview-page summary':{}};
  const link=fields['.preview-download'];link.closest=()=>link;link.dataset={};link.setAttribute=()=>{};link.removeAttribute=()=>{};
  const panel={dataset:{previewReport:'vedic-life'},querySelector:key=>fields[key]};
  const sampleLabel={closest:()=>({dataset:{reportType:'vedic-life'}})};
  let downloaded,assigned,fetches=0;
  const picker={value:'ta',addEventListener:(name,listener)=>handlers.picker=listener};
  const document={documentElement:{lang:'ta'},querySelectorAll:selector=>selector==='[data-report-sample-pages]'?[sampleLabel]:[panel],getElementById:()=>picker,addEventListener:(name,listener)=>handlers[name]=listener,body:{append(){}},createElement:()=>({click(){downloaded={href:this.href,name:this.download};},remove(){}})};
  class SampleURL extends URL{}SampleURL.createObjectURL=()=> 'blob:https://astrovaish.com/sample';SampleURL.revokeObjectURL=()=>{};
  const sample=language=>({pdf:'/report-previews/full-horoscope-'+language+'.pdf',image:'/report-previews/full-horoscope-'+language+'.png',pages:language==='en'?41:40});
  vm.runInNewContext(source,{window:{},document,navigator:{userAgent:agent},location:{origin:'https://astrovaish.com',href:'https://astrovaish.com/reports',assign:value=>assigned=value},URL:SampleURL,setTimeout:()=>{},clearTimeout:()=>{},fetch:async url=>{
   if(String(url).endsWith('manifest.json'))return{ok:true,json:async()=>({reports:{'vedic-life':{en:sample('en'),ta:sample('ta')}}})};
   fetches++;assert.equal(url,'https://astrovaish.com/report-previews/full-horoscope-ta.pdf');return{ok:true,blob:async()=>({type:'application/pdf',size:1200000})};
  }});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(link.href,sample('ta').pdf);assert.equal(link.hreflang,'ta');assert.match(sampleLabel.textContent,/40/);
  let prevented=false;
  await handlers.click({target:{closest:()=>({...link,href:'https://astrovaish.com'+link.href})},preventDefault(){prevented=true;}});
  assert(prevented);assert.equal(fetches,1);assert.equal(downloaded.name,'full-horoscope-ta.pdf');assert.match(downloaded.href,/^blob:/);assert.equal(assigned,undefined);
  picker.value='en';handlers.picker();assert.equal(link.href,sample('en').pdf);assert.match(sampleLabel.textContent,/41/);
  await handlers.click({target:{closest:()=>({href:'https://other.example/report-previews/full-horoscope-ta.pdf'})},preventDefault(){throw new Error('Must not intercept foreign links');}});
  assert.equal(fetches,1);
 }
});
