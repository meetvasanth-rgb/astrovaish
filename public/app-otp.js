const accountButton = document.querySelector('#account-button');
const logoutButton = document.querySelector('#logout-button');
const logoutMessage = document.querySelector('#logout-message');
const welcomeName = document.querySelector('#welcome-name');
const accountNote = document.querySelector('#account-note');
const birthForm = document.querySelector('#birth-form');
const placeInput = birthForm.elements.place;
const placeOptions = document.querySelector('#place-options');
const resolvedLocation = document.querySelector('#resolved-location');
const saveBirthButton = document.querySelector('#save-birth-profile');
const saveProfileMessage = document.querySelector('#save-profile-message');
const profileDialog = document.querySelector('#profile-dialog');
const profileClose = document.querySelector('#profile-close');
const profileEdit = document.querySelector('#profile-edit');
const deletionDialog = document.querySelector('#delete-account-dialog');
const deletionForm = document.querySelector('#delete-account-form');
const deletionChannel = document.querySelector('#delete-code-channel');
const deletionCodeLabel = document.querySelector('#delete-code-label');
const sendDeletionCode = document.querySelector('#send-delete-code');
const confirmDeletion = document.querySelector('#confirm-delete-account');
const cancelDeletion = document.querySelector('#cancel-delete-account');
const deletionMessage = document.querySelector('#delete-account-message');
const profileContact = document.querySelector('#profile-contact');
const profileBirth = document.querySelector('#profile-birth');
const profileBirthMessage = document.querySelector('#profile-birth-message');
const profileChartSection = document.querySelector('#profile-chart-section');
const profileChart = document.querySelector('#profile-chart');
const profileChartMessage = document.querySelector('#profile-chart-message');
const kundliLanguage = document.querySelector('#kundli-language');
const kundliButton = document.querySelector('#kundli-button');
const kundliDownload = document.querySelector('#kundli-download');
const kundliMessage = document.querySelector('#kundli-message');
const rahuButton = document.querySelector('#rahu-button');
const rahuMessage = document.querySelector('#rahu-message');
const rahuLanguage = document.querySelector('#rahu-language');
const rahuInterpretation = document.querySelector('#rahu-interpretation');
const rahuClaudeNote = document.querySelector('#rahu-claude-note');
const forecastResult = document.querySelector('#forecast-result');
const forecastMessage = document.querySelector('#forecast-message');
const numerologyResult = document.querySelector('#numerology-result');
const numerologyMessage = document.querySelector('#numerology-message');
const classicForecastResult = document.querySelector('#classic-forecast-result');
const classicForecastMessage = document.querySelector('#classic-forecast-message');
const forecastButtons = document.querySelectorAll('[data-forecast]');
const aiChatLog = document.querySelector('#ai-chat-log');
const aiChatForm = document.querySelector('#ai-chat-form');
const aiChartSource = document.querySelector('#ai-chart-source');
const aiChildFields = document.querySelector('#ai-child-fields');
const aiChildPlace = aiChatForm.elements['child-place'];
const aiChildGender = aiChatForm.elements['child-gender'];
const aiChildGenderLabel = document.querySelector('#ai-child-gender-label');
const aiChildPlaces = document.querySelector('#ai-child-places');
let aiChildPlaceRequest;
let aiChildPlaceTimer;
let aiChildMatches = [];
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
const astrologerNames = { 'rishi-dev':'Rishi Dev', meera:'Meera', 'astro-chat':'Arjun' };
const astrologerPortraits = { 'rishi-dev':'/site-rishi.webp?v=2', meera:'/site-meera.webp', 'astro-chat':'/site-arjun.webp' };
const aiThreads = new Map();
let aiLastAnsweredQuestion = '';
let aiLastSuggestionTopic = 'starter';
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
let deletionChallenge = '';
let deletionPending = false;
let profileRequest = null;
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
  let response;
  try { response = await fetch(url, options); }
  catch (error) {
    if (error.name === 'AbortError') throw error;
    const unavailable = new Error('Couldn’t reach Astrovaish. Check your connection and try again.');
    unavailable.code = 'NETWORK_UNAVAILABLE';
    throw unavailable;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong. Please try again.');
    error.code = data.code;
    throw error;
  }
  return data;
}

function showUser(user) {
  if (currentUser?.id !== user.id) aiThreads.clear();
  currentUser = user;
  accountButton.textContent = 'My profile';
  welcomeName.textContent = `Welcome, ${user.name}`;
  accountNote.textContent = 'Your verified Astrovaish account is active on this device.';
  logoutButton.hidden = false;
  saveBirthButton.hidden = false;
  loadBirthProfile();
  loadAiHistory();
}

async function loadBirthProfile() {
  const user = currentUser;
  try {
    const {profile}=await requestJson('/api/birth-profile');
    if(currentUser !== user || !profile?.birth)return;
    const birth=profile.birth,pad=value=>String(value).padStart(2,'0');
    birthForm.elements.name.value=profile.name||currentUser?.name||'';
    birthForm.elements.date.value=`${birth.year}-${pad(birth.month)}-${pad(birth.day)}`;
    birthForm.elements.time.value=`${pad(birth.hour)}:${pad(birth.min)}`;
    if(profile.gender)birthForm.elements.gender.value=profile.gender;
    birthForm.elements.place.value=birth.place||'';
    lastGeocode=birth.place ? {query:birth.place,place:birth.place,lat:Number(birth.lat),lon:Number(birth.lon)} : null;
    resolvedLocation.textContent=`${birth.place} · ${Number(birth.lat).toFixed(5)}, ${Number(birth.lon).toFixed(5)} · Saved to your account`;
  } catch {}
}

