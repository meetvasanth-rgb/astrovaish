import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('./public/report-previews/manifest.json',import.meta.url)));
const content=JSON.parse(readFileSync(new URL('./public/launch-content.json',import.meta.url)));
const responsive=JSON.parse(readFileSync(new URL('./public/responsive/manifest.json',import.meta.url)));
export const reportTitles={'basic-horoscope':'Basic Horoscope','basic-matching':'Basic Horoscope Matching',matching:'Detailed Kundli Matching',wealth:'Wealth & Finance',marriage:'Marriage & Family','doshas-remedies':'Doshas & Remedies','horoscope-2027':'2027 Horoscope','vedic-life':'Full Horoscope'};
const images = {
  'horoscope-2027': 'devotional/surya-medallion.webp',
  'vedic-life': 'site-home-armillary.webp',
  'wealth': 'report-art/career-wealth.jpg',
  'marriage': 'report-art/ishta-deivam-gemstone.jpg',
  'matching': 'report-art/lakshmi-vishnu-matching.jpg',
  'doshas-remedies': 'site-shiva.webp',
  'basic-horoscope': 'devotional/ganesha-medallion.webp',
  'basic-matching': 'report-art/vishnu-lakshmi-thirukalyanam.jpg',
};
export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=value=>JSON.stringify(value).replaceAll('<','\\u003c');
export function renderLaunchPage(html,pathname,params,catalog){
 const report=Object.hasOwn(reportTitles,params.get('report'))?params.get('report'):null;
 const language=content.languages.includes(params.get('language'))?params.get('language'):'en';
 const canonical='https://astrovaish.com'+pathname+(pathname==='/reports'&&report?'?report='+report:'');
 const name=pathname==='/reports'?(report?reportTitles[report]:'Birth Reports'):pathname==='/chat'?'AI Astrology Chat':pathname==='/predictions'?'Today’s Panchang':'Personal Vedic Astrology';
 const price=report?catalog[report]?.label:null;
 const title=pathname==='/'?'Astrovaish · Personal Vedic Astrology':`${name}${price?' · '+price:''} · Astrovaish`;
 const description=pathname==='/reports'?`${name}: full fictional sample PDFs, English, Tamil, Hindi, Malayalam and Telugu, North or South Indian chart layout, transparent pricing and delivery to My reports.`:pathname==='/chat'?'Meet Astrovaish AI personas. See per-minute rates, wallet billing and a free first text answer after verification.':pathname==='/predictions'?'Today’s local Panchang and city timings without an account. Personal readings require sign-in.':'Vedic birth reports, today’s Panchang and clearly labelled AI astrology guidance in five languages.';
 html=html.replace(/<title>[^<]*<\/title>/,`<title>${escapeHtml(title)}</title>`).replace(/<meta name="description"[^>]*>/,`<meta name="description" content="${escapeHtml(description)}">`);
 const metadata=`<link rel="canonical" href="${escapeHtml(canonical)}"><meta property="og:type" content="website"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(canonical)}"><meta property="og:image" content="https://astrovaish.com/${images[report]??'site-ganesha.webp'}"><meta name="twitter:card" content="summary_large_image">`;
 html=html.replace('</head>',metadata+'</head>');
 html=html.replace('<body class="product-site motion-site">',`<body class="product-site motion-site" data-rendered-route="${escapeHtml(pathname)}">`);
 html=html.replace('</head>',`<script type="application/json" id="launch-catalog-seed">${json(catalog)}</script><script type="application/json" id="launch-content-seed">${json(content)}</script><script type="application/json" id="launch-manifest-seed">${json(manifest)}</script><script type="application/json" id="launch-responsive-seed">${json(responsive)}</script><link rel="preload" href="/fonts/DMSans.woff2" as="font" type="font/woff2" crossorigin></head>`);
 html=html.replace(/<([a-z]+)([^>]*data-home-sample-pages="([^"]+)"[^>]*)>[\s\S]*?<\/\1>/g,(all,tag,attributes,id)=>manifest.reports[id]?.[language]?`<${tag}${attributes}>${manifest.reports[id][language].pages}-page sample</${tag}>`:all);
 html=html.replace(/<(strong|span)([^>]*data-home-report-price="([^"]+)"[^>]*)>[\s\S]*?<\/\1>/g,(all,tag,attributes,id)=>catalog[id]?.label?`<${tag}${attributes.replace(/\shidden\b/g,'')}>${escapeHtml(catalog[id].label)}</${tag}>`:all);
 if(pathname!=='/')html=html.replace('<div id="site-home">','<div id="site-home" hidden>');
 if(pathname==='/'){
  html=html.replace(/(<h1[^>]*id="home-title"[^>]*>)[\s\S]*?<\/h1>/,'$1<span class="hero-line">What does your</span> <span class="hero-line">birth chart</span> <span class="hero-line">say?</span></h1>');
 }
 if(pathname==='/reports'){
  const c=content.copy[language],sample=manifest.reports['horoscope-2027'][language],annual=catalog['horoscope-2027'];
  const goals=['horoscope-2027','wealth','marriage','matching','doshas-remedies','vedic-life','basic-horoscope'];
  const hero=`<section id="reports-goal-hero" class="reports-goal-hero"><p class="motion-eyebrow">BIRTH REPORTS · LAHIRI AYANAMSA</p><h1>${language==='en'?'<span>What do you want to</span><span>know about your life?</span>':escapeHtml(c.goalHeading)}</h1><p class="reports-goal-intro">${escapeHtml(c.goalIntro)}</p><nav class="report-goals" aria-label="Choose a life question">${goals.map((id,i)=>`<a href="/reports?report=${id}" data-goal="${id}" aria-current="${(report??'horoscope-2027')===id}">${escapeHtml(c.goals[i])}</a>`).join('')}</nav><p class="reports-trust-line">${escapeHtml(c.sample)} · UPI · PDF · ${escapeHtml(c.total)}</p></section>`;
  const featured=`<section id="reports-featured" class="reports-featured"><img src="/devotional/vinayagar.webp" fetchpriority="high" width="960" height="1280" alt="Vinayagar devotional artwork"><div><p>2027</p><h2>2027 Horoscope</h2><ul>${content.chapters['horoscope-2027'][language].filter((_,i)=>[0,2,4,5].includes(i)).map(ch=>`<li>${escapeHtml(ch)}</li>`).join('')}</ul><p class="featured-sample-pages">${sample.pages} · PDF · 5 languages</p><strong class="featured-price">${escapeHtml(annual?.label??'—')}</strong><p class="featured-bonus">${annual?.bonusMinutes?escapeHtml(c.bonus.replace('{n}',annual.bonusMinutes)):''}</p><div class="featured-actions"><button type="button" data-generate-report="horoscope-2027">${escapeHtml(c.generate)}</button><a class="featured-sample" href="${sample.pdf}" download>${escapeHtml(c.sample)}</a></div></div></section>`;
  const free=`<section id="reports-free-hook" class="reports-free-hook"><div><h2>${escapeHtml(c.freeHeading)}</h2><p>Basic Horoscope · Free</p></div><button type="button" data-generate-report="basic-horoscope">${escapeHtml(c.generate)}</button></section>`;
  html=html.replace('class="product-site motion-site" data-rendered-route','class="product-site motion-site birth-report-mode" data-rendered-route');
  html=html.replace(/(<section id="app-workspace"[^>]*?) hidden>/,'$1 class="birth-reports-workspace">');
  html=html.replace('<section id="report-catalog"',hero+featured+free+'<section id="report-catalog"');
 }
 // Preserve original artwork; send smaller, pre-generated derivatives for the actual screen size.
 html=html.replace(/<img\b[^>]*>/g,tag=>{
  const source=tag.match(/\bsrc="([^"]+)"/),base=source?.[1]?.split('?')[0],variants=responsive[base];
  if(!variants)return tag;
  const tiny=Number(tag.match(/\bwidth="(\d+)"/)?.[1])<=100;
  const sizes=tiny?'48px':'(max-width:767px) calc(100vw - 36px), (max-width:1099px) 50vw, 500px';
  const candidates=variants.filter(v=>tiny||v.width>=Math.min(480,variants.at(-1).width)),fallback=candidates[0];
  tag=tag.replace(source[0],`src="${fallback.src}" srcset="${candidates.map(v=>v.src+' '+v.width+'w').join(', ')}" sizes="${sizes}"`);
  const isHiddenHome=pathname!=='/'&&base!=='/devotional/vinayagar.webp';
  if(isHiddenHome)tag=tag.replace('fetchpriority="high"','fetchpriority="low"');
  const offscreen=tag.includes('loading="lazy"')||isHiddenHome||base==='/site-arunachaleswarar.webp';
  if(offscreen&&!tag.includes('fetchpriority="high"'))tag=tag.replace(/\bsrc="/,'data-lazy-src="').replace(/\bsrcset="/,'data-lazy-srcset="').replace(/\bsizes="/,'data-lazy-sizes="');
  return tag;
 });

 if(['/chat','/predictions'].includes(pathname)){
  const body=pathname==='/chat'?'<h1>AI Astrology Chat</h1><p>Meera, Arjun, Lakshmi, Monica and Rishi are AI personas. Read your calculated chart in English, Tamil, Hindi, Malayalam or Telugu. Verify your account before your first text answer.</p><p>The website wallet starts with a ₹100 top-up. Confirm the displayed per-minute rate before a paid session. A text-chat minute starts with an accepted question; calls are metered while connected when call billing is enabled. See your balance, activity and receipts in the wallet. The first text answer is free after eligible verification.</p><p>AI guidance does not diagnose health or fertility, provide legal or investment instructions, or guarantee a remedy. <a href="/disclaimer">Read the disclaimer</a>.</p>':'<h1>Today’s Panchang</h1><p>Choose a city to see today’s local Panchang timings without an account. Sunrise, sunset, Tithi, Nakshatra and regional daytime periods use the chosen location. Personal readings require sign-in and birth details.</p><p>Enable JavaScript to select a city and load current timings. We do not substitute made-up timings when a provider is unavailable.</p>';
  html=html.replace('<main id="main-content" tabindex="-1">','<main id="main-content" tabindex="-1"><noscript><section class="launch-route-intro">'+body+'</section></noscript>');
 }
 if(pathname==='/reports'){
  const ids=report?[report]:Object.keys(reportTitles);
  const entries=ids.map(id=>{const item=catalog[id],sample=manifest.reports[id]?.[language];const chapters=content.chapters[id]?.[language];return `<article><h2>${escapeHtml(reportTitles[id])}</h2><p>${escapeHtml(item?.label??'Price temporarily unavailable')} · ${sample?.pages??''}-page complete fictional sample · PDF · 5 languages</p>${chapters?`<ol>${chapters.map(ch=>`<li>${escapeHtml(ch)}</li>`).join('')}</ol>`:''}<a href="${escapeHtml(sample?.pdf??'/reports')}">Download full sample PDF</a></article>`;}).join('');
  const intro=`<section id="launch-route-intro" class="launch-route-intro"><h1>${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p>${entries}</section>`;
  html=html.replace('<main id="main-content" tabindex="-1">','<main id="main-content" tabindex="-1"><noscript>'+intro+'</noscript>');
  if(report&&catalog[report]?.amount!=null){const product={'@context':'https://schema.org','@type':'Product',name:reportTitles[report],description,image:'https://astrovaish.com/'+(images[report]??'site-full-horoscope.webp'),brand:{'@type':'Brand',name:'Astrovaish'},offers:{'@type':'Offer',url:canonical,priceCurrency:'INR',price:String(catalog[report].amount),availability:catalog[report].available===false?'https://schema.org/OutOfStock':'https://schema.org/InStock'}};html=html.replace('</head>',`<script type="application/ld+json">${json(product)}</script></head>`);}
 }
 return html;
}
export function sitemap(){const paths=['/','/reports','/chat','/predictions','/about','/privacy','/terms','/refund-policy','/support','/faq',...Object.keys(reportTitles).map(id=>'/reports?report='+id)];return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+escapeHtml('https://astrovaish.com'+p)+'</loc></url>').join('')+'</urlset>';}
export function purchaseReceipt(purchase){const e=escapeHtml,price=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(purchase.amount/100);return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Payment receipt · Astrovaish</title><link rel="stylesheet" href="/site.css"><style>main{max-width:700px;margin:40px auto;padding:24px}dt{font-weight:600}dd{margin:4px 0 20px;overflow-wrap:anywhere}a{display:inline-block;padding:12px}</style></head><body><main><h1>Astrovaish payment receipt</h1><dl><dt>Reference</dt><dd>${e(purchase.id)}</dd><dt>Report</dt><dd>${e(reportTitles[purchase.report]??purchase.title)}</dd><dt>Language / chart</dt><dd>${e(purchase.language??'—')} / ${e(purchase.chartLayout??'—')} Indian</dd><dt>Order / payment</dt><dd>${e(purchase.orderId)} / ${e(purchase.paymentId)}</dd><dt>Total paid, inclusive of taxes</dt><dd>${e(price)}</dd></dl><p>Payment confirmed. This acknowledgement is not a GST tax invoice.</p><a href="/profile?section=my-reports">My reports</a><a href="mailto:contact@astrovaish.com?subject=Payment%20${e(purchase.id)}">Payment support</a></main></body></html>`;}
