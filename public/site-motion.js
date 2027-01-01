(() => {
 'use strict';
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const languages=['en','ta','hi','ml','te'];
 const copy={
  announcement:['Your personal 2027 Horoscope.','உங்களுக்கான 2027 ஜாதகம்.','आपके लिए व्यक्तिगत 2027 राशिफल।','നിങ്ങൾക്കായുള്ള 2027 ജാതകം.','మీ కోసం వ్యక్తిగత 2027 జాతకం.'],
  sampleFirst:['See a full sample first','முதலில் முழு மாதிரியைக் காணுங்கள்','पहले पूरा नमूना देखें','ആദ്യം പൂർണ്ണ മാതൃക കാണുക','ముందుగా పూర్తి నమూనా చూడండి'],
  eyebrow:['Rooted in tradition. Made for you.','மரபின் வழியில். உங்களுக்காக.','परंपरा से जुड़ा। आपके लिए।','പാരമ്പര്യത്തിൽ നിന്ന്. നിങ്ങൾക്കായി.','సంప్రదాయం నుంచి. మీ కోసం.'],
  freeAction:['Get my free horoscope','என் இலவச ஜாதகத்தைப் பெற','मेरी मुफ़्त कुंडली बनाएँ','എന്റെ സൗജന്യ ജാതകം നേടൂ','నా ఉచిత జాతకం పొందండి'],
  trust:['Lahiri ayanamsa · English, Tamil, Hindi, Malayalam & Telugu · Free sample PDFs','லஹிரி அயனாம்சம் · ஆங்கிலம், தமிழ், இந்தி, மலையாளம், தெலுங்கு · இலவச மாதிரி PDF','लाहिड़ी अयनांश · अंग्रेज़ी, तमिल, हिंदी, मलयालम और तेलुगु · मुफ़्त नमूना PDF','ലാഹിരി അയനാംശം · ഇംഗ്ലീഷ്, തമിഴ്, ഹിന്ദി, മലയാളം, തെലുങ്ക് · സൗജന്യ മാതൃകാ PDF','లాహిరి అయనాంశం · ఆంగ్లం, తమిళం, హిందీ, మలయాళం, తెలుగు · ఉచిత నమూనా PDFలు'],
  explore:['Explore your possibilities','உங்கள் வாய்ப்புகளை அறியுங்கள்','अपनी संभावनाएँ जानें','നിങ്ങളുടെ സാധ്യതകൾ അറിയൂ','మీ అవకాశాలను తెలుసుకోండి'],
  personalYear:['A year of possibilities','வாய்ப்புகள் நிறைந்த ஓர் ஆண்டு','संभावनाओं से भरा एक साल','സാധ്യതകളുടെ ഒരു വർഷം','అవకాశాలతో నిండిన సంవత్సరం'],
  newYear:['New Year','புத்தாண்டு','नया साल','പുതുവർഷം','కొత్త సంవత్సరం'],
  seeSample:['See full sample','முழு மாதிரியைக் காண','पूरा नमूना देखें','പൂർണ്ണ മാതൃക കാണൂ','పూర్తి నమూనా చూడండి'],
  reportsIntro:['A little clarity. A deeper understanding of you.','ஒரு தெளிவு. உங்களை இன்னும் ஆழமாகப் புரிந்துகொள்ள.','थोड़ी स्पष्टता। खुद को और गहराई से समझें।','കുറച്ചു വ്യക്തത. നിങ്ങളെ കൂടുതൽ അറിയാൻ.','కొంత స్పష్టత. మిమ్మల్ని మరింతగా అర్థం చేసుకోవడానికి.'],
  sampleLengths:['Page counts describe complete fictional samples. Your report length varies by chart and language.','பக்க எண்ணிக்கை முழுமையான கற்பனை மாதிரிக்கானது. ஜாதகத்திற்கும் மொழிக்கும் ஏற்ப உங்கள் அறிக்கையின் நீளம் மாறும்.','पृष्ठों की संख्या पूरे काल्पनिक नमूनों की है। आपकी रिपोर्ट की लंबाई कुंडली और भाषा के अनुसार बदलती है।','പേജ് എണ്ണം പൂർണ്ണ സാങ്കൽപ്പിക മാതൃകകളുടേതാണ്. ജാതകവും ഭാഷയും അനുസരിച്ച് നീളം മാറും.','పేజీల సంఖ్య పూర్తి కల్పిత నమూనాలది. మీ నివేదిక పొడవు చక్రం, భాషను బట్టి మారుతుంది.'],
  conversation:['A conversation, with your chart in mind','உங்கள் ஜாதகத்தின் அடிப்படையில் ஓர் உரையாடல்','आपकी कुंडली को ध्यान में रखकर एक बातचीत','നിങ്ങളുടെ ജാതകത്തെ ആധാരമാക്കി ഒരു സംഭാഷണം','మీ చక్రం ఆధారంగా ఒక సంభాషణ'],
  firstAnswer:['First text answer free after verification.','சரிபார்த்த பின் முதல் உரை பதில் இலவசம்.','सत्यापन के बाद पहला टेक्स्ट उत्तर मुफ़्त।','സ്ഥിരീകരണത്തിന് ശേഷം ആദ്യ ടെക്സ്റ്റ് മറുപടി സൗജന്യം.','ధృవీకరణ తర్వాత మొదటి టెక్స్ట్ సమాధానం ఉచితం.'],
  aiChat:['AI chat','AI உரையாடல்','AI चैट','AI ചാറ്റ്','AI చాట్'],
  chatPreview:['A glimpse of chat','உரையாடலின் ஒரு பார்வை','चैट की एक झलक','ചാറ്റിന്റെ ഒരു കാഴ്ച','చాట్ యొక్క ఒక చూపు'],
  typingPreview:['Meera is typing','மீரா எழுதுகிறார்','मीरा लिख रही हैं','മീര എഴുതുന്നു','మీరా టైప్ చేస్తున్నారు'],
  dailyRhythm:['Find your daily rhythm','உங்கள் நாளின் தாளத்தை உணருங்கள்','अपने दिन की लय पाएँ','നിങ്ങളുടെ ദിവസത്തിന്റെ താളം കണ്ടെത്തൂ','మీ రోజు లయను తెలుసుకోండి'],
  panchangTitle:['A moment for today.','இன்றைக்கான ஒரு தருணம்.','आज के लिए एक पल।','ഇന്നേക്കായി ഒരു നിമിഷം.','నేటి కోసం ఒక క్షణం.'],
  panchangIntro:['Local Panchang timings, a little space to pause. Open to everyone.','உள்ளூர் பஞ்சாங்க நேரங்கள். சற்று நிதானிக்க ஓர் இடம். அனைவருக்கும் இலவசம்.','स्थानीय पंचांग समय और ठहरने की थोड़ी जगह। सभी के लिए।','പ്രാദേശിക പഞ്ചാംഗ സമയങ്ങൾ. ഒന്നു നിൽക്കാൻ ഇടം. എല്ലാവർക്കുമായി.','స్థానిక పంచాంగ సమయాలు, కాస్త విశ్రాంతికి చోటు. అందరికీ అందుబాటులో.'],
  openPanchang:['Open today’s Panchang','இன்றைய பஞ்சாங்கத்தைக் காண','आज का पंचांग देखें','ഇന്നത്തെ പഞ്ചാംഗം കാണൂ','నేటి పంచాంగం చూడండి'],
  changeCity:['Change city','ஊரை மாற்ற','शहर बदलें','നഗരം മാറ്റൂ','నగరం మార్చండి'],
  todayLabel:['Today','இன்று','आज','ഇന്ന്','నేడు'],
  sunrise:['Sunrise','சூரிய உதயம்','सूर्योदय','സൂര്യോദയം','సూర్యోదయం'],
  sunset:['Sunset','சூரிய அஸ்தமனம்','सूर्यास्त','സൂര്യാസ്തമയം','సూర్యాస్తమయం'],
  tithi:['Tithi','திதி','तिथि','തിഥി','తిథి'],
  nakshatra:['Nakshatra','நட்சத்திரம்','नक्षत्र','നക്ഷത്രം','నక్షత్రం'],
  rahuKalam:['Rahu Kalam','ராகு காலம்','राहु काल','രാഹുകാലം','రాహు కాలం'],
  timingWaiting:['Today’s local timings appear here.','இன்றைய உள்ளூர் நேரங்கள் இங்கே தெரியும்.','आज के स्थानीय समय यहाँ दिखेंगे।','ഇന്നത്തെ പ്രാദേശിക സമയങ്ങൾ ഇവിടെ കാണാം.','నేటి స్థానిక సమయాలు ఇక్కడ కనిపిస్తాయి.'],
  timingLoading:['Loading today’s Panchang…','இன்றைய பஞ்சாங்கம் வருகிறது…','आज का पंचांग लोड हो रहा है…','ഇന്നത്തെ പഞ്ചാംഗം ലഭ്യമാക്കുന്നു…','నేటి పంచాంగం లోడ్ అవుతోంది…'],
  timingError:['Timings are temporarily unavailable. Open Panchang or try again.','நேரங்கள் இப்போது கிடைக்கவில்லை. பஞ்சாங்கத்தைத் திறக்கவும் அல்லது மீண்டும் முயலவும்.','समय अभी उपलब्ध नहीं हैं। पंचांग खोलें या फिर कोशिश करें।','സമയങ്ങൾ ഇപ്പോൾ ലഭ്യമല്ല. പഞ്ചാംഗം തുറക്കൂ അല്ലെങ്കിൽ വീണ്ടും ശ്രമിക്കൂ.','సమయాలు ప్రస్తుతం అందుబాటులో లేవు. పంచాంగం తెరవండి లేదా మళ్లీ ప్రయత్నించండి.'],
  timingNote:['Local timings for the city shown. Lunar details are at local noon.','காட்டப்பட்ட ஊரின் உள்ளூர் நேரங்கள். திதி, நட்சத்திரம் உள்ளூர் நண்பகலுக்கானவை.','दिखाए गए शहर के स्थानीय समय। तिथि और नक्षत्र स्थानीय दोपहर के हैं।','കാണിച്ച നഗരത്തിന്റെ പ്രാദേശിക സമയങ്ങൾ. തിഥിയും നക്ഷത്രവും പ്രാദേശിക ഉച്ചയ്ക്കുള്ളതാണ്.','చూపిన నగరపు స్థానిక సమయాలు. తిథి, నక్షత్రం స్థానిక మధ్యాహ్నానికి సంబంధించినవి.'],
  retry:['Try again','மீண்டும் முயலுங்கள்','फिर कोशिश करें','വീണ്ടും ശ്രമിക്കൂ','మళ్లీ ప్రయత్నించండి'],
  sacredPause:['A sacred pause','ஒரு தெய்வீகத் தருணம்','एक पावन विराम','ഒരു പവിത്ര ഇടവേള','ఒక పవిత్ర విరామం'],
  devotionTitle:['A little closer to the divine.','இறையருளுக்கு இன்னும் அருகில்.','दिव्यता के थोड़ा और करीब।','ദൈവികതയോട് കുറച്ചുകൂടി അടുത്ത്.','దైవత్వానికి మరింత చేరువగా.'],
  pauseGallery:['Pause gallery','படங்களை நிறுத்த','गैलरी रोकें','ഗാലറി നിർത്തൂ','గ్యాలరీ ఆపండి'],
  playGallery:['Play gallery','படங்களை இயக்க','गैलरी चलाएँ','ഗാലറി ചലിപ്പിക്കൂ','గ్యాలరీ నడపండి'],
  simpleBeginning:['A simple beginning','ஒரு எளிய தொடக்கம்','एक सरल शुरुआत','ഒരു ലളിതമായ തുടക്കം','ఒక సులభమైన ప్రారంభం'],
  howTitle:['Your chart. Your language. Your pace.','உங்கள் ஜாதகம். உங்கள் மொழி. உங்கள் நேரம்.','आपकी कुंडली। आपकी भाषा। आपकी रफ़्तार।','നിങ്ങളുടെ ജാതകം. നിങ്ങളുടെ ഭാഷ. നിങ്ങളുടെ വേഗത്തിൽ.','మీ చక్రం. మీ భాష. మీ వేగం.'],
  stepOne:['Enter your birth details','பிறப்பு விவரங்களை உள்ளிடுங்கள்','जन्म विवरण भरें','ജനന വിവരങ്ങൾ നൽകൂ','జన్మ వివరాలు నమోదు చేయండి'],
  stepOneBody:['Your date, local time and birthplace are the starting point.','பிறந்த தேதி, உள்ளூர் நேரம், ஊர் — இவையே தொடக்கம்.','जन्म की तारीख, स्थानीय समय और जन्मस्थान से शुरुआत होती है।','ജനന തീയതി, പ്രാദേശിക സമയം, ജനനസ്ഥലം എന്നിവയാണ് തുടക്കം.','మీ పుట్టిన తేదీ, స్థానిక సమయం, జన్మస్థలం ప్రారంభ బిందువులు.'],
  stepTwo:['Your Vedic chart, calculated','கணக்கிடப்பட்ட உங்கள் வேத ஜாதகம்','आपकी वैदिक कुंडली की गणना','നിങ്ങളുടെ വൈദിക ജാതകം കണക്കാക്കുന്നു','మీ వైదిక చక్రం లెక్కించబడుతుంది'],
  stepTwoBody:['Lahiri ayanamsa. Your choice of South or North Indian layout.','லஹிரி அயனாம்சம். தென்னிந்திய அல்லது வடஇந்தியக் கட்டம் — உங்கள் விருப்பம்.','लाहिड़ी अयनांश। दक्षिण या उत्तर भारतीय शैली, आपकी पसंद।','ലാഹിരി അയനാംശം. ദക്ഷിണ അല്ലെങ്കിൽ ഉത്തര ഇന്ത്യൻ ശൈലി തിരഞ്ഞെടുക്കാം.','లాహిరి అయనాంశం. దక్షిణ లేదా ఉత్తర భారతీయ శైలి మీ ఎంపిక.'],
  stepThree:['Find a little clarity','சற்று தெளிவு பெறுங்கள்','थोड़ी स्पष्टता पाएँ','കുറച്ചു വ്യക്തത കണ്ടെത്തൂ','కొంత స్పష్టత పొందండి'],
  stepThreeBody:['Read your report, or ask an AI astrologer in your language.','அறிக்கையைப் படியுங்கள் அல்லது உங்கள் மொழியில் AI ஜோதிடரிடம் கேளுங்கள்.','अपनी रिपोर्ट पढ़ें या अपनी भाषा में AI ज्योतिषी से पूछें।','റിപ്പോർട്ട് വായിക്കൂ, അല്ലെങ്കിൽ നിങ്ങളുടെ ഭാഷയിൽ AI ജ്യോതിഷിയോട് ചോദിക്കൂ.','మీ నివేదిక చదవండి లేదా మీ భాషలో AI జ్యోతిష్కుడిని అడగండి.'],
  motionPreference:['Enjoy Astrovaish at your pace.','உங்கள் விருப்பமான வேகத்தில் ஆஸ்ட்ரோவைஷ்.','अपनी रफ़्तार से Astrovaish का अनुभव लें।','നിങ്ങളുടെ വേഗത്തിൽ Astrovaish ആസ്വദിക്കൂ.','మీ వేగంతో Astrovaishను ఆస్వాదించండి.'],
  pauseMotion:['Pause motion','அசைவுகளை நிறுத்த','एनिमेशन रोकें','ചലനം നിർത്തൂ','కదలికలు ఆపండి'],
  playMotion:['Play motion','அசைவுகளை இயக்க','एनिमेशन चलाएँ','ചലനം തുടങ്ങൂ','కదలికలు నడపండి'],
  reducedMotion:['Motion reduced','அசைவுகள் குறைக்கப்பட்டன','एनिमेशन कम है','ചലനം കുറച്ചു','కదలికలు తగ్గించబడ్డాయి']
 };
 function language(){return languages.includes(root.lang)?root.lang:'en';}
 function t(key){return copy[key]?.[languages.indexOf(language())]??key;}
 function localize(){
  document.querySelectorAll('[data-motion-text]').forEach(node=>{node.textContent=t(node.dataset.motionText);});
  const tickerText={en:['Free Basic Horoscope','2027 Horoscope','Daily Panchang','AI chat in your language','Temple suggestions'],ta:['இலவச அடிப்படை ஜாதகம்','2027 ஜாதகம்','தினசரிப் பஞ்சாங்கம்','உங்கள் மொழியில் AI உரையாடல்','கோயில் பரிந்துரைகள்'],hi:['मुफ़्त मूल कुंडली','2027 राशिफल','दैनिक पंचांग','आपकी भाषा में AI चैट','मंदिर सुझाव'],ml:['സൗജന്യ അടിസ്ഥാന ജാതകം','2027 ജാതകം','ദൈനംദിന പഞ്ചാംഗം','നിങ്ങളുടെ ഭാഷയിൽ AI ചാറ്റ്','ക്ഷേത്ര നിർദേശങ്ങൾ'],te:['ఉచిత ప్రాథమిక జాతకం','2027 జాతకం','రోజువారీ పంచాంగం','మీ భాషలో AI చాట్','ఆలయ సూచనలు']}[language()];
  document.querySelectorAll('.wisdom-ticker-track>div').forEach(group=>group.querySelectorAll('span').forEach((node,i)=>node.textContent=tickerText[i]));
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

 let manuallyPaused=false;
 try{manuallyPaused=localStorage.getItem('astrovaish:motion-paused')==='true';}catch{}
 const toggle=document.getElementById('site-motion-toggle');
 function updateMotion(){const paused=manuallyPaused||reduced.matches;root.toggleAttribute('data-motion-paused',paused);if(toggle){toggle.textContent=t(reduced.matches?'reducedMotion':paused?'playMotion':'pauseMotion');toggle.setAttribute('aria-pressed',String(paused));toggle.disabled=reduced.matches;}document.dispatchEvent(new Event('astrovaish-motion-change'));}
 toggle?.addEventListener('click',()=>{manuallyPaused=!manuallyPaused;try{localStorage.setItem('astrovaish:motion-paused',String(manuallyPaused));}catch{}updateMotion();});
 reduced.addEventListener('change',updateMotion);document.addEventListener('astrovaish-display-language',updateMotion);updateMotion();
 document.addEventListener('visibilitychange',()=>root.toggleAttribute('data-document-hidden',document.hidden));

 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){if(!reduced.matches&&!manuallyPaused)entry.target.classList.add('motion-arrived');observer.unobserve(entry.target);}}),{threshold:.12,rootMargin:'0px 0px -15px 0px'});document.querySelectorAll('[data-motion-reveal],.report-card,.report-preview,.prediction-card,.legal-page').forEach((node,index)=>{node.style.setProperty('--reveal-delay',Math.min(index%4,3)*65+'ms');observer.observe(node);});}
 const main=document.getElementById('main-content');
 if(main)new MutationObserver(records=>{for(const record of records){const node=record.target;if(record.attributeName==='hidden'&&!node.hidden&&node.offsetHeight>0&&!reduced.matches&&!manuallyPaused){node.classList.remove('motion-page-enter');requestAnimationFrame(()=>node.classList.add('motion-page-enter'));}}}).observe(main,{subtree:true,attributes:true,attributeFilter:['hidden']});
 const log=document.getElementById('ai-chat-log');
 if(log)new MutationObserver(records=>{if(reduced.matches||manuallyPaused)return;for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1&&node.classList.contains('ai-bubble'))node.classList.add('motion-new-message');}).observe(log,{childList:true});
 const avatar=document.querySelector('.chat-current-avatar');
 if(avatar)new MutationObserver(()=>{if(reduced.matches||manuallyPaused)return;avatar.classList.remove('motion-identity');requestAnimationFrame(()=>avatar.classList.add('motion-identity'));}).observe(avatar,{attributes:true,attributeFilter:['src']});
 for(const id of ['wallet-balance','chat-wallet-balance']){const node=document.getElementById(id);if(node)new MutationObserver(()=>{if(reduced.matches||manuallyPaused)return;node.classList.remove('motion-money-updated');requestAnimationFrame(()=>node.classList.add('motion-money-updated'));}).observe(node,{childList:true,characterData:true,subtree:true});}

 let sampleManifest;
 function sampleLinks(){if(!sampleManifest)return;const lang=language();document.querySelectorAll('[data-home-sample]').forEach(link=>{const sample=sampleManifest.reports?.[link.dataset.homeSample]?.[lang];if(sample){link.href=sample.pdf+(sampleManifest.version?'?v='+encodeURIComponent(sampleManifest.version):'');link.hreflang=lang;}});document.querySelectorAll('[data-home-sample-pages]').forEach(node=>{const sample=sampleManifest.reports?.[node.dataset.homeSamplePages]?.[lang];node.textContent=sample?({en:`${sample.pages}-page sample`,ta:`${sample.pages} பக்க மாதிரி`,hi:`${sample.pages} पृष्ठ नमूना`,ml:`${sample.pages} പേജ് മാതൃക`,te:`${sample.pages} పేజీల నమూనా`}[lang]):'';});}
 if(document.getElementById('site-home'))fetch('/report-previews/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject()).then(data=>{sampleManifest=data;sampleLinks();}).catch(()=>{});
 document.addEventListener('astrovaish-display-language',sampleLinks);

 const track=document.querySelector('.devotional-track'),gallery=track?.closest('.devotional-gallery'),surface=gallery?.querySelector('.devotional-window'),galleryToggle=gallery?.querySelector('.gallery-motion-toggle');
 if(track&&surface){surface.dataset.galleryMotion='';const group=track.firstElementChild;for(let i=0;i<2;i++){const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.querySelectorAll('a,button,[tabindex]').forEach(node=>node.setAttribute('tabindex','-1'));track.append(clone);}let paused=false,drag,offset=0,visible=false,suppressClick=false;
  function normalize(value){const width=group.offsetWidth||1;return-(((-value%width)+width)%width);}
  function place(value){offset=normalize(value);track.style.setProperty('--devotional-from',offset+'px');}
  function playback(){track.dataset.auto=String(visible&&!reduced.matches&&!manuallyPaused);track.dataset.paused=String(paused||!!drag||document.hidden);galleryToggle.textContent=t(paused?'playGallery':'pauseGallery');galleryToggle.setAttribute('aria-pressed',String(paused));track.style.setProperty('--devotional-distance',group.offsetWidth+'px');}
  galleryToggle.hidden=false;galleryToggle.addEventListener('click',()=>{paused=!paused;playback();});
  function currentOffset(){const matrix=new DOMMatrixReadOnly(getComputedStyle(track).transform);return matrix.m41;}
  surface.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;suppressClick=false;drag={id:e.pointerId,x:e.clientX,start:currentOffset()};playback();});
  surface.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>10){suppressClick=true;surface.setPointerCapture(e.pointerId);track.style.animation='none';place(drag.start+dx);}});
  function end(e){if(drag?.id!==e.pointerId)return;drag=null;track.style.removeProperty('animation');playback();}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,end);
  surface.addEventListener('pointerleave',e=>{if(!surface.hasPointerCapture(e.pointerId))end(e);});
  surface.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();suppressClick=false;}},true);
  surface.addEventListener('focusin',e=>{const card=e.target.closest('[data-temple-id]');if(!card)return;const rect=card.getBoundingClientRect(),viewport=surface.getBoundingClientRect();if(rect.left<viewport.left||rect.right>viewport.right){const next=currentOffset()-(rect.left-viewport.left);track.style.animation='none';place(next);requestAnimationFrame(()=>{track.style.removeProperty('animation');playback();});}});
  surface.addEventListener('dragstart',e=>e.preventDefault());surface.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const next=currentOffset()+(e.key==='ArrowLeft'?230:-230);track.style.animation='none';place(next);requestAnimationFrame(()=>{track.style.removeProperty('animation');playback();});});
  new ResizeObserver(playback).observe(group);if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback();}).observe(surface);else{visible=true;playback();}
  document.addEventListener('astrovaish-motion-change',playback);document.addEventListener('visibilitychange',playback);document.addEventListener('astrovaish-display-language',playback);
 }

 const widget=document.getElementById('home-panchang-widget');let timingData,timingState='timingWaiting',timingRequest,refreshTimer;
 const starNames={
  en:['Ashwini','Bharani','Krittika','Rohini','Mrigashirsha','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'],
  ta:['அசுவினி','பரணி','கார்த்திகை','ரோகிணி','மிருகசீரிடம்','திருவாதிரை','புனர்பூசம்','பூசம்','ஆயில்யம்','மகம்','பூரம்','உத்திரம்','அஸ்தம்','சித்திரை','சுவாதி','விசாகம்','அனுஷம்','கேட்டை','மூலம்','பூராடம்','உத்திராடம்','திருவோணம்','அவிட்டம்','சதயம்','பூரட்டாதி','உத்திரட்டாதி','ரேவதி'],
  hi:['अश्विनी','भरणी','कृत्तिका','रोहिणी','मृगशिरा','आर्द्रा','पुनर्वसु','पुष्य','आश्लेषा','मघा','पूर्वा फाल्गुनी','उत्तरा फाल्गुनी','हस्त','चित्रा','स्वाति','विशाखा','अनुराधा','ज्येष्ठा','मूल','पूर्वाषाढ़ा','उत्तराषाढ़ा','श्रवण','धनिष्ठा','शतभिषा','पूर्वाभाद्रपद','उत्तराभाद्रपद','रेवती'],
  ml:['അശ്വതി','ഭരണി','കാർത്തിക','രോഹിണി','മകയിരം','തിരുവാതിര','പുണർതം','പൂയം','ആയില്യം','മകം','പൂരം','ഉത്രം','അത്തം','ചിത്തിര','ചോതി','വിശാഖം','അനിഴം','തൃക്കേട്ട','മൂലം','പൂരാടം','ഉത്രാടം','തിരുവോണം','അവിട്ടം','ചതയം','പൂരുരുട്ടാതി','ഉത്രട്ടാതി','രേവതി'],
  te:['అశ్విని','భరణి','కృత్తిక','రోహిణి','మృగశిర','ఆరుద్ర','పునర్వసు','పుష్యమి','ఆశ్లేష','మఖ','పూర్వ ఫల్గుణి','ఉత్తర ఫల్గుణి','హస్త','చిత్త','స్వాతి','విశాఖ','అనూరాధ','జ్యేష్ఠ','మూల','పూర్వాషాఢ','ఉత్తరాషాఢ','శ్రవణం','ధనిష్ఠ','శతభిషం','పూర్వాభాద్ర','ఉత్తరాభాద్ర','రేవతి']
 };
 const lunarNames={
  en:['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadashi','Dwadashi','Trayodashi','Chaturdashi','Purnima','Amavasya'],
  ta:['பிரதமை','துவிதியை','திருதியை','சதுர்த்தி','பஞ்சமி','சஷ்டி','சப்தமி','அஷ்டமி','நவமி','தசமி','ஏகாதசி','துவாதசி','திரயோதசி','சதுர்த்தசி','பௌர்ணமி','அமாவாசை'],
  hi:['प्रतिपदा','द्वितीया','तृतीया','चतुर्थी','पंचमी','षष्ठी','सप्तमी','अष्टमी','नवमी','दशमी','एकादशी','द्वादशी','त्रयोदशी','चतुर्दशी','पूर्णिमा','अमावस्या'],
  ml:['പ്രതിപദം','ദ്വിതീയ','തൃതീയ','ചതുർത്ഥി','പഞ്ചമി','ഷഷ്ഠി','സപ്തമി','അഷ്ടമി','നവമി','ദശമി','ഏകാദശി','ദ്വാദശി','ത്രയോദശി','ചതുർദശി','പൗർണമി','അമാവാസി'],
  te:['పాడ్యమి','విదియ','తదియ','చవితి','పంచమి','షష్ఠి','సప్తమి','అష్టమి','నవమి','దశమి','ఏకాదశి','ద్వాదశి','త్రయోదశి','చతుర్దశి','పౌర్ణమి','అమావాస్య']
 };
 function lunarTerm(name,values){const key=String(name??'').toLowerCase().replace(/[^a-z]/g,'');const index=values.en.findIndex(p=>p.toLowerCase().replace(/[^a-z]/g,'')===key);return index<0?name:values[language()][index];}
 const write=(id,value)=>{const node=document.getElementById(id);if(node)node.textContent=value;};
 function renderTimings(){if(!widget)return;write('home-panchang-status',t(timingState));if(!timingData)return;const zone=timingData.timeZone||'Asia/Kolkata',format=value=>Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat(language()+'-IN',{hour:'numeric',minute:'2-digit',timeZone:zone}).format(new Date(value)):'—';const data=timingData.panchang;const day=timingData.timings?.filter(p=>p.day);const sunrise=data?.sunrise??day?.[0]?.start,sunset=data?.sunset??day?.at(-1)?.end;write('home-panchang-city',timingData.place);write('home-sunrise',format(sunrise));write('home-sunset',format(sunset));write('home-tithi',lunarTerm(data?.tithi?.name,lunarNames)??'—');write('home-nakshatra',lunarTerm(data?.nakshatra?.name,starNames)??'—');const rahu=timingData.dayPeriods?.find(p=>p.id==='rahu');write('home-rahu',rahu?format(rahu.start)+' – '+format(rahu.end):'—');const start=Date.parse(sunrise),end=Date.parse(sunset);if(Number.isFinite(start)&&end>start){const progress=Math.max(0,Math.min(1,(Date.now()-start)/(end-start)));widget.style.setProperty('--sun-x',(24+312*progress)+'px');widget.style.setProperty('--sun-y',(128-436*progress*(1-progress))+'px');widget.dataset.ready='';}}
 async function loadTimings(){if(!widget||timingRequest)return;widget.setAttribute('aria-busy','true');timingState='timingLoading';renderTimings();document.getElementById('home-panchang-retry').hidden=true;timingRequest=new AbortController();try{const response=await fetch('/api/predictions/timings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:{place:'Chennai, India',lat:13.08,lon:80.27,timeZone:'Asia/Kolkata'},chartLayout:'south',summary:true}),signal:timingRequest.signal});if(!response.ok)throw new Error('timings');timingData=await response.json();timingState='timingNote';}catch{timingState='timingError';document.getElementById('home-panchang-retry').hidden=false;}finally{widget.setAttribute('aria-busy','false');timingRequest=null;renderTimings();}}
 document.getElementById('home-panchang-retry')?.addEventListener('click',loadTimings);document.addEventListener('astrovaish-display-language',renderTimings);
 if(widget){if('IntersectionObserver'in window){const observer=new IntersectionObserver(([entry])=>{clearInterval(refreshTimer);if(entry.isIntersecting){if(!timingData)loadTimings();refreshTimer=setInterval(()=>{if(document.hidden)return;const today=new Intl.DateTimeFormat('en-CA',{timeZone:timingData?.timeZone??'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());if(timingData&&timingData.date!==today)loadTimings();else renderTimings();},60000);}});observer.observe(widget);}else loadTimings();}
})();