async function saveActiveProfile(details) {
  if(!currentUser)return;
  await requestJson('/api/birth-profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(details)});
}

function setProfileRows(list, rows) {
  list.replaceChildren();
  for (const [label, value] of rows) {
    if (value === null || value === undefined || value === '') continue;
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    const row = document.createElement('div');
    row.append(term, detail);
    list.append(row);
  }
  list.hidden = !list.childElementCount;
}

function clearProfileDetails() {
  profileRequest?.abort();
  profileRequest = null;
  for (const list of [profileContact, profileBirth, profileChart]) setProfileRows(list, []);
  profileChartSection.hidden = true;
  message(profileBirthMessage);
  message(profileChartMessage);
  message(logoutMessage);
}

const birthDateFormat = new Intl.DateTimeFormat('en-IN', {dateStyle:'long', timeZone:'UTC'});
const twoDigits = value => String(value).padStart(2, '0');

async function openProfile() {
  const user = currentUser;
  if (!user || profileDialog.open) return;
  clearProfileDetails();
  profileRequest = new AbortController();
  const {signal} = profileRequest;
  const isOpen = () => !signal.aborted && user === currentUser && profileDialog.open;
  setProfileRows(profileContact, [['Account name', user.name], ['Email address', user.email], ['Mobile number', user.phone]]);
  message(profileBirthMessage, 'Loading your saved birth details…');
  profileDialog.showModal();
  let saved;
  try {
    ({profile:saved} = await requestJson('/api/birth-profile', {signal}));
  } catch {
    if (isOpen()) message(profileBirthMessage, 'Your saved details could not be loaded. Try opening your profile again.', 'error');
    return;
  }
  if (!isOpen()) return;
  if (!saved?.birth) {
    message(profileBirthMessage, 'Save your birth details to see your Vedic chart here.');
    return;
  }
  const {birth, name, gender} = saved;
  const date = new Date(Date.UTC(birth.year, birth.month - 1, birth.day));
  setProfileRows(profileBirth, [
    ['Name on reports', name],
    ['Date of birth', birthDateFormat.format(date)],
    ['Time of birth', `${twoDigits(birth.hour)}:${twoDigits(birth.min)}`],
    ['Place of birth', birth.place],
    ['Gender', gender === 'male' ? 'Male' : gender === 'female' ? 'Female' : null]
  ]);
  message(profileBirthMessage);
  profileChartSection.hidden = false;
  message(profileChartMessage, 'Loading your Vedic chart…');
  try {
    const {chart} = await requestJson('/api/birth-profile/chart', {signal});
    if (!isOpen()) return;
    setProfileRows(profileChart, [
      ['Ascendant (Lagna)', chart.ascendant], ['Moon sign (Rasi)', chart.moonSign],
      ['Birth star (Nakshatra)', chart.nakshatra], ['Pada', chart.pada], ['Sun sign (Vedic)', chart.sunSign]
    ]);
    message(profileChartMessage);
  } catch {
    if (isOpen()) message(profileChartMessage, 'Your chart details are temporarily unavailable. Try opening your profile again.', 'error');
  }
}

function showSignedOut() {
  const hadAccount = Boolean(currentUser);
  currentUser = null;
  aiThreads.clear();
  accountButton.textContent = 'Sign in';
  welcomeName.textContent = 'Enter your birth details';
  accountNote.textContent = 'No account is needed until you generate a report.';
  logoutButton.hidden = true;
  saveBirthButton.hidden = true;
  saveProfileMessage.hidden = true;
  if (profileDialog.open) profileDialog.close();
  if (deletionDialog.open) deletionDialog.close();
  clearProfileDetails();
  if (hadAccount) {
    birthForm.reset();
    aiChatForm.reset();
    updateAiChartSource();
    aiChildPlaceRequest?.abort();
    clearTimeout(aiChildPlaceTimer);
    aiChildMatches = [];
    aiChildPlaces.replaceChildren();
    lastGeocode = null;
    resolvedLocation.textContent = 'Start typing and choose a place suggestion for the best accuracy.';
  }
  for (const result of [forecastResult, numerologyResult, classicForecastResult]) {
    result.hidden = true;
    result.replaceChildren();
  }
  for (const status of [forecastMessage, numerologyMessage, classicForecastMessage]) message(status);
  for (const button of forecastButtons) if (button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed','false');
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

function openOtp(action = null, title = 'Continue to your report') {
  pendingAction = action;
  challengeId = null;
  otpContactForm.hidden = false;
  otpCodeForm.hidden = true;
  otpContactForm.reset();
  updateContactField();
  message(otpMessage);
  document.querySelector('#otp-title').textContent = title;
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
accountButton.addEventListener('click', () => { if (currentUser) openProfile(); else openOtp(); });
profileClose.addEventListener('click', () => profileDialog.close());
profileDialog.addEventListener('close', () => { if (!profileDialog.open) clearProfileDetails(); });
profileEdit.addEventListener('click', () => {
  profileDialog.close();
  birthForm.elements.name.focus();
});

function openAccountDeletion() {
  if (!currentUser || deletionDialog.open) return;
  if (profileDialog.open) profileDialog.close();
  deletionForm.reset();
  deletionChallenge = '';
  deletionChannel.replaceChildren();
  if (currentUser.email) deletionChannel.add(new Option('Email', 'email'));
  if (currentUser.phone) {
    deletionChannel.add(new Option('SMS', 'sms'));
    deletionChannel.add(new Option('WhatsApp', 'whatsapp'));
  }
  deletionCodeLabel.hidden = true;
  deletionForm.elements.code.disabled = true;
  sendDeletionCode.textContent = 'Send verification code';
  confirmDeletion.disabled = true;
  message(deletionMessage);
  deletionDialog.showModal();
}

function setDeletionPending(pending) {
  deletionPending = pending;
  sendDeletionCode.disabled = pending;
  deletionChannel.disabled = pending;
  cancelDeletion.disabled = pending;
  confirmDeletion.disabled = pending || !deletionChallenge;
}

document.querySelector('#profile-delete').addEventListener('click', openAccountDeletion);
cancelDeletion.addEventListener('click', () => deletionDialog.close());
deletionDialog.addEventListener('cancel', event => { if (deletionPending) event.preventDefault(); });
sendDeletionCode.addEventListener('click', async () => {
  if (deletionPending) return;
  setDeletionPending(true);
  message(deletionMessage, 'Sending your verification code…');
  try {
    const result = await requestJson('/api/account/deletion-code', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({channel:deletionChannel.value})
    });
    deletionChallenge = result.challengeId;
    deletionCodeLabel.hidden = false;
    deletionForm.elements.code.disabled = false;
    deletionForm.elements.code.value = '';
    sendDeletionCode.textContent = 'Send a new code';
    message(deletionMessage, `Code sent to ${result.destination}.`);
    deletionForm.elements.code.focus();
  } catch (error) {
    message(deletionMessage, error.message, 'error');
  } finally {
    setDeletionPending(false);
  }
});
deletionForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (deletionPending || !deletionChallenge || !deletionForm.elements.confirmed.checked) return;
  setDeletionPending(true);
  message(deletionMessage, 'Deleting your account…');
  try {
    await requestJson('/api/account', {
      method:'DELETE', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({challengeId:deletionChallenge,code:deletionForm.elements.code.value,confirmed:true})
    });
    showSignedOut();
    location.replace('/delete-account?deleted=1');
  } catch (error) {
    message(deletionMessage, error.message, 'error');
  } finally {
    setDeletionPending(false);
  }
});
logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  message(logoutMessage, 'Signing out…');
  try {
    await requestJson('/api/auth/logout', {method:'POST'});
    showSignedOut();
    location.replace('/?signed-out=1');
  } catch {
    message(logoutMessage, 'Could not sign out. Check your connection and try again.', 'error');
  } finally {
    logoutButton.disabled = false;
  }
});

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

