import { drawCards } from './tarot-deck.js';

const COPY = {
  en:{
    back:'Back to astrology', title:'Tarot reading', intro:'Bring a question to mind, choose a spread, and draw your cards.',
    spread:'Spread', language:'Language', one:'One card · A point of focus', three:'Three cards · Situation, reflection, next step',
    draw:'Draw cards', again:'Draw again', result:'Your reading',
    note:'A random draw for reflection. No sign-in or birth details needed.',
    positions:['Situation','What to consider','Possible next step'], focus:'Your focus',
    prompts:['Where does this show up in your situation?', 'What have you been overlooking?', 'What’s one small action you could try?'],
    guideTitle:'Tarot guide', guideIntro:'See how the cards connect, then ask what they mean for your question.',
    explain:'Ask about my spread', followUp:'Follow-up question', ask:'Ask', you:'You',
    guidePrivacy:'Sarvam AI receives your cards and chat to write the reply.',
    placeholder:'What do the cards suggest I reflect on?', waiting:'Reading your spread…',
    busy:'The guide is busy. Try again shortly.', unavailable:'The guide is temporarily unavailable. Your cards are still here.'
  },
  ta:{
    back:'ஜோதிடப் பக்கத்துக்குத் திரும்பு', title:'டாரோ வாசிப்பு', intro:'ஒரு கேள்வியை மனதில் நினைத்து, அட்டை முறையைத் தேர்ந்தெடுங்கள்.',
    spread:'அட்டை முறை', language:'மொழி', one:'ஒரு அட்டை · கவனிக்க வேண்டியது', three:'மூன்று அட்டைகள் · சூழல், சிந்தனை, அடுத்த அடி',
    draw:'அட்டைகளை எடு', again:'மீண்டும் எடு', result:'உங்கள் வாசிப்பு',
    note:'சிந்தனைக்காக அட்டைகள் சீரற்ற முறையில் எடுக்கப்படுகின்றன. உள்நுழைவும் பிறப்பு விவரங்களும் தேவையில்லை.',
    positions:['சூழல்','கவனிக்க வேண்டியது','அடுத்ததாகச் செய்யக்கூடியது'], focus:'உங்கள் கவனம்',
    prompts:['இது உங்கள் சூழலில் எங்கு தெரிகிறது?', 'எதைக் கவனிக்காமல் விட்டிருக்கிறீர்கள்?', 'நீங்கள் முயற்சிக்கக்கூடிய ஒரு சிறிய செயல் என்ன?'],
    guideTitle:'டாரோ வழிகாட்டி', guideIntro:'அட்டைகள் ஒன்றாகத் தரும் பொருளைப் புரிந்துகொண்டு, உங்கள் கேள்வியைக் கேளுங்கள்.',
    explain:'என் அட்டைகள் பற்றிக் கேள்', followUp:'தொடர் கேள்வி', ask:'கேள்', you:'நீங்கள்',
    guidePrivacy:'பதில் எழுத உங்கள் அட்டைகளும் உரையாடலும் Sarvam AI க்கு அனுப்பப்படும்.',
    placeholder:'இந்த அட்டைகள் எதைப் பற்றி சிந்திக்கச் சொல்கின்றன?', waiting:'அட்டைகளின் பொருள் படிக்கப்படுகிறது…',
    busy:'இப்போது வழிகாட்டி பரபரப்பாக உள்ளது. சிறிது நேரம் கழித்து முயற்சிக்கவும்.', unavailable:'இப்போது வழிகாட்டி கிடைக்கவில்லை. உங்கள் அட்டைகள் இங்கேயே உள்ளன.'
  },
  hi:{
    back:'ज्योतिष पर लौटें', title:'टैरो रीडिंग', intro:'मन में एक सवाल रखें, कार्डों का क्रम चुनें और कार्ड निकालें।',
    spread:'कार्डों का क्रम', language:'भाषा', one:'एक कार्ड · किस पर ध्यान दें', three:'तीन कार्ड · स्थिति, विचार, अगला कदम',
    draw:'कार्ड निकालें', again:'फिर से निकालें', result:'आपकी रीडिंग',
    note:'कार्ड संयोग से निकलते हैं और सोचने के लिए हैं। लॉगिन या जन्म विवरण की ज़रूरत नहीं है।',
    positions:['स्थिति','किस पर विचार करें','संभव अगला कदम'], focus:'किस पर ध्यान दें',
    prompts:['यह बात आपकी स्थिति में कहाँ दिखती है?', 'किस बात पर आपका ध्यान नहीं गया है?', 'आप कौन सा छोटा कदम आज़मा सकते हैं?'],
    guideTitle:'टैरो गाइड', guideIntro:'समझें कि कार्ड आपस में कैसे जुड़ते हैं, फिर अपने सवाल के बारे में पूछें।',
    explain:'अपने कार्डों के बारे में पूछें', followUp:'अगला सवाल', ask:'पूछें', you:'आप',
    guidePrivacy:'जवाब लिखने के लिए आपके कार्ड और बातचीत Sarvam AI को भेजे जाते हैं।',
    placeholder:'इन कार्डों से किस बात पर विचार करना चाहिए?', waiting:'आपके कार्डों को पढ़ रहे हैं…',
    busy:'गाइड अभी व्यस्त है। थोड़ी देर में फिर कोशिश करें।', unavailable:'गाइड अभी उपलब्ध नहीं है। आपके कार्ड यहीं हैं।'
  }
};

