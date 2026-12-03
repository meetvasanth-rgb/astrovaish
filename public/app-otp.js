const workspace = document.querySelector('#app-workspace');
const accountButton = document.querySelector('#account-button');
const logoutButton = document.querySelector('#logout-button');
const welcomeName = document.querySelector('#welcome-name');
const accountNote = document.querySelector('#account-note');
const birthForm = document.querySelector('#birth-form');
const placeInput = birthForm.elements.place;
const placeOptions = document.querySelector('#place-options');
const resolvedLocation = document.querySelector('#resolved-location');
const kundliButton = document.querySelector('#kundli-button');
const kundliDownload = document.querySelector('#kundli-download');
const kundliMessage = document.querySelector('#kundli-message');
const rahuButton = document.querySelector('#rahu-button');
const rahuMessage = document.querySelector('#rahu-message');
const rahuLanguage = document.querySelector('#rahu-language');
const forecastResult = document.querySelector('#forecast-result');
const forecastMessage = document.querySelector('#forecast-message');
const aiChatLog = document.querySelector('#ai-chat-log');
const aiChatForm = document.querySelector('#ai-chat-form');
const aiQuestion = document.querySelector('#ai-question');
const aiSend = document.querySelector('#ai-send');
const aiMessage = document.querySelector('#ai-message');
const aiSpecialist = document.querySelector('#ai-specialist');
const aiLanguage = document.querySelector('#ai-language');
const aiLanguageKey = 'astrovaish.reply-language';
try {
  const savedLanguage = localStorage.getItem(aiLanguageKey);
  if (Array.from(aiLanguage.options).some(option => option.value === savedLanguage)) aiLanguage.value = savedLanguage;
} catch { /* The selector still works when browser storage is disabled. */ }
aiLanguage.addEventListener('change', () => {
  try { localStorage.setItem(aiLanguageKey, aiLanguage.value); } catch { /* Optional browser preference. */ }
});
const aiModeNote = document.querySelector('#ai-mode-note');
const astrologerNames = { 'rishi-dev':'Rishi Dev', meera:'Meera', 'astro-chat':'Astro Chat' };
let aiHistoryRevision = 0;
const otpDialog = document.querySelector('#otp-dialog');
const otpClose = document.querySelector('#otp-close');
const otpContactForm = document.querySelector('#otp-contact-form');
const otpCodeForm = document.querySelector('#otp-code-form');
const otpContactCaption = document.querySelector('#otp-contact-caption');
const otpContact = document.querySelector('#otp-contact');
const otpCountry = document.querySelector('#otp-country');
const otpSend = document.querySelector('#otp-send');
const otpVerify = document.querySelector('#otp-verify');
const otpChange = document.querySelector('#otp-change');
const otpSent = document.querySelector('#otp-sent');
const otpMessage = document.querySelector('#otp-message');

let currentUser = null;
let pendingAction = null;
let challengeId = null;
let lastGeocode = null;
let placeSearchTimer = null;
let placeSearchController = null;
let kundliUrl = null;
let kundliName = 'astrovaish-premium-kundli.pdf';