birthForm.addEventListener('submit', async event => {
  event.preventDefault();
  const user = currentUser;
  if (!user) return;
  saveBirthButton.disabled = true;
  saveProfileMessage.hidden = false;
  message(saveProfileMessage, 'Saving your birth details…');
  try {
    const details = await birthPayload();
    if (currentUser !== user) return;
    await saveActiveProfile(details);
    if (currentUser === user) message(saveProfileMessage, 'Birth details saved to your profile.', 'success');
  } catch (error) {
    if (currentUser === user) message(saveProfileMessage, error.message, 'error');
  } finally {
    saveBirthButton.disabled = false;
  }
});

const serviceTabs = [...document.querySelectorAll('.service-tab')];
const servicePanels = document.querySelectorAll('.service-panel');

function chooseService(panelId) {
  for (const tab of serviceTabs) {
    const selected = tab.dataset.panel === panelId;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-pressed', String(selected));
  }
  for (const panel of servicePanels) panel.hidden = panel.id !== panelId;
}

for (const tab of serviceTabs) tab.addEventListener('click', () => chooseService(tab.dataset.panel));

for (const link of document.querySelectorAll('[data-open-service]')) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    chooseService(link.dataset.openService);
    const specialist = link.dataset.specialist;
    if (specialist && specialist !== aiSpecialist.value && !aiSpecialist.disabled) {
      aiSpecialist.value = specialist;
      aiSpecialist.dispatchEvent(new Event('change'));
    }
    welcomeName.focus({ preventScroll:true });
    document.querySelector('#app-workspace').scrollIntoView({ block:'start' });
  });
}