function startTarot() {
  const form = document.querySelector('#tarot-form');
  const result = document.querySelector('#tarot-reading');
  const cards = document.querySelector('#tarot-cards');
  const resultTitle = document.querySelector('#tarot-result-title');
  const drawButton = form.querySelector('button[type="submit"]');
  const explainButton = document.querySelector('#tarot-explain');
  const chat = document.querySelector('#tarot-chat');
  const followUp = document.querySelector('#tarot-follow-up');
  const questionInput = followUp.elements.question;
  const askButton = followUp.querySelector('button[type="submit"]');
  const guideStatus = document.querySelector('#tarot-guide-status');
  let drawn = [];
  let transcript = [];
  let activeRequest;

  function language() {
    const selected = form.elements.language.value;
    return Object.hasOwn(COPY, selected) ? selected : 'en';
  }

  function render() {
    const selected = language();
    const copy = COPY[selected];
    const index = Object.keys(COPY).indexOf(selected);
    document.documentElement.lang = selected;
    document.title = `${copy.title} · Astrovaish`;
    document.querySelectorAll('[data-copy]').forEach(element => { element.textContent = copy[element.dataset.copy]; });
    questionInput.placeholder = copy.placeholder;
    drawButton.textContent = drawn.length ? copy.again : copy.draw;
    result.hidden = drawn.length === 0;
    cards.replaceChildren(...drawn.map((card, position) => {
      const article = document.createElement('article');
      article.className = 'tarot-result-card';
      const label = document.createElement('p');
      label.className = 'tarot-position';
      label.textContent = drawn.length === 1 ? copy.focus : copy.positions[position];
      const mark = document.createElement('div');
      mark.className = 'tarot-emblem';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = card.mark;
      const title = document.createElement('h3');
      title.textContent = card.title[index];
      const meaning = document.createElement('p');
      meaning.textContent = card.meaning[index];
      article.append(label, mark, title, meaning);
      if (drawn.length === 3) {
        const reflection = document.createElement('p');
        reflection.className = 'tarot-reflection';
        reflection.textContent = copy.prompts[position];
        article.append(reflection);
      }
      return article;
    }));
  }

  function setPending(pending) {
    explainButton.disabled = pending;
    askButton.disabled = pending;
    questionInput.disabled = pending;
  }

  function stopGuideRequest() {
    activeRequest?.abort();
    activeRequest = undefined;
    guideStatus.textContent = '';
    setPending(false);
  }

  function resetGuide() {
    stopGuideRequest();
    transcript = [];
    chat.replaceChildren();
    followUp.reset();
    followUp.hidden = true;
    explainButton.hidden = false;
  }

  function showMessage(role, label, content) {
    const bubble = document.createElement('div');
    bubble.className = `tarot-message ${role}`;
    const heading = document.createElement('strong');
    heading.textContent = label;
    const text = document.createElement('p');
    text.textContent = content;
    bubble.append(heading, text);
    if (role === 'assistant') bubble.append(reportReplyButton('tarot',content,language()));
    chat.append(bubble);
  }

  async function askGuide(question = '') {
    if (!drawn.length || activeRequest) return;
    const selected = language();
    const copy = COPY[selected];
    const controller = new AbortController();
    activeRequest = controller;
    guideStatus.textContent = copy.waiting;
    setPending(true);
    try {
      const response = await fetch('/api/tarot-guide', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body:JSON.stringify({ cards:drawn.map(card => card.id), language:selected, question, history:transcript.slice(-6) }),
        signal:controller.signal
      });
      const result = await response.json();
      if (!response.ok || typeof result.reply !== 'string' || !result.reply.trim()) {
        throw new Error(response.status === 429 ? copy.busy : copy.unavailable);
      }
      if (activeRequest !== controller) return;
      if (question) showMessage('user', copy.you, question);
      showMessage('assistant', copy.guideTitle, result.reply);
      transcript.push({ role:'user', content:question || copy.explain }, { role:'assistant', content:result.reply.slice(0,1600) });
      chat.scrollTop = chat.scrollHeight;
      guideStatus.textContent = '';
      explainButton.hidden = true;
      followUp.hidden = false;
      questionInput.value = '';
    } catch (error) {
      if (activeRequest === controller) guideStatus.textContent = error.message === copy.busy ? copy.busy : copy.unavailable;
    } finally {
      if (activeRequest === controller) {
        activeRequest = undefined;
        setPending(false);
        if (!followUp.hidden && !question) questionInput.focus();
      }
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    drawn = drawCards(Number(form.elements.spread.value));
    resetGuide();
    render();
    resultTitle.focus();
  });
  form.elements.language.addEventListener('change', () => {
    stopGuideRequest();
    render();
  });
  form.elements.spread.addEventListener('change', () => {
    drawn = [];
    resetGuide();
    render();
  });
  explainButton.addEventListener('click', () => askGuide());
  followUp.addEventListener('submit', event => {
    event.preventDefault();
    const question = questionInput.value.trim();
    if (question) askGuide(question);
  });
}

if (typeof document !== 'undefined') startTarot();