function message(element, text = '', type = '') {
  element.textContent = text;
  element.className = `form-message${type ? ` ${type}` : ''}`;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function showUser(user) {
  currentUser = user;
  accountButton.textContent = user.name;
  welcomeName.textContent = `Welcome, ${user.name}`;
  accountNote.textContent = 'Your verified Astrovaish account is active on this device.';
  logoutButton.hidden = false;
  loadBirthProfile();
  loadAiHistory();
}

async function loadBirthProfile() {
  try {
    const {profile}=await requestJson('/api/birth-profile');
    if(!profile?.birth)return;
    const birth=profile.birth,pad=value=>String(value).padStart(2,'0');
    birthForm.elements.name.value=profile.name||currentUser?.name||'';
    birthForm.elements.date.value=`${birth.year}-${pad(birth.month)}-${pad(birth.day)}`;
    birthForm.elements.time.value=`${pad(birth.hour)}:${pad(birth.min)}`;
    if(profile.gender)birthForm.elements.gender.value=profile.gender;
    birthForm.elements.place.value=birth.place||'';
    lastGeocode={query:birth.place,place:birth.place,lat:Number(birth.lat),lon:Number(birth.lon)};
    resolvedLocation.textContent=`${birth.place} · ${Number(birth.lat).toFixed(5)}, ${Number(birth.lon).toFixed(5)} · Saved to your account`;
  } catch {}
}

async function saveActiveProfile(details) {
  if(!currentUser)return;
  await requestJson('/api/birth-profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(details)});
}

function showSignedOut() {
  currentUser = null;
  accountButton.textContent = 'Sign in';
  welcomeName.textContent = 'Enter your birth details';
  accountNote.textContent = 'No account is needed until you generate a report.';
  logoutButton.hidden = true;
  renderAiHistory([]);
}

function selectedChannel() {
  return otpContactForm.elements.channel.value;
}

function updateContactField() {
  const channel = selectedChannel();
  const email = channel === 'email';
  otpContactCaption.textContent = email ? 'Email address' : `${channel === 'whatsapp' ? 'WhatsApp' : 'Mobile'} number`;
  otpContact.type = email ? 'email' : 'tel';
  otpContact.autocomplete = email ? 'email' : 'tel';
  otpContact.inputMode = email ? 'email' : 'numeric';
  otpContact.placeholder = email ? 'you@example.com' : '';
  otpContact.setAttribute('aria-label', email ? 'Email address' : 'Mobile number without country code');
  otpCountry.hidden = email;
  otpCountry.disabled = email;
  otpContact.value = '';
  message(otpMessage);
}

function verificationContact() {
  if (selectedChannel() === 'email') return otpContact.value.trim();
  const localNumber = otpContact.value.replace(/\D/g, '').replace(/^0/, '');
  if (localNumber.length < 6 || localNumber.length > 14) throw new Error('Enter a valid mobile number.');
  return `${otpCountry.value}${localNumber}`;
}

function openOtp(action = null) {
  pendingAction = action;
  challengeId = null;
  otpContactForm.hidden = false;
  otpCodeForm.hidden = true;
  otpContactForm.reset();
  updateContactField();
  message(otpMessage);
  otpDialog.showModal();
}

function closeOtp() {
  otpDialog.close();
  pendingAction = null;
  challengeId = null;
}

async function withVerifiedAccount(action) {
  if (currentUser) return action();
  openOtp(action);
}

otpContactForm.addEventListener('change', event => { if (event.target.name === 'channel') updateContactField(); });
otpContactForm.addEventListener('submit', async event => {
  event.preventDefault();
  otpSend.disabled = true;
  message(otpMessage, 'Sending your verification code…');
  try {
    const result = await requestJson('/api/auth/otp/request', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ name:birthForm.elements.name.value, channel:selectedChannel(), contact:verificationContact() })
    });
    challengeId = result.challengeId;
    otpSent.textContent = `Code sent by ${result.channel === 'email' ? 'email' : result.channel === 'sms' ? 'SMS' : 'WhatsApp'} to ${result.destination}.`;
    otpContactForm.hidden = true;
    otpCodeForm.hidden = false;
    otpCodeForm.elements.code.focus();
    message(otpMessage);
  } catch (error) { message(otpMessage, error.message, 'error'); }
  finally { otpSend.disabled = false; }
});

otpCodeForm.addEventListener('submit', async event => {
  event.preventDefault();
  otpVerify.disabled = true;
  message(otpMessage, 'Verifying your code…');
  try {
    const result = await requestJson('/api/auth/otp/verify', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ challengeId, code:otpCodeForm.elements.code.value })
    });
    showUser(result.user);
    const action = pendingAction;
    otpDialog.close();
    pendingAction = null;
    challengeId = null;
    otpCodeForm.reset();
    if (action) await action();
  } catch (error) { message(otpMessage, error.message, 'error'); }
  finally { otpVerify.disabled = false; }
});

otpChange.addEventListener('click', () => { challengeId = null; otpCodeForm.hidden = true; otpContactForm.hidden = false; otpCodeForm.reset(); message(otpMessage); });
otpClose.addEventListener('click', closeOtp);
otpDialog.addEventListener('cancel', event => { event.preventDefault(); closeOtp(); });
accountButton.addEventListener('click', () => { if (currentUser) workspace.scrollIntoView({behavior:'smooth'}); else openOtp(); });
logoutButton.addEventListener('click', async () => { await fetch('/api/auth/logout',{method:'POST'}); showSignedOut(); });