if (typeof IntersectionObserver === 'function' && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('site-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold:0.12 });
  document.querySelectorAll('.site-feature-grid, .site-astrologer-grid').forEach(grid => observer.observe(grid));
}

function aiBubble(role, content, specialist = aiSpecialist.value) {
  const bubble = document.createElement('div');
  bubble.className = `ai-bubble ${role}`;
  const label = document.createElement('strong');
  label.textContent = role === 'assistant' ? (astrologerNames[specialist] || 'Astrovaish') : 'You';
  const text = document.createElement('p');
  text.textContent = content;
  if (role === 'assistant' && astrologerPortraits[specialist]) {
    const avatar = document.createElement('img');
    avatar.className = 'site-chat-avatar';
    avatar.src = astrologerPortraits[specialist];
    avatar.alt = '';
    avatar.width = 25;
    avatar.height = 25;
    bubble.append(avatar);
  }
  bubble.append(label, text);
  return bubble;
}

const astrologerSuggestionTopics = [
  ['peyarchi', /\b(?:rahu|ketu|peyarchi)\b|ராகு|கேது|பெயர்ச்சி|राहु|केतु|गोचर/iu],
  ['property', /\b(?:property|industrial shed|mortgage|rental)\b|சொத்து|வாடகை|संपत्ति|किराया/iu],
  ['family', /\b(?:family|household)\b|குடும்ப|परिवार|पारिवारिक/iu],
  ['relationships', /\b(?:love|relationships?|marri\w*|spouse|partner|divorc\w*|wife|husband)\b|திருமண|காதல்|உறவு|துணை|மனைவி|கணவர்|शादी|रिश्त|विवाह|प्रेम/iu],
  ['work', /\b(?:work|business|career|job|promotion|financ\w*|money|income|wealth|expenses)\b|வேலை|தொழில்|வருமானம்|பணம்|செலவு|नौकरी|करियर|व्यापार|धन|पैसे/iu]
];

const astrologerQuestions = {
  en: {
    starter: ['What does my current Dasha suggest I should focus on?'],
    child: ['What strengths and interests can I help my child explore?', 'How can I support my child’s study habits?'],
    general: ['What should I be careful about in my current Dasha?', 'When does my next Dasha phase begin, and what may change?'],
    work: ['What should I focus on to make progress at work over the next few months?', 'Where should I be careful with expenses or new commitments?'],
    property: ['What changes for this property decision in my next Dasha phase?', 'What should I check before moving ahead with this property decision?'],
    family: ['What changes for my family relationships in my next Dasha phase?', 'What could I do now to ease these tensions at home?'],
    relationships: ['What relationship pattern should I pay attention to right now?', 'What would help me build more trust in a relationship?'],
    peyarchi: ['How might the Rahu–Ketu shift affect my work and home life?', 'What should I pay attention to in the first few months after the Rahu–Ketu shift?']
  },
  ta: {
    starter: ['இப்போது நடக்கும் தசையில் நான் எதில் கவனம் செலுத்த வேண்டும்?'],
    child: ['என் குழந்தையின் திறமைகளையும் ஆர்வங்களையும் எப்படி ஊக்குவிக்கலாம்?', 'என் குழந்தையின் படிப்புப் பழக்கத்தை எப்படி மேம்படுத்த உதவலாம்?'],
    general: ['இப்போது நடக்கும் தசையில் நான் எதில் கவனமாக இருக்க வேண்டும்?', 'என் தசையின் அடுத்த கட்டம் எப்போது தொடங்கும்? என்ன மாறலாம்?'],
    work: ['அடுத்த சில மாதங்களில் வேலையில் முன்னேற எதில் கவனம் செலுத்தலாம்?', 'செலவுகள் அல்லது புதிய பொறுப்புகளில் எதில் கவனமாக இருக்க வேண்டும்?'],
    property: ['அடுத்த தசைக் கட்டத்தில் இந்தச் சொத்து வாங்குவது குறித்து என்ன மாறலாம்?', 'இந்தச் சொத்தை வாங்குவதற்கு முன் எதைச் சரிபார்க்க வேண்டும்?'],
    family: ['அடுத்த தசைக் கட்டத்தில் என் குடும்ப உறவுகளில் என்ன மாறலாம்?', 'வீட்டில் இந்தப் பதற்றத்தைக் குறைக்க இப்போது என்ன செய்யலாம்?'],
    relationships: ['உறவுகளில் இப்போது எந்த விஷயத்தைக் கவனிக்க வேண்டும்?', 'உறவில் நம்பிக்கையை வளர்க்க என்ன செய்யலாம்?'],
    peyarchi: ['ராகு–கேது பெயர்ச்சி என் வேலை மற்றும் குடும்ப வாழ்க்கையை எப்படிப் பாதிக்கலாம்?', 'ராகு–கேது பெயர்ச்சிக்குப் பிந்தைய முதல் சில மாதங்களில் எதில் கவனம் செலுத்த வேண்டும்?']
  },
  hi: {
    starter: ['मेरी वर्तमान दशा के अनुसार मुझे किस बात पर ध्यान देना चाहिए?'],
    child: ['मैं अपने बच्चे की रुचियों और खूबियों को कैसे प्रोत्साहित करूँ?', 'मैं अपने बच्चे की पढ़ाई की आदतें सुधारने में कैसे मदद करूँ?'],
    general: ['वर्तमान दशा में मुझे किस बात को लेकर सावधान रहना चाहिए?', 'मेरी दशा का अगला दौर कब शुरू होगा और क्या बदल सकता है?'],
    work: ['अगले कुछ महीनों में काम में आगे बढ़ने के लिए किस पर ध्यान दूँ?', 'खर्चों या नई ज़िम्मेदारियों को लेकर कहाँ सावधानी रखूँ?'],
    property: ['अगली दशा में इस संपत्ति की खरीद के लिए क्या बदल सकता है?', 'यह संपत्ति खरीदने से पहले मुझे क्या जाँचना चाहिए?'],
    family: ['अगली दशा में मेरे पारिवारिक रिश्तों में क्या बदल सकता है?', 'घर का तनाव कम करने के लिए मैं अभी क्या कर सकता हूँ?'],
    relationships: ['अभी रिश्तों में मुझे किस बात पर ध्यान देना चाहिए?', 'रिश्ते में भरोसा बढ़ाने के लिए मैं क्या कर सकता हूँ?'],
    peyarchi: ['राहु–केतु के गोचर का मेरे काम और घर पर क्या असर हो सकता है?', 'राहु–केतु के गोचर के बाद शुरुआती महीनों में मुझे किस बात पर ध्यान देना चाहिए?']
  }
};

function suggestionTopic(question, previousTopic) {
  const explicit = astrologerSuggestionTopics.find(([, pattern]) => pattern.test(question))?.[0];
  if (explicit) return explicit;
  const refersBack = /\b(?:it|that|this (?:purchase|decision|phase|situation|issue)|go ahead|move forward|execute|what changes)\b|இந்த\s*(?:விஷயம்|முடிவு|சொத்து)|(?:इस फैसले|इस स्थिति|आगे बढ़)/iu.test(question);
  return refersBack && previousTopic !== 'starter' ? previousTopic : 'general';
}

function updateAiSuggestion() {
  const language = aiLanguage.value !== 'auto' ? aiLanguage.value
    : /\p{Script=Tamil}/u.test(aiLastAnsweredQuestion) ? 'ta'
      : /\p{Script=Devanagari}/u.test(aiLastAnsweredQuestion) ? 'hi' : 'en';
  const copy = astrologerQuestions[language];
  const topic = aiChartSource.value === 'child' ? 'child' : aiLastSuggestionTopic;
  aiQuestion.placeholder = copy[topic].find(question => question !== aiLastAnsweredQuestion) || '';
  aiQuestion.lang = language;
}

aiQuestion.addEventListener('keydown', event => {
  if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.metaKey || event.ctrlKey || event.isComposing || aiQuestion.value) return;
  const suggestion = aiQuestion.placeholder;
  if (!suggestion || aiSend.disabled) return;
  event.preventDefault();
  aiQuestion.value = suggestion;
  aiQuestion.setSelectionRange(suggestion.length, suggestion.length);
});
aiLanguage.addEventListener('change', updateAiSuggestion);
updateAiSuggestion();

