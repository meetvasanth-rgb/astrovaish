(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const languages=['en','ta','hi','ml','te'];
 const copy={
  announcement:['Your 2027, made personal.','உங்களுக்கான 2027 ஜாதகம்.','आपके लिए व्यक्तिगत 2027 राशिफल।','നിങ്ങൾക്കായുള്ള 2027 ജാതകം.','మీ కోసం వ్యక్తిగత 2027 జాతకం.'],
  sampleFirst:['See a full sample first','முதலில் முழு மாதிரியைக் காணுங்கள்','पहले पूरा नमूना देखें','ആദ്യം പൂർണ്ണ മാതൃക കാണുക','ముందుగా పూర్తి నమూనా చూడండి'],
  eyebrow:['Rooted in tradition. Made for you.','மரபின் வழியில். உங்களுக்காக.','परंपरा से जुड़ा। आपके लिए।','പാരമ്പര്യത്തിൽ നിന്ന്. നിങ്ങൾക്കായി.','సంప్రదాయం నుంచి. మీ కోసం.'],
  freeAction:['Get my free horoscope','என் இலவச ஜாதகத்தைப் பெற','मेरी मुफ़्त कुंडली बनाएँ','എന്റെ സൗജന്യ ജാതകം നേടൂ','నా ఉచిత జాతకం పొందండి'],
  trust:['Lahiri ayanamsa · English, Tamil, Hindi, Malayalam & Telugu · Free sample PDFs','லஹிரி அயனாம்சம் · ஆங்கிலம், தமிழ், இந்தி, மலையாளம், தெலுங்கு · இலவச மாதிரி PDF','लाहिड़ी अयनांश · अंग्रेज़ी, तमिल, हिंदी, मलयालम और तेलुगु · मुफ़्त नमूना PDF','ലാഹിരി അയനാംശം · ഇംഗ്ലീഷ്, തമിഴ്, ഹിന്ദി, മലയാളം, തെലുങ്ക് · സൗജന്യ മാതൃകാ PDF','లాహిరి అయనాంశం · ఆంగ్లం, తమిళం, హిందీ, మలయాళం, తెలుగు · ఉచిత నమూనా PDFలు'],
  explore:['Explore your possibilities','உங்கள் வாய்ப்புகளை அறியுங்கள்','अपनी संभावनाएँ जानें','നിങ്ങളുടെ സാധ്യതകൾ അറിയൂ','మీ అవకాశాలను తెలుసుకోండి'],
  personalYear:['A year of possibilities','வாய்ப்புகள் நிறைந்த ஓர் ஆண்டு','संभावनाओं से भरा एक साल','സാധ്യതകളുടെ ഒരു വർഷം','అవకాశాలతో నిండిన సంవత్సరం']
 };
 function language(){return languages.includes(root.lang)?root.lang:'en';}
 function t(key){return copy[key]?.[languages.indexOf(language())]??key;}
 function localize(){
  document.querySelectorAll('[data-motion-text]').forEach(node=>{node.textContent=t(node.dataset.motionText);});
  const title=document.getElementById('home-title');
  if(title){const lines={en:['What does your','birth chart','say?'],ta:['உங்கள் பிறந்த','ஜாதகம் என்ன','சொல்கிறது?'],hi:['आपकी जन्म','कुंडली क्या','कहती है?'],ml:['നിങ്ങളുടെ ജനന','ജാതകം എന്തു','പറയുന്നു?'],te:['మీ జన్మ','చక్రం ఏమి','చెబుతోంది?']}[language()];title.setAttribute('aria-label',lines.join(' '));title.replaceChildren(...lines.flatMap((text,index)=>{const span=document.createElement('span');span.className='hero-line';span.style.setProperty('--line-index',index);span.setAttribute('aria-hidden','true');span.textContent=text;return index?[document.createTextNode(' '),span]:[span];}));}
 }
 localize();document.addEventListener('astrovaish-display-language',localize);
 const announcement=document.querySelector('.year-announcement'),dismiss=announcement?.querySelector('button');
 if(dismiss){try{announcement.hidden=sessionStorage.getItem('astrovaish:announcement:2027')==='dismissed';}catch{}dismiss.hidden=false;dismiss.addEventListener('click',()=>{announcement.hidden=true;try{sessionStorage.setItem('astrovaish:announcement:2027','dismissed');}catch{}});}
 const header=document.querySelector('.site-header');
 if(header&&'IntersectionObserver'in window){const sentinel=document.createElement('div');sentinel.className='header-sentinel';sentinel.setAttribute('aria-hidden','true');document.body.prepend(sentinel);new IntersectionObserver(([entry])=>header.classList.toggle('is-scrolled',!entry.isIntersecting),{threshold:0}).observe(sentinel);}
 const ticker=document.querySelector('.wisdom-ticker-track');
 if(ticker){const clone=ticker.firstElementChild.cloneNode(true);clone.setAttribute('aria-hidden','true');ticker.append(clone);ticker.dataset.loop='';}
})();