function usePlaceSuggestion() {
  const option = [...placeOptions.options].find(item => item.value === placeInput.value);
  if (!option) { lastGeocode = null; return; }
  lastGeocode = { query:option.value, place:option.value, lat:Number(option.dataset.lat), lon:Number(option.dataset.lon) };
  resolvedLocation.textContent = `${option.value} · ${lastGeocode.lat.toFixed(5)}, ${lastGeocode.lon.toFixed(5)}`;
}

placeInput.addEventListener('input', () => {
  clearTimeout(placeSearchTimer); placeSearchController?.abort(); usePlaceSuggestion();
  const query = placeInput.value.trim();
  if (lastGeocode || query.length < 3) { if (query.length < 3) placeOptions.replaceChildren(); return; }
  resolvedLocation.textContent = 'Looking for matching places…';
  placeSearchTimer = setTimeout(async () => {
    placeSearchController = new AbortController();
    try {
      const result = await requestJson(`/api/places?query=${encodeURIComponent(query)}`,{signal:placeSearchController.signal});
      if (placeInput.value.trim() !== query) return;
      placeOptions.replaceChildren(...result.places.map(place => { const option=document.createElement('option'); option.value=place.place; option.dataset.lat=place.lat; option.dataset.lon=place.lon; return option; }));
      resolvedLocation.textContent = result.places.length ? 'Choose a suggestion from the place list.' : 'No match yet. Add the state or country and try again.';
    } catch (error) { if (error.name !== 'AbortError') resolvedLocation.textContent = error.message; }
  },350);
});
placeInput.addEventListener('change',usePlaceSuggestion);

async function birthPayload() {
  if (!birthForm.reportValidity()) throw new Error('Complete your birth details first.');
  const values = new FormData(birthForm);
  const place = String(values.get('place')||'').trim();
  if (!lastGeocode || lastGeocode.query.toLowerCase() !== place.toLowerCase()) {
    const result = await requestJson(`/api/geocode?place=${encodeURIComponent(place)}`);
    lastGeocode = {query:place,...result};
  }
  resolvedLocation.textContent = `${lastGeocode.place} · ${lastGeocode.lat.toFixed(5)}, ${lastGeocode.lon.toFixed(5)}`;
  const [year,month,day] = values.get('date').split('-').map(Number);
  const [hour,min] = values.get('time').split(':').map(Number);
  return { name:values.get('name'), gender:values.get('gender'), birth:{day,month,year,hour,min,place:lastGeocode.place,lat:lastGeocode.lat,lon:lastGeocode.lon,tzone:5.5} };
}

document.querySelectorAll('.service-tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.service-tab').forEach(item => item.classList.toggle('active',item===tab));
  document.querySelectorAll('.service-panel').forEach(panel => { panel.hidden = panel.id !== tab.dataset.panel; });
}));

function aiBubble(role, content, specialist = aiSpecialist.value) {
  const bubble = document.createElement('div');
  bubble.className = `ai-bubble ${role}`;
  const label = document.createElement('strong');
  label.textContent = role === 'assistant' ? (astrologerNames[specialist] || 'Astrovaish') : 'You';
  const text = document.createElement('p');
  text.textContent = content;
  bubble.append(label, text);
  return bubble;
}

function renderAiHistory(messages) {
  aiChatLog.replaceChildren();
  if (!messages.length) {
    const prompt = aiSpecialist.value === 'compare'
      ? 'Ask one question to see all three answers together.'
      : 'Complete your birth details, then ask what you would like to understand.';
    aiChatLog.append(aiBubble('assistant', prompt));
    return;
  }
  messages.forEach(item => aiChatLog.append(aiBubble(item.role, item.content)));
  aiChatLog.scrollTop = aiChatLog.scrollHeight;
}

async function loadAiHistory() {
  const revision = ++aiHistoryRevision;
  const user = currentUser;
  const specialist = aiSpecialist.value;
  if (!user || specialist === 'compare') {
    renderAiHistory([]);
    return;
  }
  try {
    const result = await requestJson(`/api/ai-chat/history?specialist=${encodeURIComponent(specialist)}`);
    if (currentUser === user && aiHistoryRevision === revision) renderAiHistory(result.messages || []);
  } catch {
    if (currentUser === user && aiHistoryRevision === revision) renderAiHistory([]);
  }
}