function appendAiMessage(item, specialist) {
  if (!item.answers) {
    const bubble = aiBubble(item.role, item.content, specialist);
    if (item.role === 'assistant') bubble.append(reportReplyButton(specialist, item.content, aiLanguage.value));
    aiChatLog.append(bubble);
    return bubble;
  }
  const group = document.createElement('div');
  group.className = 'ai-comparison-answers';
  for (const answer of item.answers) {
    const bubble = aiBubble('assistant', answer.reply || answer.error, answer.specialist);
    if (answer.reply) bubble.append(reportReplyButton(answer.specialist, answer.reply, aiLanguage.value));
    group.append(bubble);
  }
  aiChatLog.append(group);
  return group;
}

function renderAiHistory(messages) {
  aiChatLog.replaceChildren();
  const lastReplyIndex = messages.findLastIndex(item => item.role === 'assistant' && (!item.answers || item.answers.some(answer => answer.reply)));
  const answered = messages.slice(0, Math.max(0, lastReplyIndex)).filter(item => item.role === 'user');
  aiLastAnsweredQuestion = answered.at(-1)?.content || '';
  aiLastSuggestionTopic = answered.reduce((topic, item) => suggestionTopic(item.content, topic), 'starter');
  updateAiSuggestion();
  if (!messages.length) {
    const prompt = aiSpecialist.value === 'compare'
      ? 'Ask one question to see all three answers together.'
      : 'Complete your birth details, then ask what you would like to understand.';
    const welcome = aiBubble('assistant', prompt);
    welcome.dataset.chatWelcome = '';
    aiChatLog.append(welcome);
    return;
  }
  messages.forEach(item => appendAiMessage(item, aiSpecialist.value));
  aiChatLog.scrollTop = aiChatLog.scrollHeight;
}

function aiThread(specialist) {
  if (!aiThreads.has(specialist)) aiThreads.set(specialist, { messages:[], loaded:false, request:null });
  return aiThreads.get(specialist);
}

async function loadAiHistory(specialist = aiSpecialist.value, render = true) {
  const user = currentUser;
  const thread = aiThread(specialist);
  if (render && aiSpecialist.value === specialist) renderAiHistory(thread.messages);
  if (!user || specialist === 'compare' || thread.loaded || thread.messages.length) return thread;
  if (!thread.request) {
    thread.request = requestJson(`/api/ai-chat/history?specialist=${encodeURIComponent(specialist)}`)
      .then(result => {
        if (currentUser !== user) return;
        thread.messages = result.messages || [];
        thread.loaded = true;
        if (aiSpecialist.value === specialist) renderAiHistory(thread.messages);
      })
      .catch(() => {})
      .finally(() => { thread.request = null; });
  }
  await thread.request;
  return thread;
}

function updateAiChartSource() {
  const child = aiChartSource.value === 'child';
  const needsGender = ['astro-chat', 'compare'].includes(aiSpecialist.value);
  aiChildFields.hidden = !child;
  aiChildFields.disabled = !child;
  aiChildGenderLabel.hidden = !needsGender;
  aiChildGender.disabled = !needsGender;
  aiChildGender.required = needsGender;
}

aiChartSource.addEventListener('change', () => {
  aiLastAnsweredQuestion = '';
  aiLastSuggestionTopic = 'starter';
  updateAiChartSource();
  updateAiSuggestion();
});
aiChildPlace.addEventListener('input', () => {
  clearTimeout(aiChildPlaceTimer);
  aiChildPlaceRequest?.abort();
  const query = aiChildPlace.value.trim();
  if (aiChildMatches.some(place => place.place === query)) return;
  aiChildMatches = [];
  aiChildPlaces.replaceChildren();
  if (query.length < 2) return;
  aiChildPlaceTimer = setTimeout(async () => {
    aiChildPlaceRequest = new AbortController();
    try {
      const result = await requestJson(`/api/places?query=${encodeURIComponent(query)}`, { signal:aiChildPlaceRequest.signal });
      if (aiChildPlace.value.trim() !== query) return;
      aiChildMatches = result.places.filter(place => place.timeZone);
      aiChildPlaces.replaceChildren(...aiChildMatches.map(place => new Option(place.place, place.place)));
    } catch (error) {
      if (error.name !== 'AbortError') message(aiMessage, error.message, 'error');
    }
  }, 350);
});

function childBirthPayload() {
  const values = new FormData(aiChatForm);
  const match = aiChildMatches.find(place => place.place === String(values.get('child-place')).trim());
  if (!match) throw new Error('Choose the child’s birthplace from the suggestions.');
  const [year, month, day] = values.get('child-date').split('-').map(Number);
  const [hour, min] = values.get('child-time').split(':').map(Number);
  return { gender:values.get('child-gender'), childBirth:{ ...match, year, month, day, hour, min } };
}

