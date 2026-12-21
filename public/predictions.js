(() => {
  const element = id => document.getElementById('prediction-' + id);
  const page = document.querySelector('#predictions-page');
  if (!page) return;

  const dateAt = day => new Date(day + 'T12:00:00Z');
  const dateLabel = (day, options) => dateAt(day).toLocaleDateString(appLanguage.current + '-IN', { ...options, timeZone:'UTC' });
  const shortDate = day => dateLabel(day, { month:'short', day:'numeric' });
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  const dayIn = zone => {
    const parts = new Intl.DateTimeFormat('en', { timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit' })
      .formatToParts(new Date());
    const value = type => parts.find(part => part.type === type).value;
    return [value('year'), value('month'), value('day')].join('-');
  };
  const getStored = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const storeValue = (key, value) => {
    try { localStorage.setItem(key, value); } catch {}
  };
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const write = (id, text) => { element(id).textContent = text; };

  const mantras = [
    ['Om Suryaya Namah', 'Salutations to Surya, the Sun.', 6.94],
    ['Om Namah Shivaya', 'Salutations to Lord Shiva.', 7.214],
    ['Om Mangalaya Namaha', 'Salutations to Mangala, Mars.', 7.61],
    ['Om Budhaya Namaha', 'Salutations to Budha, Mercury.', 8],
    ['Om Brihaspataye Namaha', 'Salutations to Brihaspati, Jupiter.', 8.14],
    ['Om Shukraya Namaha', 'Salutations to Shukra, Venus.', 7.9],
    ['Om Shanaishcharaya Namaha', 'Salutations to Shani, Saturn.', 7.84]
  ];
  const mantraGoal = 108;
  // The tracks overlap the end and start of each phrase by 160 ms.
  const mantraOverlap = 0.16;
  const timingCopy = {
    en: {
      title:'Auspicious Timings', display:'Display language',
      current:'Current period', next:'Next favourable period', now:'Now',
      ends:'Ends at', remaining:'remaining', loading:'Loading city timings…', signIn:'Sign in to see local timings.',
      signInButton:'Sign in', retry:'Try again', unavailable:'Local timings are temporarily unavailable.',
      noCurrent:'Between periods', noNext:'No further favourable period in this schedule.',
      list:'See all periods', cityEdit:'Change timing city', city:'City', search:'Search', cityPlaceholder:'Search for a city',
      resetCity:'Use default city', shortQuery:'Enter at least two letters.', searching:'Looking up cities…',
      chooseCity:'Choose a city below.', noCity:'No matching city. Try adding the state or country.',
      cityError:'City search is temporarily unavailable.', languageError:'Your display language could not be saved.',
      favourable:'Favourable', steady:'Steady', caution:'Use care',
      gowriTitle:'Gowri Nalla Neram', gowriTradition:'South Indian Panchangam',
      choghadiyaTitle:'Choghadiya Timings', choghadiyaTradition:'North Indian Panchang',
      gowriCurrent:'Current Gowri period', gowriNext:'Next favourable Gowri period',
      dayPeriods:'Key Panchangam timings', dayPeriodsMissing:'Daylight timings are unavailable for this city and date.',
      rahu:'Rahu Kalam', yama:'Yama Kandam', kuligai:'Kuligai', abhijit:'Abhijit Muhurtham',
      ended:'Ended', upcoming:'Upcoming'
    },
    ta: {
      title:'நல்ல நேரம்', display:'காட்சி மொழி',
      current:'தற்போதைய நேரம்', next:'அடுத்த நல்ல நேரம்', now:'இப்போது',
      ends:'முடியும் நேரம்', remaining:'மீதம்', loading:'ஊருக்கான நேரங்கள் ஏற்றப்படுகின்றன…', signIn:'உள்ளூர் நேரங்களைக் காண உள்நுழையவும்.',
      signInButton:'உள்நுழையவும்', retry:'மீண்டும் முயலவும்', unavailable:'உள்ளூர் நேரங்கள் தற்காலிகமாகக் கிடைக்கவில்லை.',
      noCurrent:'இடைப்பட்ட நேரம்', noNext:'இந்த அட்டவணையில் வேறு நல்ல நேரம் இல்லை.',
      list:'அனைத்து நேரங்களையும் காண்க', cityEdit:'ஊரை மாற்றவும்', city:'ஊர்', search:'தேடுக', cityPlaceholder:'ஊரைத் தேடுக',
      resetCity:'இயல்புநிலை ஊரைப் பயன்படுத்தவும்', shortQuery:'குறைந்தது இரண்டு எழுத்துகளை உள்ளிடவும்.', searching:'ஊர்கள் தேடப்படுகின்றன…',
      chooseCity:'கீழே ஓர் ஊரைத் தேர்ந்தெடுக்கவும்.', noCity:'ஊர் கிடைக்கவில்லை. மாநிலம் அல்லது நாட்டைச் சேர்த்துத் தேடவும்.',
      cityError:'ஊர் தேடல் தற்காலிகமாகக் கிடைக்கவில்லை.', languageError:'காட்சி மொழியைச் சேமிக்க முடியவில்லை.',
      favourable:'நல்ல நேரம்', steady:'சாதாரணம்', caution:'கவனம் தேவை',
      gowriTitle:'கௌரி நல்ல நேரம்', gowriTradition:'தென்னிந்தியப் பஞ்சாங்கம்',
      choghadiyaTitle:'சோகடியா நேரங்கள்', choghadiyaTradition:'வடஇந்தியப் பஞ்சாங்கம்',
      gowriCurrent:'தற்போதைய கௌரி நேரம்', gowriNext:'அடுத்த கௌரி நல்ல நேரம்',
      dayPeriods:'முக்கியப் பஞ்சாங்க நேரங்கள்', dayPeriodsMissing:'இந்த ஊருக்கும் தேதிக்கும் பகல் நேரங்கள் கிடைக்கவில்லை.',
      rahu:'ராகு காலம்', yama:'எமகண்டம்', kuligai:'குளிகை', abhijit:'அபிஜித் முகூர்த்தம்',
      ended:'முடிந்தது', upcoming:'வரவுள்ளது'
    },
    ml: {
      title:'ശുഭസമയങ്ങൾ', display:'പ്രദർശന ഭാഷ', current:'ഇപ്പോഴത്തെ സമയം', next:'അടുത്ത ശുഭസമയം', now:'ഇപ്പോൾ',
      ends:'അവസാനിക്കുന്നത്', remaining:'ശേഷിക്കുന്നു', loading:'നഗരത്തിലെ സമയങ്ങൾ ലഭ്യമാക്കുന്നു…', signIn:'പ്രാദേശിക സമയങ്ങൾ കാണാൻ സൈൻ ഇൻ ചെയ്യുക.',
      signInButton:'സൈൻ ഇൻ ചെയ്യുക', retry:'വീണ്ടും ശ്രമിക്കുക', unavailable:'പ്രാദേശിക സമയങ്ങൾ ഇപ്പോൾ ലഭ്യമല്ല.',
      noCurrent:'ഇടവേള', noNext:'ഇന്ന് ഇനി ശുഭസമയം ഇല്ല.', list:'എല്ലാ സമയങ്ങളും കാണുക',
      cityEdit:'നഗരം മാറ്റുക', city:'നഗരം', search:'തിരയുക', cityPlaceholder:'നഗരം തിരയുക',
      resetCity:'സ്വതേയുള്ള നഗരം ഉപയോഗിക്കുക', shortQuery:'കുറഞ്ഞത് രണ്ട് അക്ഷരങ്ങൾ നൽകുക.', searching:'നഗരങ്ങൾ തിരയുന്നു…',
      chooseCity:'താഴെ ഒരു നഗരം തിരഞ്ഞെടുക്കുക.', noCity:'നഗരം കണ്ടെത്താനായില്ല. സംസ്ഥാനമോ രാജ്യമോ ചേർക്കുക.',
      cityError:'നഗരം തിരയാൻ ഇപ്പോൾ കഴിയുന്നില്ല.', languageError:'പ്രദർശന ഭാഷ സൂക്ഷിക്കാനായില്ല.',
      favourable:'അനുകൂലം', steady:'സാധാരണം', caution:'ശ്രദ്ധിക്കുക',
      gowriTitle:'ഗൗരി ശുഭസമയം', gowriTradition:'ദക്ഷിണ ഇന്ത്യൻ പഞ്ചാംഗം',
      choghadiyaTitle:'ചോഗഡിയ സമയങ്ങൾ', choghadiyaTradition:'ഉത്തര ഇന്ത്യൻ പഞ്ചാംഗം',
      gowriCurrent:'ഇപ്പോഴത്തെ ഗൗരി സമയം', gowriNext:'അടുത്ത ഗൗരി ശുഭസമയം',
      dayPeriods:'പ്രധാന പഞ്ചാംഗ സമയങ്ങൾ', dayPeriodsMissing:'ഈ നഗരത്തിൽ ഇന്നത്തെ പകൽ സമയങ്ങൾ ലഭ്യമല്ല.',
      rahu:'രാഹുകാലം', yama:'യമഗണ്ഡം', kuligai:'ഗുളികകാലം', abhijit:'അഭിജിത് മുഹൂർത്തം',
      ended:'അവസാനിച്ചു', upcoming:'വരാനിരിക്കുന്നത്'
    },
    te: {
      title:'శుభ సమయాలు', display:'ప్రదర్శన భాష', current:'ప్రస్తుత సమయం', next:'తదుపరి శుభ సమయం', now:'ఇప్పుడు',
      ends:'ముగింపు సమయం', remaining:'మిగిలింది', loading:'నగర సమయాలు లోడ్ అవుతున్నాయి…', signIn:'స్థానిక సమయాల కోసం సైన్ ఇన్ చేయండి.',
      signInButton:'సైన్ ఇన్ చేయండి', retry:'మళ్లీ ప్రయత్నించండి', unavailable:'స్థానిక సమయాలు ప్రస్తుతం అందుబాటులో లేవు.',
      noCurrent:'మధ్య విరామం', noNext:'ఈ రోజు మరొక శుభ సమయం లేదు.', list:'అన్ని సమయాలు చూడండి',
      cityEdit:'నగరం మార్చండి', city:'నగరం', search:'వెతకండి', cityPlaceholder:'నగరం వెతకండి',
      resetCity:'డిఫాల్ట్ నగరాన్ని ఉపయోగించండి', shortQuery:'కనీసం రెండు అక్షరాలు నమోదు చేయండి.', searching:'నగరాలను వెతుకుతోంది…',
      chooseCity:'క్రింద నగరాన్ని ఎంచుకోండి.', noCity:'నగరం కనిపించలేదు. రాష్ట్రం లేదా దేశాన్ని జోడించండి.',
      cityError:'నగర శోధన తాత్కాలికంగా అందుబాటులో లేదు.', languageError:'ప్రదర్శన భాషను సేవ్ చేయలేకపోయాము.',
      favourable:'అనుకూలం', steady:'సాధారణం', caution:'జాగ్రత్త',
      gowriTitle:'గౌరీ శుభ సమయాలు', gowriTradition:'దక్షిణ భారతీయ పంచాంగం',
      choghadiyaTitle:'చౌఘడియా సమయాలు', choghadiyaTradition:'ఉత్తర భారతీయ పంచాంగం',
      gowriCurrent:'ప్రస్తుత గౌరీ సమయం', gowriNext:'తదుపరి గౌరీ శుభ సమయం',
      dayPeriods:'ముఖ్యమైన పంచాంగ సమయాలు', dayPeriodsMissing:'ఈ నగరంలో నేటి పగటి సమయాలు అందుబాటులో లేవు.',
      rahu:'రాహు కాలం', yama:'యమగండం', kuligai:'గుళిక కాలం', abhijit:'అభిజిత్ ముహూర్తం',
      ended:'ముగిసింది', upcoming:'రాబోయేది'
    },
    hi: {
      title:'शुभ समय', display:'प्रदर्शन की भाषा',
      current:'वर्तमान अवधि', next:'अगली शुभ अवधि', now:'अभी',
      ends:'समाप्ति', remaining:'शेष', loading:'शहर का समय लोड हो रहा है…', signIn:'स्थानीय समय देखने के लिए साइन इन करें।',
      signInButton:'साइन इन करें', retry:'फिर से कोशिश करें', unavailable:'स्थानीय समय अभी उपलब्ध नहीं है।',
      noCurrent:'दो अवधियों के बीच', noNext:'इस समय-सारणी में आगे कोई शुभ अवधि नहीं है।',
      list:'सभी अवधियाँ देखें', cityEdit:'शहर बदलें', city:'शहर', search:'खोजें', cityPlaceholder:'शहर खोजें',
      resetCity:'डिफ़ॉल्ट शहर चुनें', shortQuery:'कम से कम दो अक्षर लिखें।', searching:'शहर खोज रहे हैं…',
      chooseCity:'नीचे से शहर चुनें।', noCity:'शहर नहीं मिला। राज्य या देश जोड़कर खोजें।',
      cityError:'शहर की खोज अभी उपलब्ध नहीं है।', languageError:'प्रदर्शन की भाषा सहेजी नहीं जा सकी।',
      favourable:'शुभ', steady:'सामान्य', caution:'सावधानी',
      gowriTitle:'गौरी नल्ला नेरम', gowriTradition:'दक्षिण भारतीय पंचांग',
      choghadiyaTitle:'चौघड़िया समय', choghadiyaTradition:'उत्तर भारतीय पंचांग',
      gowriCurrent:'वर्तमान गौरी अवधि', gowriNext:'अगली शुभ गौरी अवधि',
      dayPeriods:'पंचांग की मुख्य अवधियाँ', dayPeriodsMissing:'इस शहर और तारीख के लिए दिन के समय उपलब्ध नहीं हैं।',
      rahu:'राहु काल', yama:'यमगण्ड', kuligai:'गुलिक काल', abhijit:'अभिजित मुहूर्त',
      ended:'समाप्त', upcoming:'आगामी'
    }
  };
  const tamilPeriods = {
    Amirtham:'அமிர்தம்', Labam:'லாபம்', Dhanam:'தனம்', Sugam:'சுகம்',
    Uthi:'உத்தி', Rogam:'ரோகம்', Charam:'சரம்', Visham:'விஷம்',
    Amrit:'அமிர்தம்', Labh:'லாபம்', Shubh:'சுபம்', Char:'சரம்', Rog:'ரோகம்', Kaal:'காலம்', Udveg:'உத்வேகம்'
  };
  const hindiPeriods = {
    Amirtham:'अमृतम', Labam:'लाभम', Dhanam:'धनम', Sugam:'सुगम',
    Uthi:'उथि', Rogam:'रोगम', Charam:'चरम', Visham:'विषम',
    Amrit:'अमृत', Labh:'लाभ', Shubh:'शुभ', Char:'चर', Rog:'रोग', Kaal:'काल', Udveg:'उद्वेग'
  };
  const malayalamPeriods = {
    Amirtham:'അമൃതം', Labam:'ലാഭം', Dhanam:'ധനം', Sugam:'സുഖം', Uthi:'ഉത്തി', Rogam:'രോഗം',
    Charam:'ചരം', Visham:'വിഷം', Amrit:'അമൃത്', Labh:'ലാഭം', Shubh:'ശുഭം', Char:'ചരം',
    Rog:'രോഗം', Kaal:'കാലം', Udveg:'ഉദ്വേഗം'
  };
  const teluguPeriods = {
    Amirtham:'అమృతం', Labam:'లాభం', Dhanam:'ధనం', Sugam:'సుఖం', Uthi:'ఉత్తి', Rogam:'రోగం',
    Charam:'చరం', Visham:'విషం', Amrit:'అమృతం', Labh:'లాభం', Shubh:'శుభం', Char:'చరం',
    Rog:'రోగం', Kaal:'కాలం', Udveg:'ఉద్వేగం'
  };
  const periodNames = {ta:tamilPeriods,hi:hindiPeriods,ml:malayalamPeriods,te:teluguPeriods};
  let timingLanguage = appLanguage.current;
  const copy = key => timingCopy[timingLanguage][key];
  let timingData;
  let timingState;
  let timingRequest;
  let cityStatus;
  let timingView;
  const timingCache = new Map();
  let timingUser;

  let zone = deviceZone;
  let selected = dayIn(zone);
  let selectedCity = null;
  let reading;
  let readingKey;
  let request;
  let topic = 'career';
  let count = 0;
  let audioDate = '';
  let mantraInterval = 0;
  let countedTrackRepetitions = 0;
  const audio = element('audio');
  const cache = new Map();

  function renderMantra() {
    if (audioDate === selected) return;
    audio.pause();
    audioDate = selected;
    const weekday = dateAt(selected).getUTCDay();
    const [name, meaning, interval] = mantras[weekday];
    mantraInterval = interval;
    count = Math.max(0, Math.min(mantraGoal, Math.floor(Number(getStored(mantraCountKey()))) || 0));
    countedTrackRepetitions = count;
    audio.src = '/mantras/' + weekday + '-108.mp3';
    audio.currentTime = count * mantraInterval;
    write('mantra-text',name);
    write('mantra-meaning',meaning);
    element('audio-status').hidden = true;
    updateCount();
  }

  function mantraCountKey() {
    const revision = dateAt(audioDate).getUTCDay() === 1 ? ':sivaya' : '';
    return 'astrovaish:mantra:' + audioDate + revision;
  }

  function updateCount() {
    element('mantra-progress').value = count;
    write('count', count + ' / ' + mantraGoal);
    const play = element('play');
    const playLabel = audio.paused ? 'Play recitation' : 'Pause recitation';
    play.dataset.playing = String(!audio.paused);
    play.setAttribute('aria-label',playLabel);
    play.title = playLabel;
    play.disabled = count === mantraGoal;
    element('increment').disabled = count === mantraGoal;
    element('reset').disabled = count === 0;
  }

  function addRepetitions(amount = 1) {
    count = Math.min(mantraGoal,count + amount);
    storeValue(mantraCountKey(), count);
    if (count === mantraGoal) audio.pause();
    updateCount();
  }

  function countCompletedChants() {
    if (!mantraInterval || page.hidden || audio.error || audio.seeking) return;
    const completed = audio.ended ? mantraGoal
      : Math.min(mantraGoal - 1, Math.floor((audio.currentTime - mantraOverlap) / mantraInterval));
    if (completed <= countedTrackRepetitions) return;
    const added = completed - countedTrackRepetitions;
    countedTrackRepetitions = completed;
    addRepetitions(added);
  }

  async function playMantra() {
    const date = audioDate;
    try {
      await audio.play();
      if (date === audioDate) element('audio-status').hidden = true;
    } catch (error) {
      if (date !== audioDate || error.name === 'AbortError') return;
      write('audio-status','Audio is unavailable. You can still record repetitions.');
      element('audio-status').hidden = false;
    }
  }

  function renderTopic() {
    write('topic', reading?.topics[topic] || '');
    for (const button of element('topics').querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String(button.dataset.topic === topic));
    }
  }

  function setTimingLanguage() {
    element('timing').lang = timingLanguage;
    element('display-language').value = timingLanguage;
    const labels = {
      'display-label':'display',
      'timing-sign-in':'signInButton', 'timing-retry':'retry', 'timing-list-label':'list',
      'day-periods-title':'dayPeriods',
      'location-edit':'cityEdit', 'city-label':'city', 'city-search':'search', 'reset-city':'resetCity'
    };
    for (const [id,key] of Object.entries(labels)) write(id,copy(key));
    element('location-form').elements.city.placeholder = copy('cityPlaceholder');
    element('timing-countdown').setAttribute('aria-label',copy('remaining'));
    if (cityStatus) showCityStatus(cityStatus);
    renderTimings();
  }

  function showCityStatus(key) {
    cityStatus = key;
    element('city-status').hidden = !key;
    write('city-status',key ? copy(key) : '');
  }

  function formatTiming(value, timeZone) {
    return new Intl.DateTimeFormat(timingLanguage+'-IN',{
      hour:'numeric',minute:'2-digit',timeZone
    }).format(new Date(value));
  }

  function timingName(row) {
    return periodNames[timingLanguage]?.[row.name] ?? row.name;
  }

  function timingRange(row, data) {
    return formatTiming(row.start,data.timeZone) + ' – ' + formatTiming(row.end,data.timeZone);
  }

  function renderTimings() {
    timingView = null;
    const data = timingData;
    const system = data?.system ?? (accountPreferences?.chartLayout === 'north' ? 'choghadiya'
      : currentUser ? 'gowri-nalla-neram' : null);
    const gowri = system === 'gowri-nalla-neram';
    const caption = data
      ? data.place + ' · ' + data.timeZone.replaceAll('_',' ') + ' · ' +
          dateAt(data.date).toLocaleDateString(timingLanguage+'-IN',{day:'numeric',month:'short',timeZone:'UTC'})
      : selectedCity?.place || '';
    write('timing-title',copy(gowri ? 'gowriTitle' : system ? 'choghadiyaTitle' : 'title'));
    write('timing-tradition',system ? copy(gowri ? 'gowriTradition' : 'choghadiyaTradition') : '');
    element('timing-tradition').hidden = !system;
    write('location',caption);
    write('timing-status',timingState ? copy(timingState) : '');
    element('timing-sign-in').hidden = timingState !== 'signIn';
    element('timing-retry').hidden = timingState !== 'unavailable';
    element('timing-body').hidden = !currentUser;
    element('reset-city').hidden = !selectedCity;
    element('timing-windows').hidden = !data;
    element('day-periods').hidden = !data || !gowri;
    element('timing-chart').hidden = !data;
    element('timing-list').hidden = !data;
    if (!data) return;

    const dayPeriods = (data.dayPeriods ?? []).map(row => {
      const item = make('li','',row.id === 'abhijit' ? 'favourable' : 'caution');
      const status = make('small');
      item.append(make('strong',copy(row.id)),make('span',timingRange(row,data)),status);
      return {item,status,start:Date.parse(row.start),end:Date.parse(row.end),phase:null};
    });
    element('day-period-list').replaceChildren(...dayPeriods.map(({item})=>item));
    element('day-period-status').hidden = dayPeriods.length > 0;
    write('day-period-status',copy('dayPeriodsMissing'));

    const rows = data.timings;
    const first = Date.parse(rows[0].start);
    const end = Date.parse(rows.at(-1).end);
    let cursor = first;
    const segments = [];
    const items = rows.map(row => {
      const start = Date.parse(row.start);
      const finish = Date.parse(row.end);
      if (start > cursor) {
        const spacer = make('span','', 'prediction-timing-gap');
        spacer.style.flexGrow = start-cursor;
        segments.push(spacer);
      }
      const segment = make('span','', 'prediction-timing-segment ' + row.tone);
      segment.style.flexGrow = finish-start;
      segments.push(segment);
      cursor = finish;
      const name = timingName(row);
      const range = timingRange(row,data);
      segment.title = name + ' · ' + range;
      const item = make('li');
      const period = make('strong',name,'prediction-timing-name');
      const now = make('small',copy('now'),'prediction-timing-now');
      now.hidden = true;
      item.append(period,make('span',range,'prediction-timing-range'),make('small',copy(row.tone),'prediction-timing-badge ' + row.tone),now);
      return {row,start,finish,item,now};
    });
    element('timing-strip').replaceChildren(...segments);
    element('timing-list').querySelector('ul').replaceChildren(...items.map(({item}) => item));
    for (const [id,value] of [['timing-start',first],['timing-middle',(first+end)/2],['timing-end',end]]) {
      write(id,formatTiming(value,data.timeZone));
    }
    write('timing-marker',copy('now'));
    const legend = [...new Set(rows.map(row=>row.tone))].map(tone=>make('li',copy(tone),tone));
    element('timing-legend').replaceChildren(...legend);
    timingView = {data,gowri,dayPeriods,first,end,items,active:null,next:null};
    updateTimingClock();
  }

  function updateTimingClock() {
    if (!timingView) return;
    const {data,gowri,dayPeriods,first,end,items} = timingView;
    const now = Date.now();
    for (const period of dayPeriods) {
      const phase = now < period.start ? 'upcoming' : now < period.end ? 'now' : 'ended';
      if (period.phase === phase) continue;
      period.phase = phase;
      period.status.textContent = copy(phase);
      period.item.dataset.phase = phase;
    }
    const active = items.find(item => item.start <= now && now < item.finish) ?? null;
    const next = items.find(item => item.start > now && item.row.tone==='favourable')?.row;
    if (timingView.active !== active || timingView.next !== next || !timingView.ready) {
      timingView.active = active;
      timingView.next = next;
      timingView.ready = true;
      for (const entry of items) {
        entry.item.classList.toggle('selected',entry===active);
        if (entry===active) entry.item.setAttribute('aria-current','true');
        else entry.item.removeAttribute('aria-current');
        entry.now.hidden = entry!==active;
      }
      element('current-timing').dataset.tone = active?.row.tone ?? 'steady';
      write('current-timing-label',copy(gowri ? 'gowriCurrent' : 'current'));
      write('current-timing-name',active ? timingName(active.row) : copy('noCurrent'));
      const endTime = element('current-timing-end');
      endTime.hidden = !active;
      if (active) {
        endTime.dateTime = active.row.end;
        endTime.textContent = copy('ends') + ' ' + formatTiming(active.finish,data.timeZone);
      }
      write('next-timing-label',copy(gowri ? 'gowriNext' : 'next'));
      write('next-timing-name',next ? timingName(next) : copy('noNext'));
      write('next-timing-range',next ? timingRange(next,data) : '');
    }
    const marker = element('timing-marker');
    marker.hidden = now < first || now >= end;
    if (!marker.hidden) marker.style.left = ((now-first)/(end-first)*100) + '%';
    const countdown = element('timing-countdown');
    countdown.hidden = !active;
    if (active) {
      const seconds = Math.ceil((active.finish-now)/1000);
      const clock = [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
        .map(value=>String(value).padStart(2,'0')).join(':');
      countdown.textContent = clock + ' ' + copy('remaining');
    }
  }

  async function loadTimings() {
    timingRequest?.abort();
    timingRequest = null;
    timingData = null;
    if (!currentUser) {
      timingState = 'signIn';
      renderTimings();
      return;
    }
    const key = JSON.stringify([currentUser.id,selectedCity]);
    const cached = timingCache.get(key);
    if (cached && cached.date === dayIn(cached.timeZone)) {
      timingData = cached;
      zone = cached.timeZone;
      timingState = null;
      renderTimings();
      return;
    }
    const controller = new AbortController();
    timingRequest = controller;
    timingState = 'loading';
    renderTimings();
    try {
      const data = await requestJson('/api/predictions/timings',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({location:selectedCity}),
        signal:controller.signal
      });
      if (controller.signal.aborted) return;
      timingCache.set(key,data);
      timingData = data;
      zone = data.timeZone;
      timingState = null;
      refreshToday();
    } catch {
      if (controller.signal.aborted) return;
      timingState = 'unavailable';
    } finally {
      if (timingRequest === controller) {
        timingRequest = null;
        renderTimings();
      }
    }
  }

  function showReading(data) {
    reading = data;
    zone = data.timeZone;
    selected = data.date;
    renderMantra();
    write('status','');
    write('reading-title', appLanguage.t('Reading for {date}',{date:shortDate(data.date)}));
    write('sign',[data.forecast.moonSign + ' birth Moon', data.forecast.birthNakshatra].filter(Boolean).join(' · '));
    element('sign').hidden = false;
    write('attention',data.headline || data.forecast.attention);
    for (const id of ['attention','action','caution','topic']) element(id).lang = data.readingLanguage || 'en';
    for (const id of ['sign','lunar','natal','colour']) element(id).lang = 'en';
    write('action',data.action || data.forecast.action);
    write('caution',data.caution || 'Keep an important decision separate from a passing mood today.');
    const lunar = data.lunar;
    const nakshatra = lunar?.nakshatra ? lunar.nakshatra + (lunar.pada ? ' · Pada ' + lunar.pada : '') : null;
    write('lunar',lunar ? [nakshatra, lunar.phase, lunar.tara && lunar.tara + ' Tara'].filter(Boolean).join(' · ') : '');
    element('lunar').hidden = !element('lunar').textContent;
    write('natal',lunar ? 'At local noon, the Moon is in house ' + lunar.house + ' from your Ascendant' +
      (lunar.houseFromMoon ? ' and house ' + lunar.houseFromMoon + ' from your birth Moon.' : '.') : data.forecast.natalContext);
    write('number',data.luckyNumber);
    write('colour',data.colour[0]);
    element('swatch').style.backgroundColor = data.colour[1];
    element('translation-status').hidden = appLanguage.current === 'en' || data.readingLanguage === appLanguage.current;
    element('reading-body').hidden = false;
    renderTopic();
  }

  async function loadReading() {
    const expectedDate = selected;
    const language = appLanguage.current;
    const key = JSON.stringify([currentUser?.id, expectedDate, selectedCity, language]);
    if (readingKey === key && (request || reading)) return;
    request?.abort();
    request = null;
    readingKey = key;
    element('sign-in').hidden = Boolean(currentUser);
    element('save-profile').hidden = true;
    element('retry').hidden = true;
    for (const id of ['sign','reading-body']) element(id).hidden = true;
    reading = null;
    write('reading-title',appLanguage.t('Today’s reading'));
    if (!currentUser) {
      write('status',appLanguage.t('Sign in with a saved birth profile to see your daily reading.'));
      return;
    }
    if (cache.has(key)) {
      showReading(cache.get(key));
      return;
    }
    const controller = new AbortController();
    request = controller;
    write('status',appLanguage.t('Preparing today’s reading…'));
    try {
      const data = await requestJson('/api/predictions', {
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ location:selectedCity, language, includeTimings:false }),
        signal:controller.signal
      });
      if (request !== controller || controller.signal.aborted || selected !== expectedDate) return;
      readingKey = JSON.stringify([currentUser?.id,data.date,selectedCity,language]);
      cache.set(readingKey,data);
      showReading(data);
    } catch (error) {
      if (request !== controller || controller.signal.aborted) return;
      const missing = error.code === 'birth_profile_required';
      write('status',error.message);
      element('save-profile').hidden = !missing;
      element('retry').hidden = missing;
    } finally {
      if (request === controller) request = null;
    }
  }

  function changeCity(city) {
    selectedCity = city;
    zone = city?.timeZone || savedBirthProfile?.birth?.timeZone || deviceZone;
    selected = dayIn(zone);
    element('places').replaceChildren();
    element('location-form').reset();
    showCityStatus(null);
    element('location-form').closest('details').open = false;
    loadTimings();
    refreshToday();
  }

  element('sign-in').addEventListener('click', () => accountButton.click());
  element('retry').addEventListener('click',loadReading);
  element('topics').addEventListener('click',event => {
    const value = event.target.closest('[data-topic]')?.dataset.topic;
    if (!value) return;
    topic = value;
    renderTopic();
  });
  element('play').addEventListener('click', () => audio.paused ? playMantra() : audio.pause());
  element('increment').addEventListener('click',() => addRepetitions());
  element('reset').addEventListener('click',() => {
    audio.pause();
    audio.currentTime = 0;
    countedTrackRepetitions = 0;
    count = 0;
    storeValue(mantraCountKey(),count);
    updateCount();
  });
  audio.addEventListener('playing',updateCount);
  audio.addEventListener('pause',updateCount);
  audio.addEventListener('timeupdate',countCompletedChants);
  audio.addEventListener('ended',countCompletedChants);
  element('display-language').addEventListener('change',async event => {
    const select = event.currentTarget;
    select.disabled = true;
    try {
      await changeDisplayLanguage(select.value);
    } catch {
      write('timing-status',copy('languageError'));
    } finally {
      select.value = appLanguage.current;
      select.disabled = false;
    }
  });
  document.addEventListener('astrovaish-display-language',() => {
    timingLanguage = appLanguage.current;
    setTimingLanguage();
    if (!page.hidden) refreshToday();
  });
  element('timing-sign-in').addEventListener('click',() => accountButton.click());
  element('timing-retry').addEventListener('click',loadTimings);
  element('reset-city').addEventListener('click',() => changeCity(null));
  element('location-form').addEventListener('submit',async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button');
    const places = element('places');
    const input = form.elements.city;
    const query = input.value.trim();
    if (query.length < 2) {
      showCityStatus('shortQuery');
      return;
    }
    places.replaceChildren();
    submit.disabled = true;
    showCityStatus('searching');
    try {
      const { places:matches } = await requestJson('/api/places?query=' + encodeURIComponent(query));
      if (!currentUser || page.hidden || input.value.trim() !== query) return;
      const options = matches.filter(city => city.timeZone);
      showCityStatus(options.length ? 'chooseCity' : 'noCity');
      places.replaceChildren(...options.map(city => {
        const option = make('button',city.place);
        option.type = 'button';
        option.addEventListener('click',() => changeCity(city));
        return option;
      }));
    } catch {
      showCityStatus('cityError');
    } finally { submit.disabled = false; }
  });

  document.addEventListener('predictions-account',() => {
    if (timingUser === currentUser?.id) {
      if (reading) return;
      if (!page.hidden && !request) loadReading();
      return;
    }
    timingUser = currentUser?.id;
    cache.clear();
    timingCache.clear();
    reading = null;
    readingKey = undefined;
    timingData = null;
    selectedCity = null;
    zone = deviceZone;
    selected = dayIn(zone);
    timingLanguage = appLanguage.current;
    setTimingLanguage();
    if (!page.hidden) {
      loadTimings();
      refreshToday();
    }
  });
  document.addEventListener('astrovaish-preferences',() => {
    timingCache.clear();
    setTimingLanguage();
    if (!page.hidden) loadTimings();
  });
  document.addEventListener('astrovaish-birth-profile-saved', () => {
    cache.clear();
    readingKey = undefined;
    if (!page.hidden) loadReading();
  });
  document.addEventListener('predictions-route',() => {
    if (page.hidden) {
      request?.abort();
      request = null;
      timingRequest?.abort();
      timingRequest = null;
      audio.pause();
    } else {
      refreshToday();
      if (!timingRequest) loadTimings();
    }
  });
  function refreshToday() {
    const today = dayIn(timingData?.timeZone || selectedCity?.timeZone || zone);
    if (selected !== today) {
      selected = today;
      readingKey = undefined;
      cache.clear();
      element('reading-body').querySelector('details').open = false;
    }
    renderMantra();
    loadReading();
  }

  document.addEventListener('visibilitychange',() => {
    if (document.hidden) audio.pause();
    else if (!page.hidden) refreshToday();
  });
  window.addEventListener('astrovaish-predictions-background',() => audio.pause());
  window.addEventListener('astrovaish-predictions-foreground',async () => {
    if (page.hidden) return;
    try {
      const {user,preferences} = await requestJson('/api/auth/me');
      if (user.id !== currentUser?.id) {
        showUser(user,preferences);
      } else {
        if (preferences && (preferences.chartLayout !== accountPreferences?.chartLayout ||
          preferences.language !== accountPreferences?.language)) applyAccountPreferences(preferences);
        refreshToday();
        if (!timingRequest) loadTimings();
      }
    } catch (error) {
      if (currentUser && error.status === 401) showSignedOut();
    }
  });
  setInterval(() => {
    if (page.hidden || document.hidden) return;
    if (selected !== dayIn(timingData?.timeZone || selectedCity?.timeZone || zone)) refreshToday();
    if (timingData && timingData.date !== dayIn(timingData.timeZone)) loadTimings();
    else updateTimingClock();
  },1000);
  timingLanguage = appLanguage.current;
  setTimingLanguage();
  if (!page.hidden) document.dispatchEvent(new Event('predictions-route'));
})();