aiSpecialist.addEventListener('change', () => {
  const specialist = aiSpecialist.value;
  aiSend.textContent = specialist === 'compare' ? 'Compare answers' : `Ask ${astrologerNames[specialist]}`;
  aiModeNote.textContent = {
    'rishi-dev':'Ask one focused question about your birth chart or current Dasha.',
    meera:'Meera uses Claude. Your question, Meera chat history, and relevant chart details are sent to Anthropic.',
    'astro-chat':'AstrologyAPI receives your birth details and question to calculate your chart and answer follow-ups.',
    compare:'All three receive the same question and birth inputs. AstrologyAPI calculates its own chart for Astro Chat. Previous chats are left out, and the comparison is not added to your chat history. Your question is processed by Astrovaish’s AI providers and AstrologyAPI.'
  }[specialist];
  aiChatLog.replaceChildren();
  message(aiMessage);
  loadAiHistory();
});

async function askAstrologer(details, question, specialist, language) {
  const user = currentUser;
  const comparing = specialist === 'compare';
  ++aiHistoryRevision;
  aiSend.disabled = true;
  aiSpecialist.disabled = true;
  aiLanguage.disabled = true;
  if (comparing) aiChatLog.replaceChildren();
  aiChatLog.append(aiBubble('user', question));
  aiChatLog.scrollTop = aiChatLog.scrollHeight;
  message(aiMessage, comparing ? 'Preparing three answers…' : `${astrologerNames[specialist]} is preparing your answer…`);
  try {
    if (!comparing) await saveActiveProfile(details);
    const result = await requestJson('/api/ai-chat', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ birth:details.birth, gender:details.gender, question, specialist, language })
    });
    if (currentUser !== user) return;
    if (comparing) {
      const answers = document.createElement('div');
      answers.className = 'ai-comparison-answers';
      for (const answer of result.answers) {
        answers.append(aiBubble('assistant', answer.reply || answer.error, answer.specialist));
      }
      aiChatLog.append(answers);
      message(aiMessage, result.answers.every(answer => answer.reply) ? 'All answers ready.' : 'One or more answers are unavailable.');
    } else {
      aiChatLog.append(aiBubble('assistant', result.reply, specialist));
      message(aiMessage, 'Answer ready.', 'success');
    }
    aiQuestion.value = '';
  } catch (error) {
    if (currentUser === user) message(aiMessage, error.message, 'error');
  } finally {
    aiSend.disabled = false;
    aiSpecialist.disabled = false;
    aiLanguage.disabled = false;
    aiChatLog.scrollTop = comparing ? 0 : aiChatLog.scrollHeight;
  }
}

aiChatForm.addEventListener('submit', async event => {
  event.preventDefault();
  const question = aiQuestion.value.trim();
  const specialist = aiSpecialist.value;
  const language = aiLanguage.value;
  aiSend.disabled = true;
  aiSpecialist.disabled = true;
  aiLanguage.disabled = true;
  message(aiMessage, 'Checking your birth details…');
  try {
    const details = await birthPayload();
    message(aiMessage);
    await withVerifiedAccount(() => askAstrologer(details, question, specialist, language));
  } catch (error) { message(aiMessage, error.message, 'error'); }
  finally { aiSend.disabled = false; aiSpecialist.disabled = false; aiLanguage.disabled = false; }
});