aiSpecialist.addEventListener('change', () => {
  updateAiChartSource();
  const specialist = aiSpecialist.value;
  aiSend.textContent = specialist === 'compare' ? 'Compare answers' : `Ask ${astrologerNames[specialist]}`;
  aiModeNote.textContent = {
    'rishi-dev':'Ask one focused question about your birth chart or current Dasha.',
    meera:'Your question, Meera chat history, and relevant chart details are shared with the AI service that writes her replies.',
    'astro-chat':'Your birth details and question are shared with the astrology service that calculates your chart and writes Arjun’s replies.',
    compare:'Each astrologer reads the same chart independently. Astrovaish’s AI and astrology services process your question. Comparisons stay in this tab until you refresh or sign out.'
  }[specialist];
  message(aiMessage);
  loadAiHistory();
});

async function askAstrologer(details, question, specialist, language) {
  const user = currentUser;
  const comparing = specialist === 'compare';
  aiSend.disabled = true;
  aiSpecialist.disabled = true;
  aiLanguage.disabled = true;
  aiChartSource.disabled = true;
  let questionBubble;
  try {
    const thread = await loadAiHistory(specialist, false);
    if (currentUser !== user || aiSpecialist.value !== specialist) return;
    aiChatLog.querySelector('[data-chat-welcome]')?.remove();
    const entry = { role:'user', content:question };
    thread.messages.push(entry);
    questionBubble = appendAiMessage(entry, specialist);
    aiChatLog.scrollTop = aiChatLog.scrollHeight;
    message(aiMessage, comparing ? 'Preparing three answers…' : `${astrologerNames[specialist]} is preparing your answer…`);
    if (!comparing && !details.childBirth) await saveActiveProfile(details);
    const result = await requestJson('/api/ai-chat', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ birth:details.birth, childBirth:details.childBirth, gender:details.gender, question, specialist, language })
    });
    if (currentUser !== user) return;
    if (result.needsChildChart) {
      aiChartSource.value = 'child';
      aiLastAnsweredQuestion = '';
      aiLastSuggestionTopic = 'starter';
      updateAiChartSource();
      updateAiSuggestion();
      message(aiMessage, result.reply);
      aiChatForm.elements['child-date'].focus();
      return;
    }
    if (comparing) {
      const entry = { role:'assistant', answers:result.answers };
      thread.messages.push(entry);
      appendAiMessage(entry, specialist);
      message(aiMessage,result.answers.every(answer => answer.reply) ? 'All answers ready.' : 'One or more answers are unavailable.');
    } else {
      const entry = { role:'assistant', content:result.reply };
      thread.messages.push(entry);
      appendAiMessage(entry, specialist);
      message(aiMessage, 'Answer ready.', 'success');
    }
    if (aiQuestion.value.trim() === question) aiQuestion.value = '';
    if (!comparing || result.answers.some(answer => answer.reply)) {
      aiLastAnsweredQuestion = question;
      aiLastSuggestionTopic = suggestionTopic(question, aiLastSuggestionTopic);
      updateAiSuggestion();
    }
  } catch (error) {
    if (currentUser === user) message(aiMessage, error.message, 'error');
  } finally {
    aiSend.disabled = false;
    aiSpecialist.disabled = false;
    aiLanguage.disabled = false;
    aiChartSource.disabled = false;
    if (currentUser === user && questionBubble) {
      aiChatLog.scrollTop = comparing
        ? aiChatLog.scrollTop + questionBubble.getBoundingClientRect().top - aiChatLog.getBoundingClientRect().top - aiChatLog.clientTop
        : aiChatLog.scrollHeight;
    }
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
  aiChartSource.disabled = true;
  message(aiMessage, 'Checking your birth details…');
  try {
    const details = aiChartSource.value === 'child' ? childBirthPayload() : await birthPayload();
    message(aiMessage);
    await withVerifiedAccount(() => askAstrologer(details, question, specialist, language));
  } catch (error) { message(aiMessage, error.message, 'error'); }
  finally { aiSend.disabled = false; aiSpecialist.disabled = false; aiLanguage.disabled = false; aiChartSource.disabled = false; }
});

kundliLanguage.addEventListener('change',()=>{
  kundliDownload.hidden=true;
  kundliUrl=null;
  message(kundliMessage,'');
});

async function generateKundli(details) {
  const language=kundliLanguage.value;
  kundliButton.disabled=true;
  kundliLanguage.disabled=true;
  kundliDownload.hidden=true;
  kundliUrl=null;
  message(kundliMessage,language==='ta'?'Preparing your Tamil Kundli. This may take a few minutes…':language==='hi'?'Preparing your Hindi Kundli…':'Preparing your English Kundli…');
  try {
    let result=await requestJson('/api/kundli-edition',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...details,language})});
    const path=`/api/kundli-edition/${language}/${result.id}`;
    const deadline=Date.now()+13*60_000;
    let connectionFailures=0;
    while(result.status==='running'&&Date.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,3500));
      try {
        result=await requestJson(path);
        if(connectionFailures)message(kundliMessage,'Preparing your Kundli…');
        connectionFailures=0;
      } catch(error) {
        if(error.code!=='NETWORK_UNAVAILABLE'||++connectionFailures>5)throw error;
        message(kundliMessage,'Connection interrupted. Reconnecting to your Kundli…');
      }
    }
    if(result.status!=='ready')throw new Error(result.error||'Your Kundli is still being prepared. Try again to check its status.');
    kundliUrl=path+'/download';
    kundliName=`astrovaish-kundli-${language}.pdf`;
    kundliDownload.hidden=false;
    message(kundliMessage,`Your Kundli is ready (${result.pages} pages).`,'success');
  } catch(error) { message(kundliMessage,error.message,'error'); }
  finally { kundliButton.disabled=false; kundliLanguage.disabled=false; }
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

