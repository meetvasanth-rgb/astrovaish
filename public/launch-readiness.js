(() => {
 'use strict';
 const languages=['en','ta','hi','ml','te'],language=()=>languages.includes(document.documentElement.lang)?document.documentElement.lang:'en';
 const seed=id=>{try{return JSON.parse(document.getElementById(id)?.textContent??'null');}catch{return null;}};
 let content=seed('launch-content-seed'),manifest=seed('launch-manifest-seed'),catalog=seed('launch-catalog-seed')??{},activePurchase,busy=false;
 const confirmedPurchases=new Set();
 const ready=Promise.all([content?Promise.resolve():fetch('/launch-content.json').then(r=>r.json()).then(v=>content=v),manifest?Promise.resolve():fetch('/report-previews/manifest.json').then(r=>r.json()).then(v=>manifest=v)]).then(render).catch(()=>{});
 const t=(key,params={})=>Object.entries(params).reduce((s,[k,v])=>s.replaceAll('{'+k+'}',String(v)),content?.copy?.[language()]?.[key]??content?.copy?.en?.[key]??key);
 const money=paise=>new Intl.NumberFormat(language()+'-IN',{style:'currency',currency:'INR'}).format(paise/100);
 const node=id=>document.getElementById(id),selected=()=>document.querySelector('[data-report-type][aria-pressed="true"]')?.dataset.reportType;
 function metric(event,details={}) {
  if(navigator.doNotTrack==='1')return;
  const data={event,route:['/','/reports','/chat','/predictions'].includes(location.pathname)?location.pathname:'other'};
  for(const key of ['report','language','chartStyle','metric','value'])if(details[key]!==undefined)data[key]=details[key];
  fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:true}).catch(()=>{});
 }
 function render(){
  document.querySelectorAll('[data-launch-text]').forEach(el=>el.textContent=t(el.dataset.launchText));
  const id=selected(),offer=catalog[id];
  const transparency=node('checkout-transparency');if(transparency)transparency.hidden=!(offer?.amount>0);
  if(node('checkout-total'))node('checkout-total').textContent=offer?.amount>0?money(offer.amount*100)+' · '+t('total'):'';
  if(node('report-bonus-note')){node('report-bonus-note').hidden=!offer?.bonusMinutes;node('report-bonus-note').textContent=offer?.bonusMinutes?t('bonus',{n:offer.bonusMinutes}):'';}
  document.querySelectorAll('[data-launch-price]').forEach(el=>{const price=catalog[el.dataset.launchPrice];el.textContent=price?.label??'—';});
  for(const report of ['vedic-life','horoscope-2027']){
   const panel=document.querySelector('[data-preview-report="'+report+'"]');if(!panel||!content)continue;
   let section=panel.querySelector('.report-chapters');if(!section){section=document.createElement('details');section.className='report-chapters';panel.append(section);}
   const heading=document.createElement('summary');heading.textContent=t('chapters');const list=document.createElement('ol');
   for(const chapter of content.chapters[report][language()]){const li=document.createElement('li');li.textContent=chapter;list.append(li);}section.replaceChildren(heading,list);
   const bonus=panel.querySelector('.report-bundle')??panel.appendChild(Object.assign(document.createElement('p'),{className:'report-bundle'}));bonus.textContent=offerFor(report)?.bonusMinutes?t('bonus',{n:offerFor(report).bonusMinutes}):'';
  }
  const toggle=node('site-motion-toggle');if(toggle){toggle.textContent=t(document.documentElement.dataset.userMotion==='paused'?'resume':'pause');toggle.setAttribute('aria-pressed',String(document.documentElement.dataset.userMotion==='paused'));}
  syncSticky();
 }
 function offerFor(id){return catalog[id];}
 const review=node('report-order-review');
 function line(label,value){const term=document.createElement('dt'),description=document.createElement('dd');term.textContent=label;description.textContent=value;node('order-review-lines').append(term,description);}
 function person(profile){const b=profile.birth;return [profile.name,new Intl.DateTimeFormat(language()+'-IN',{dateStyle:'long',timeZone:'UTC'}).format(new Date(Date.UTC(b.year,b.month-1,b.day))),String(b.hour).padStart(2,'0')+':'+String(b.min).padStart(2,'0'),b.place,b.timeZone??'UTC offset '+b.tzone].filter(Boolean).join(' · ');}
 async function confirmOrder(input,offer){
  await ready;if(!review||!content)throw new Error('Order review could not load. Please refresh before paying.');
  if(review.open)return false;
  const title=document.querySelector('[data-report-type="'+input.report+'"] strong')?.textContent??input.report;
  node('order-review-lines').replaceChildren();line(t('report'),title);line(t('language'),new Intl.DisplayNames(language(),{type:'language'}).of(input.language));
  line(t('chart'),input.chartLayout==='north'?(appLanguage?.t('North Indian')??'North Indian'):(appLanguage?.t('South Indian')??'South Indian'));
  line(t('birth'),person(input));if(input.partner)line(t('partner'),person(input.partner));line(t('total'),money(offer.amount*100));
  node('order-review-bonus').textContent=offer.bonusMinutes?t('bonus',{n:offer.bonusMinutes})+' · '+t('bonusConsent'):'';
  node('order-review-pay').textContent=t('pay')+' · '+money(offer.amount*100);review.returnValue='edit';review.showModal();
  metric('order_review',{report:input.report,language:input.language,chartStyle:input.chartLayout});
  return new Promise(resolve=>review.addEventListener('close',()=>{const accepted=review.returnValue==='pay';if(!accepted)document.querySelector('#birth-form input')?.focus();resolve(accepted);},{once:true}));
 }
 function purchaseState(order,state){
  if(order?.purchaseId){activePurchase={purchaseId:order.purchaseId,orderId:order.orderId??activePurchase?.orderId};}
  if(!activePurchase)return;
  if(['ready','report_pending'].includes(state)&&!confirmedPurchases.has(activePurchase.purchaseId)){confirmedPurchases.add(activePurchase.purchaseId);metric('payment_success',{report:selected()});}
  if(state==='report_pending')window.AstrovaishReports?.stage('report');
  const section=node('report-payment-recovery');if(!section)return;section.hidden=false;
  node('payment-reference').textContent=(state?t('status_'+state)+' · ':'')+'Reference: '+(activePurchase.orderId??activePurchase.purchaseId);
  let statusLink=section.querySelector('[data-payment-status-page]');if(!statusLink){statusLink=document.createElement('a');statusLink.dataset.paymentStatusPage='';statusLink.textContent=t('check');section.append(statusLink);}statusLink.href='/payment-status?purchase='+activePurchase.purchaseId;
  node('payment-support').href='mailto:contact@astrovaish.com?subject='+encodeURIComponent('Payment support: '+(activePurchase.orderId??activePurchase.purchaseId));
  const receipt=node('payment-receipt');receipt.href='/api/birth-reports/purchases/'+activePurchase.purchaseId+'/receipt';receipt.hidden=!['ready','report_pending'].includes(state);
 }
 node('payment-recheck')?.addEventListener('click',async()=>{
  if(!activePurchase||busy)return;busy=true;node('payment-recheck').disabled=true;
  try{const r=await fetch('/api/birth-reports/purchases/'+activePurchase.purchaseId,{cache:'no-store'});const value=await r.json();if(!r.ok)throw new Error(value.error??'Unable to check payment.');purchaseState(value,value.status);if(value.status==='ready'){node('catalog-status').textContent=appLanguage?.t('Your PDF is ready.')??'Your PDF is ready.';const a=node('catalog-download');a.href=value.download??'/api/birth-reports/'+value.id+'/download';a.hidden=false;}}
  catch(error){node('payment-reference').textContent=error.message+' · Reference: '+activePurchase.purchaseId;}finally{busy=false;node('payment-recheck').disabled=false;}
 });
 function syncSticky(){const bar=node('mobile-report-pay'),button=node('catalog-generate'),order=node('report-order');if(!bar||!button)return;
  const keyboard=window.visualViewport&&window.innerHeight-window.visualViewport.height>150;
  const visible=!document.getElementById('report-generator-sheet')?.open&&location.pathname==='/reports'&&order&&!order.hidden&&matchMedia('(max-width:767px)').matches&&!keyboard;
  bar.hidden=!visible;document.body.classList.toggle('launch-pay-visible',visible);if(!visible)return;
  const price=catalog[selected()];node('mobile-report-total').textContent=price?.label??'';const action=node('mobile-report-action');action.textContent=button.textContent;action.disabled=button.disabled||button.getAttribute('aria-disabled')==='true';
 }
 node('mobile-report-action')?.addEventListener('click',()=>{if(window.AstrovaishReports?.openGenerator)window.AstrovaishReports.openGenerator();else node('catalog-generate')?.click();});
 if(node('report-order'))new MutationObserver(syncSticky).observe(node('report-order'),{attributes:true,childList:true,characterData:true,subtree:true});
 window.visualViewport?.addEventListener('resize',syncSticky);window.addEventListener('resize',syncSticky);window.addEventListener('popstate',syncSticky);
 document.addEventListener('astrovaish-prices',event=>{catalog=event.detail;render();});document.addEventListener('astrovaish-display-language',render);document.addEventListener('astrovaish-report-selection',render);
 function motion(){const paused=document.documentElement.dataset.userMotion==='paused'||matchMedia('(prefers-reduced-motion:reduce)').matches;document.documentElement.toggleAttribute('data-motion-paused',paused);document.dispatchEvent(new Event('astrovaish-motion-change'));render();}
 try{document.documentElement.dataset.userMotion=localStorage.getItem('astrovaish:motion')??'running';}catch{}
 node('site-motion-toggle')?.addEventListener('click',()=>{const v=document.documentElement.dataset.userMotion==='paused'?'running':'paused';document.documentElement.dataset.userMotion=v;try{localStorage.setItem('astrovaish:motion',v);}catch{}motion();});motion();
 document.addEventListener('click',event=>{const a=event.target.closest('a');if(a?.getAttribute('href')?.includes('/report-previews/')){metric('sample_view');metric('sample_open');}if(a?.id==='catalog-download')metric('report_download',{report:selected()});if(a?.closest('.site-bottom-nav,.site-links'))setTimeout(syncSticky,0);});
 document.querySelector('#ai-chat-form')?.addEventListener('submit',()=>metric('chat_start'));
 document.querySelector('#wallet-packs')?.addEventListener('click',event=>{if(event.target.closest('button'))metric('topup_click');});
 document.addEventListener('click',async event=>{const button=event.target.closest('[data-share-report]');if(!button)return;const url=new URL(button.dataset.shareReport||'/predictions',location.origin).href;if(navigator.share){try{await navigator.share({title:'Astrovaish',url});}catch{}}else{location.href='mailto:?subject=Astrovaish&body='+encodeURIComponent(url);}});
 try {new PerformanceObserver(list=>{const last=list.getEntries().at(-1);if(last)window.__astrovaishLCP=last.startTime;}).observe({type:'largest-contentful-paint',buffered:true});let cls=0;new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)cls+=e.value;window.__astrovaishCLS=cls;}).observe({type:'layout-shift',buffered:true});window.addEventListener('pagehide',()=>{if(Number.isFinite(window.__astrovaishLCP))metric('web_vital',{metric:'LCP',value:Math.round(window.__astrovaishLCP)});metric('web_vital',{metric:'CLS',value:cls});});}catch{}
 const download=node('catalog-download');
 if(download){
  const share=document.createElement('button');share.type='button';share.id='report-share-pdf';share.hidden=true;const privacy=document.createElement('p');privacy.className='report-share-note';privacy.hidden=true;download.parentElement.append(share,privacy);
  function shareLabel(){share.textContent=t('sharePdf');privacy.textContent=t('sharePrivate');const visible=!download.hidden&&download.hasAttribute('href');share.hidden=privacy.hidden=!visible;}
  new MutationObserver(shareLabel).observe(download,{attributes:true,attributeFilter:['hidden','href']});document.addEventListener('astrovaish-display-language',shareLabel);ready.then(shareLabel);
  share.addEventListener('click',async()=>{const owner=typeof currentUser!=='undefined'?currentUser?.id:null;const url=new URL(download.href,location.href);if(url.origin!==location.origin||!/^\/api\/birth-reports\/(?:purchases\/)?[a-f0-9-]{36}\/download$/i.test(url.pathname))return;share.disabled=true;try{const response=await fetch(url,{redirect:'error'});if(!response.ok)throw new Error('Could not prepare the PDF for sharing.');const blob=await response.blob();if(blob.type!=='application/pdf'||blob.size>16*1024*1024)throw new Error('Could not prepare the PDF for sharing.');if(!owner||owner!==currentUser?.id)return;const file=new File([blob],'astrovaish-report.pdf',{type:'application/pdf'});if(navigator.canShare?.({files:[file]})){try{await navigator.share({title:'Astrovaish report',files:[file]});return;}catch(error){if(error.name==='AbortError')return;}}const objectUrl=URL.createObjectURL(blob),a=document.createElement('a');a.href=objectUrl;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);node('catalog-status').textContent=t('shareFallback');}catch(error){node('catalog-status').textContent=error.message;}finally{share.disabled=false;}});
 }
 const panchang=document.getElementById('prediction-day-periods')??document.getElementById('prediction-day-periods-title')?.parentElement;
 if(panchang){const links=document.createElement('div');links.className='panchang-share-links';const whatsapp=document.createElement('a'),email=document.createElement('a');whatsapp.href='https://wa.me/?text='+encodeURIComponent('Today’s Panchang · Astrovaish https://astrovaish.com/predictions');whatsapp.target='_blank';whatsapp.rel='noopener noreferrer';whatsapp.textContent='WhatsApp';email.href='mailto:?subject=Today%E2%80%99s%20Panchang&body='+encodeURIComponent('https://astrovaish.com/predictions');email.textContent='Email';links.append(whatsapp,email);panchang.append(links);}
 window.addEventListener('error',()=>metric('client_error'));window.addEventListener('unhandledrejection',()=>metric('client_error'));
 window.AstrovaishLaunch={ready,getCatalog:()=>catalog,getContent:()=>content,getManifest:()=>manifest,confirmOrder,purchaseState,metric,bonusLabel:n=>t('bonus',{n}),bonusConsent:()=>t('bonusConsent')};
 try{const seed=JSON.parse(node('launch-catalog-seed')?.textContent??'null');if(seed){catalog=seed;render();}}catch{}
 const resumeId=new URLSearchParams(location.search).get('purchase');
 if(/^[a-f0-9-]{36}$/i.test(resumeId??'')){
  const button=document.createElement('button');button.type='button';button.className='resume-report-purchase';button.textContent='Verify and resume existing payment';document.getElementById('app-workspace').prepend(button);
  button.addEventListener('click',()=>window.AstrovaishReportForm.verify(async()=>{button.disabled=true;try{const response=await fetch('/api/birth-reports/purchases/'+resumeId,{cache:'no-store'});let result=await response.json();if(!response.ok)throw new Error(result.error??'Could not check this purchase.');if(result.status==='checkout')result=await openRazorpayCheckout(result);location.assign('/payment-status?purchase='+encodeURIComponent(resumeId));}catch(error){button.disabled=false;node('catalog-status').textContent=error.message;}}));
 }
 metric('landing');
})();