async function generateKundli(details) {
  kundliButton.disabled=true; kundliDownload.hidden=true; message(kundliMessage,'Preparing your complete Kundli…');
  try {
    await saveActiveProfile(details);
    const result=await requestJson('/api/premium-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(details)});
    kundliUrl=result.downloadUrl; kundliName=result.filename; kundliDownload.hidden=false; message(kundliMessage,'Your Premium Kundli is ready.','success');
  } catch(error) { message(kundliMessage,error.message,'error'); }
  finally { kundliButton.disabled=false; }
}

kundliButton.addEventListener('click', async () => {
  message(kundliMessage,'Checking your birth details…');
  try { const details=await birthPayload(); message(kundliMessage); await withVerifiedAccount(()=>generateKundli(details)); }
  catch(error) { message(kundliMessage,error.message,'error'); }
});

async function downloadResponse(response, filename) {
  if (!response.ok) { const data=await response.json().catch(()=>({})); throw new Error(data.error||'The report could not be downloaded.'); }
  const blob=await response.blob(); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download=filename; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
}

kundliDownload.addEventListener('click', async () => {
  if(!kundliUrl)return; kundliDownload.disabled=true; message(kundliMessage,'Downloading your Kundli…');
  try { await downloadResponse(await fetch(kundliUrl),kundliName); message(kundliMessage,'Kundli downloaded.','success'); }
  catch(error){message(kundliMessage,error.message,'error');} finally{kundliDownload.disabled=false;}
});

async function generateRahu(details) {
  rahuButton.disabled=true; message(rahuMessage,'Calculating natal and current Rahu–Ketu positions…');
  try { await saveActiveProfile(details); const language=rahuLanguage.value; const response=await fetch('/api/rahu-ketu-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...details,language})}); const suffix=language==='ta'?'rahu-ketu-tamil-report':'rahu-ketu-report'; await downloadResponse(response,`astrovaish-${String(details.name).toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${suffix}.pdf`); message(rahuMessage,language==='ta'?'உங்கள் ராகு–கேது அறிக்கை பதிவிறக்கம் செய்யப்பட்டது.':'Your Rahu–Ketu report has downloaded.','success'); }
  catch(error){message(rahuMessage,error.message,'error');} finally{rahuButton.disabled=false;}
}

rahuButton.addEventListener('click', async () => {
  message(rahuMessage,'Checking your birth details…');
  try { const details=await birthPayload(); message(rahuMessage); await withVerifiedAccount(()=>generateRahu(details)); }
  catch(error){message(rahuMessage,error.message,'error');}
});

function addForecastValue(parent,label,value) {
  if (value === null || value === undefined || value === '') return;
  if (Array.isArray(value)) { const heading=document.createElement('h4'); heading.textContent=label; parent.append(heading); const list=document.createElement('ul'); value.forEach(item=>{const li=document.createElement('li'); li.textContent=typeof item==='object'?JSON.stringify(item):String(item); list.append(li);}); parent.append(list); return; }
  if (typeof value === 'object') { const heading=document.createElement('h4'); heading.textContent=label; parent.append(heading); Object.entries(value).forEach(([key,item])=>addForecastValue(parent,key.replaceAll('_',' '),item)); return; }
  const heading=document.createElement('h4'); heading.textContent=label; const text=document.createElement('p'); text.textContent=String(value); parent.append(heading,text);
}

async function generateForecast(type, details) {
  document.querySelectorAll('[data-forecast]').forEach(item=>item.disabled=true); forecastResult.hidden=true; forecastResult.replaceChildren(); message(forecastMessage,'Preparing your forecast…');
  try { await saveActiveProfile(details); const payload={type,sign:document.querySelector('#forecast-sign').value}; if(type==='vedic') payload.birth=details.birth; const result=await requestJson('/api/forecast',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); const title=document.createElement('h3'); title.textContent=type==='vedic'?'Vedic Nakshatra forecast':`${type[0].toUpperCase()+type.slice(1)} ${payload.sign} horoscope`; forecastResult.append(title); Object.entries(result.data||{}).forEach(([key,value])=>addForecastValue(forecastResult,key.replaceAll('_',' '),value)); forecastResult.hidden=false; message(forecastMessage,result.cacheHit?'Loaded from today’s saved forecast.':'Your forecast is ready.','success'); }
  catch(error){message(forecastMessage,error.message,'error');} finally{document.querySelectorAll('[data-forecast]').forEach(item=>item.disabled=false);}
}

document.querySelectorAll('[data-forecast]').forEach(button => button.addEventListener('click',async()=>{
  const type=button.dataset.forecast; message(forecastMessage,'Checking your birth details…');
  try { const details=await birthPayload(); message(forecastMessage); await withVerifiedAccount(()=>generateForecast(type,details)); }
  catch(error){message(forecastMessage,error.message,'error');}
}));

requestJson('/api/auth/me').then(result=>showUser(result.user)).catch(showSignedOut);