const wealthButton = document.querySelector('#wealth-button');
const wealthLanguage = document.querySelector('#wealth-language');
const wealthMessage = document.querySelector('#wealth-message');

wealthButton.addEventListener('click', async () => {
  const language = wealthLanguage.value;
  if (!currentUser && !birthForm.reportValidity()) {
    message(wealthMessage,'Complete your birth details first.','error');
    return;
  }
  await withVerifiedAccount(async () => {
    const user = currentUser;
    wealthButton.disabled = true;
    wealthLanguage.disabled = true;
    message(wealthMessage,'Preparing your Wealth & Finance PDF…');
    const request = requestId => fetch('/api/wealth-report',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language,requestId})
    });
    try {
      let response = await request();
      if (response.status === 409) {
        const details = await birthPayload();
        if (currentUser !== user) return;
        await saveActiveProfile(details);
        if (currentUser !== user) return;
        response = await request();
      }
      for (let attempt=0; response.status === 202 && attempt<40; attempt++) {
        const { requestId } = await response.json();
        await new Promise(resolve => setTimeout(resolve,3000));
        if (currentUser !== user) return;
        response = await request(requestId);
      }
      if (currentUser !== user) return;
      if (response.status === 202) {
        message(wealthMessage,'Your report is still processing. Use the download button again to check.');
        return;
      }
      await downloadResponse(response,'astrovaish-wealth-report.pdf');
      message(wealthMessage,'Your Wealth Report has downloaded.','success');
    } catch (error) {
      if (currentUser === user) message(wealthMessage,error.message,'error');
    } finally {
      wealthButton.disabled = false;
      wealthLanguage.disabled = false;
    }
  });
});

kundliDownload.addEventListener('click', async () => {
  if(!kundliUrl)return; kundliDownload.disabled=true; message(kundliMessage,'Downloading your Kundli…');
  try { await downloadResponse(await fetch(kundliUrl),kundliName); message(kundliMessage,'Kundli downloaded.','success'); }
  catch(error){message(kundliMessage,error.message,'error');} finally{kundliDownload.disabled=false;}
});

rahuInterpretation.addEventListener('change', () => {
  rahuClaudeNote.hidden = rahuInterpretation.value !== 'claude';
});

async function generateRahu(details, {language,interpretation}) {
  rahuButton.disabled=true;
  rahuLanguage.disabled=true;
  rahuInterpretation.disabled=true;
  message(rahuMessage,interpretation==='claude'
    ? 'Calculating your chart and writing the Claude interpretation…'
    : 'Calculating natal and current Rahu–Ketu positions…');
  try {
    const response=await fetch('/api/rahu-ketu-report',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...details,language,interpretation})
    });
    const suffix=`rahu-ketu${language==='ta'?'-tamil':''}${interpretation==='claude'?'-claude':''}-report`;
    await downloadResponse(response,`astrovaish-${String(details.name).toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${suffix}.pdf`);
    message(rahuMessage,language==='ta'?'உங்கள் ராகு–கேது அறிக்கை பதிவிறக்கம் செய்யப்பட்டது.':'Your Rahu–Ketu report has downloaded.','success');
  } catch(error) {
    message(rahuMessage,error.message,'error');
  } finally {
    rahuButton.disabled=false;
    rahuLanguage.disabled=false;
    rahuInterpretation.disabled=false;
  }
}

rahuButton.addEventListener('click', async () => {
  message(rahuMessage,'Checking your birth details…');
  const options={language:rahuLanguage.value,interpretation:rahuInterpretation.value};
  try { const details=await birthPayload(); message(rahuMessage); await withVerifiedAccount(()=>generateRahu(details,options)); }
  catch(error){message(rahuMessage,error.message,'error');}
});

function addForecastValue(parent,label,value) {
  if (value === null || value === undefined || value === '') return;
  if (Array.isArray(value)) { const heading=document.createElement('h4'); heading.textContent=label; parent.append(heading); const list=document.createElement('ul'); value.forEach(item=>{const li=document.createElement('li'); li.textContent=typeof item==='object'?JSON.stringify(item):String(item); list.append(li);}); parent.append(list); return; }
  if (typeof value === 'object') { const heading=document.createElement('h4'); heading.textContent=label; parent.append(heading); Object.entries(value).forEach(([key,item])=>addForecastValue(parent,key.replaceAll('_',' '),item)); return; }
  const heading=document.createElement('h4'); heading.textContent=label; const text=document.createElement('p'); text.textContent=String(value); parent.append(heading,text);
}

function forecastText(parent, tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
  return element;
}

