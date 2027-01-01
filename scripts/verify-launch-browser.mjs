import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createServer} from '../server.mjs';
import {launchPrices} from '../launch-catalog.mjs';
process.env.OTP_TEST_MODE='true';
const output=process.env.LAUNCH_QA_OUTPUT??'/tmp/astrovaish-launch-qa';await mkdir(output,{recursive:true});
const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});const errors=[],results=[];
const labels={'basic-horoscope':'Basic Horoscope','basic-matching':'Basic Horoscope Matching','horoscope-2027':'2027 Horoscope','vedic-life':'Full Horoscope',wealth:'Wealth & Finance',marriage:'Marriage & Family',matching:'Detailed Kundli Matching','doshas-remedies':'Doshas & Remedies'};
const catalog=Object.fromEntries(Object.entries(launchPrices).map(([id,p])=>[id,{amount:p/100,label:p?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(p/100):'Free',currency:'INR',available:true,languages:['en','ta','hi','ml','te'],...(p?{requiresPayment:true,liveCheckout:true}:{}),bonusMinutes:['horoscope-2027','vedic-life'].includes(id)?10:0}]));
try{
 for(const width of [360,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});const page=await context.newPage();page.on('pageerror',error=>errors.push({width,error:error.message}));
  await page.route('**/api/report-catalog*',route=>route.fulfill({json:catalog}));
  await page.route('**/api/places?*',route=>route.fulfill({json:{places:[{place:'Chennai, India',lat:13.08,lon:80.27,timeZone:'Asia/Kolkata'}]}}));
  await page.route('**/api/predictions/timings',route=>route.fulfill({json:{date:'2027-01-01',place:'Chennai, India',timeZone:'Asia/Kolkata',panchang:{sunrise:'2027-01-01T01:05:00Z',sunset:'2027-01-01T12:20:00Z',tithi:{name:'Navami'},nakshatra:{name:'Chitra'}},timings:[],dayPeriods:[{id:'rahu',start:'2027-01-01T05:15:00Z',end:'2027-01-01T06:40:00Z'}]}}));
  const register=await context.request.post(origin+'/api/auth/register',{data:{name:'Fictional QA Reader',email:`qa-${width}@example.test`,password:'fixture-browser-password'}});assert.equal(register.status(),201);
  await page.goto(origin+'/reports?report=horoscope-2027');await page.waitForSelector('.reports-goal-hero h1');await page.waitForFunction(()=>window.AstrovaishLaunch?.getContent()&&window.AstrovaishLaunch?.getCatalog()['horoscope-2027']?.amount===499);
  for(const language of ['en','ta','hi','ml','te']){
   await page.evaluate(language=>{appLanguage.apply(language);},language);
   await page.waitForTimeout(80);
   const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,goals:[...document.querySelectorAll('.report-goals a')].map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})),footer:[...document.querySelectorAll('.site-bottom-nav a')].filter(e=>e.getClientRects().length).map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})),price:document.querySelector('.featured-price').textContent}));
   results.push({width,language,...layout});if(layout.scroll>width+1){console.log('LAYOUT',JSON.stringify(layout));console.log('ROOT',await page.evaluate(()=>({innerWidth,outerWidth,screen:screen.width,doc:document.documentElement.clientWidth,body:document.body.clientWidth,scrollX,view:visualViewport.width,htmlStyle:getComputedStyle(document.documentElement).width,bodyStyle:getComputedStyle(document.body).width})));console.log('TEXT_OVERFLOW',await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2&&!e.closest('.report-compare-scroll')&&getComputedStyle(e).overflowX==='visible').slice(-20).map(e=>({tag:e.tagName,cls:e.className,id:e.id,scroll:e.scrollWidth,client:e.clientWidth,white:getComputedStyle(e).whiteSpace,text:e.textContent?.slice(0,60)}))));console.log('OVERFLOW',width,language,await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return !e.closest('.report-compare-scroll')&&r.width&&r.right>innerWidth+2&&getComputedStyle(e).position!=='fixed';}).slice(0,25).map(e=>({tag:e.tagName,cls:e.className,id:e.id,text:e.textContent?.slice(0,70),right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width}))));await page.screenshot({path:output+'/overflow.png',fullPage:true});}assert.ok(layout.scroll<=width+1,`Horizontal overflow at ${width}/${language}: ${layout.scroll}`);assert.ok(layout.goals.every(r=>r.h>=44),`Goal targets <44 at ${width}/${language}`);
   if(language==='en'||language==='ta')await page.screenshot({path:`${output}/reports-${width}-${language}.png`,fullPage:true});
  }
  await page.evaluate(()=>{appLanguage.apply('en');});
  await page.evaluate(()=>window.__goalNavigationMarker='same-page');await page.locator('[data-goal="wealth"]').click();assert.equal(await page.evaluate(()=>window.__goalNavigationMarker),'same-page');assert.match(page.url(),/report=wealth/);await page.waitForFunction(()=>document.querySelector('[data-report-type="wealth"]').getAttribute('aria-pressed')==='true');
  assert.match(await page.locator('#checkout-total').innerText(),/299/,'Switching reports updates the checkout total immediately');
  if(width<768){
   const inlineGrid=page.locator('.reports-browser-layout>.workspace-grid');assert.equal(await inlineGrid.isVisible(),false,'Closed generator leaves no duplicate mobile form');
   await page.locator('#mobile-report-action').click();await page.waitForSelector('#report-generator-sheet[open]');
   const close=page.locator('.generator-close'),closeBox=await close.boundingBox();assert.ok(closeBox.width>=44&&closeBox.width<=48,'Compact, accessible close control');
   assert.notEqual(await page.evaluate(()=>document.activeElement?.tagName),'INPUT','Opening the sheet must not force the phone keyboard');
   assert.match(await page.locator('#report-generator-title').innerText(),/Wealth/);
   await page.locator('.generator-sheet-content').evaluate(e=>e.scrollTop=e.scrollHeight);
   assert.ok(Math.abs((await close.boundingBox()).y-closeBox.y)<1,'Close stays visible while the form scrolls');
   await close.click();await page.waitForFunction(()=>!document.getElementById('report-generator-sheet').open);assert.equal(await inlineGrid.isVisible(),false);
  }
  for(const report of Object.keys(labels)){
   await page.locator('[data-goal="'+report+'"]').count()?await page.locator('[data-goal="'+report+'"]').click():await page.locator('[data-report-type="'+report+'"]').click();
   await page.waitForFunction(report=>document.querySelector('[data-report-type="'+report+'"]').getAttribute('aria-pressed')==='true',report);
   const expectedPrice=launchPrices[report]/100;
   if(expectedPrice)assert.match(await page.locator('#checkout-total').textContent(),new RegExp(String(expectedPrice)),'Same-page report switch price: '+report);
   if(width<768&&await page.locator('#report-generator-sheet').evaluate(e=>e.open))await page.locator('.generator-close').click();
  }
  await page.goto(origin+'/reports?report=horoscope-2027');await page.waitForSelector('.reports-goal-hero h1');await page.waitForFunction(()=>window.AstrovaishLaunch?.getCatalog()['horoscope-2027']?.amount===499);
  if(width<768)await page.locator('#mobile-report-action').click();
  await page.locator('#birth-form [name="name"]').fill('Fictional QA Reader');await page.locator('#birth-form [name="date"]').fill('1990-01-02');await page.locator('#birth-form [name="time"]').fill('08:30');await page.locator('#birth-form [name="gender"]').selectOption('female');await page.locator('#birth-form [name="place"]').fill('Chennai, India');
  await page.locator('#catalog-language').selectOption('ta');await page.locator('#catalog-chart-layout').selectOption('north');await page.locator('#catalog-generate').click();await page.waitForSelector('#report-order-review[open]');
  const summary=await page.locator('#order-review-lines').innerText();assert.match(summary,/499/);assert.match(summary,/Fictional QA Reader/);assert.match(summary,/1990/);assert.match(summary,/north|North/i);await page.screenshot({path:`${output}/order-review-${width}.png`});await page.locator('#report-order-review button[value="edit"]').click();assert.equal(await page.locator('#birth-form [name="name"]').inputValue(),'Fictional QA Reader');
  await context.close();
 }
 const guest=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'}),page=await guest.newPage();page.on('pageerror',error=>errors.push({guest:true,error:error.message}));
 await page.route('**/api/report-catalog*',route=>route.fulfill({json:catalog}));await page.route('**/api/places?*',route=>route.fulfill({json:{places:[{place:'Chennai, India',lat:13.08,lon:80.27,timeZone:'Asia/Kolkata'}]}}));
 await page.goto(origin+'/reports?report=horoscope-2027');await page.waitForFunction(()=>window.AstrovaishLaunch?.getCatalog()['horoscope-2027']?.amount===499);await page.locator('#mobile-report-action').click();
 await page.locator('#birth-form [name=name]').fill('Fictional Guest Reader');await page.locator('#birth-form [name=date]').fill('1991-02-03');await page.locator('#birth-form [name=time]').fill('07:25');await page.locator('#birth-form [name=gender]').selectOption('female');await page.locator('#birth-form [name=place]').fill('Chennai, India');await page.locator('#catalog-language').selectOption('ta');await page.locator('#catalog-chart-layout').selectOption('north');await page.locator('#catalog-generate').click();
 await page.waitForSelector('#otp-dialog[open]');await page.locator('#otp-contact').fill('fictional-guest@example.test');await page.locator('#otp-send').click();await page.locator('#otp-code-form [name=code]').fill('123456');await page.locator('#otp-verify').click();await page.waitForSelector('#onboarding-dialog[open]');await page.locator('#onboarding-preferences-form [name=chartLayout]').selectOption('north');await page.locator('#onboarding-preferences-form [name=language]').selectOption('en');await page.locator('#onboarding-preferences-form button[type=submit]').click();await page.waitForSelector('#report-order-review[open]');const guestSummary=await page.locator('#order-review-lines').innerText();assert.match(guestSummary,/Fictional Guest Reader/);assert.match(guestSummary,/1991/);assert.match(guestSummary,/Tamil/);assert.match(guestSummary,/North/);await page.locator('#report-order-review button[value=edit]').click();assert.equal(await page.locator('#birth-form [name=name]').inputValue(),'Fictional Guest Reader');assert.equal(await page.locator('#birth-form [name=date]').inputValue(),'1991-02-03');
 const purchase='d91ea168-1c55-49ae-a23a-10ab11cc2233';let paid=false,starts=0;
 await page.route('**/api/birth-reports',async route=>{const input=route.request().postDataJSON();assert.equal(input.expectedAmountPaise,49900);assert.equal(input.language,'ta');assert.equal(input.chartLayout,'north');assert.equal(input.name,'Fictional Guest Reader');starts++;await route.fulfill({json:{status:'checkout',purchaseId:purchase,keyId:'rzp_test_fixture',orderId:'order_launchFixture',amount:49900,currency:'INR',title:'2027 Horoscope',testMode:false}});});
 await page.route('**/api/birth-reports/purchases/'+purchase,async route=>{if(route.request().method()==='POST'){paid=true;await route.fulfill({json:{status:'ready',id:purchase}});}else await route.fulfill({json:paid?{status:'ready',id:purchase}:{status:'payment_pending',purchaseId:purchase}});});
 await page.evaluate(()=>{window.__checkoutFixtureMode='cancel';window.Razorpay=function(options){window.__lastCheckoutOptions=options;this.on=()=>{};this.open=()=>queueMicrotask(()=>window.__checkoutFixtureMode==='cancel'?options.modal.ondismiss():options.handler({razorpay_payment_id:'pay_fixture',razorpay_order_id:'order_launchFixture',razorpay_signature:'fixture'}));};});
 await page.locator('#catalog-generate').click();await page.locator('#order-review-pay').click();await page.waitForFunction(()=>document.getElementById('payment-reference').textContent.includes('Checkout closed'));assert.equal(paid,false);await page.locator('#payment-recheck').click();await page.waitForFunction(()=>document.getElementById('payment-reference').textContent.includes('pending'));
 await page.evaluate(()=>window.__checkoutFixtureMode='paid');await page.locator('#catalog-generate').click();await page.locator('#order-review-pay').click();await page.waitForFunction(()=>!document.getElementById('catalog-download').hidden);assert.equal(paid,true);assert.equal(starts,2);assert.equal(await page.evaluate(()=>window.__lastCheckoutOptions.config.display.sequence[0]),'block.upi');assert.match(await page.locator('#payment-receipt').getAttribute('href'),/receipt$/);
 const sample=await guest.request.get(origin+'/report-previews/horoscope-2027-ta.pdf');assert.equal(sample.status(),200);assert.equal((await sample.body()).subarray(0,5).toString(),'%PDF-');
 await page.screenshot({path:output+'/guest-payment-ready-390.png'});await guest.close();
 assert.deepEqual(errors,[]);await writeFile(output+'/results.json',JSON.stringify({results,errors},null,2));console.log(JSON.stringify({passed:true,widths:[360,390,768,1280],languages:5,deepLinks:8,orderReviews:5,guestOtp:true,paymentCancelPendingSuccess:true,screenshots:output}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