function renderChartForecast(parent, data) {
  const date = value => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-IN', {
    dateStyle:'long', timeZone:'UTC'
  });
  const periodLabel = { daily:'Daily', weekly:'Weekly', monthly:'Monthly', yearly:'Yearly' }[data.period];
  parent.dataset.horizon = data.period;
  const expandedYear = Boolean(data.annualSections?.length);
  forecastText(parent,'h3',`${periodLabel} birth-chart forecast`);
  forecastText(parent,'p',data.start === data.end ? date(data.start) : `${date(data.start)} – ${date(data.end)}`);
  const chart = [`${data.ascendant} ascendant`, data.moonSign ? `${data.moonSign} Moon` : '', data.birthNakshatra].filter(Boolean);
  if (!expandedYear) forecastText(parent,'p',chart.join(' · '));
  if (expandedYear) {
    for (const section of data.annualSections) {
      forecastText(parent,'h4',section.title);
      forecastText(parent,'p',section.text);
    }
  } else {
    forecastText(parent,'h4','What to focus on');
    for (const paragraph of (data.summary || data.attention).split(/\n\s*\n/)) forecastText(parent,'p',paragraph);
    if (!data.summary && data.natalContext) forecastText(parent,'p',data.natalContext);
  }
  if (!expandedYear && data.horizonNotes?.length) {
    forecastText(parent,'h4',data.period === 'monthly' ? 'Changes to watch this month' : 'Changes to watch this year');
    for (const note of data.horizonNotes) forecastText(parent,'p',note);
  }
  forecastText(parent,'h4','One practical step');
  forecastText(parent,'p',data.action);
  const details = expandedYear ? document.createElement('details') : parent;
  if (details !== parent) {
    forecastText(details,'summary','See chart and timing details');
    forecastText(details,'p',chart.join(' · '));
    for (const note of data.horizonNotes ?? []) forecastText(details,'p',note);
    parent.append(details);
  }
  if (data.antardashas.length) {
    forecastText(details,'h4','Dasha periods');
    const timing = document.createElement('ul');
    for (const period of data.antardashas) {
      forecastText(timing,'li',`${period.planet} Antardasha · ${date(period.start)} to ${date(period.end)}${period.theme ? ` · ${period.theme}` : ''}`);
    }
    details.append(timing);
  }
  if (data.checkpoints.length) {
    forecastText(details,'h4','Transit checkpoints');
    const checkpoints = document.createElement('ul');
    for (const entry of data.checkpoints) {
      const positions = entry.placements.map(item => `${item.planet} in ${item.sign}, house ${item.house} (${item.theme})`);
      forecastText(checkpoints,'li',`${date(entry.date)} · ${positions.join(' · ')}`);
    }
    details.append(checkpoints);
    forecastText(details,'p',`These positions are sampled at noon on the dates shown (${data.timeZone}).`);
  }
  if (data.checkpoints.length < data.plannedCheckpoints) {
    forecastText(parent,'p',`Transit data available for ${data.checkpoints.length} of ${data.plannedCheckpoints} checkpoints.`);
  }
}

function renderNumerology(parent, data) {
  forecastText(parent,'h3','Your numerology');
  const overview = [[data.birthNumber,'Birth'],[data.destinyNumber,'Destiny'],[data.nameNumber,'Name']];
  forecastText(parent,'p',overview.filter(([value])=>value !== null).map(([value,label])=>`${label} ${value}`).join(' · '));
  for (const [label, numbers] of [
    ['Preferred numbers',data.preferred], ['Numbers to avoid in this reading',data.lessFavourable], ['Neutral numbers',data.neutral]
  ]) {
    forecastText(parent,'h4',label);
    forecastText(parent,'p',numbers.length ? numbers.join(', ') : 'None listed');
  }
  forecastText(parent,'p','These are AstrologyAPI’s traditional numerology associations. Use them as personal preferences.');
}

async function generateForecast(button) {
  const user = currentUser;
  const { forecast:type, period } = button.dataset;
  const isPersonal = type === 'personal';
  const isNumerology = type === 'numerology';
  const target = isPersonal ? forecastResult : isNumerology ? numerologyResult : classicForecastResult;
  const status = isPersonal ? forecastMessage : isNumerology ? numerologyMessage : classicForecastMessage;
  const sign = document.querySelector('#forecast-sign').value;
  const payload = { type, ...(isPersonal ? { period,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone } : isNumerology ? {} : { sign }) };
  const request = () => requestJson('/api/forecast',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  forecastButtons.forEach(item=>{item.disabled=true;});
  target.hidden = true;
  target.replaceChildren();
  message(status,isNumerology ? 'Preparing your numerology…' : 'Preparing your forecast…');
  try {
    let result;
    try {
      result = await request();
    } catch (error) {
      if (currentUser !== user || error.code !== 'birth_profile_required') throw error;
      const details = await birthPayload();
      if (currentUser !== user) return;
      await saveActiveProfile(details);
      if (currentUser !== user) return;
      result = await request();
    }
    if (currentUser !== user) return;
    if (isPersonal) {
      renderChartForecast(target,result.data);
      document.querySelectorAll('[data-period]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    } else if (isNumerology) {
      renderNumerology(target,result.data);
      button.setAttribute('aria-pressed','true');
    } else {
      forecastText(target,'h3',type === 'vedic' ? 'Vedic Nakshatra forecast' : `${type[0].toUpperCase()+type.slice(1)} ${sign} horoscope`);
      Object.entries(result.data||{}).forEach(([key,value])=>addForecastValue(target,key.replaceAll('_',' '),value));
    }
    target.hidden = false;
    message(status,isNumerology ? 'Your numerology is ready.' : 'Your forecast is ready.','success');
  } catch (error) {
    if (currentUser === user) message(status,error.message,'error');
  } finally {
    forecastButtons.forEach(item=>{item.disabled=false;});
  }
}

forecastButtons.forEach(button=>button.addEventListener('click',()=>withVerifiedAccount(()=>generateForecast(button))));

const goToAccountDeletion = new URLSearchParams(location.search).get('delete-account') === '1';
requestJson('/api/auth/me').then(result => {
  showUser(result.user);
  if (goToAccountDeletion) openAccountDeletion();
}).catch(() => {
  showSignedOut();
  if (goToAccountDeletion) openOtp(openAccountDeletion, 'Sign in to delete your account');
});
