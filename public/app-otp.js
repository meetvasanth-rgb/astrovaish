const accountButton = document.querySelector('#account-button');
const settingsLanguage = document.querySelector('#settings-language');
const settingsLanguageStatus = document.querySelector('#settings-language-status');
settingsLanguage.value = appLanguage.current;
const settingsSession = document.querySelector('#settings-session');
const logoutButton = document.querySelector('[data-sign-out]');
const logoutMessage = document.querySelector('#logout-message');
let logoutPending = false;
const welcomeName = document.querySelector('#welcome-name');
const accountNote = document.querySelector('#account-note');
const birthForm = document.querySelector('#birth-form');
const placeInput = birthForm.elements.place;
const placeOptions = document.querySelector('#place-options');
const resolvedLocation = document.querySelector('#resolved-location');
const saveBirthButton = document.querySelector('#save-birth-profile');
const saveProfileMessage = document.querySelector('#save-profile-message');
const profilePage = document.querySelector('#profile-page');
const profileDetails = document.querySelector('#profile-details');
const profileSignIn = document.querySelector('#profile-page-open');
const onboardingDialog = document.querySelector('#onboarding-dialog');
const onboardingPreferences = document.querySelector('#onboarding-preferences-form');
const onboardingBirth = document.querySelector('#onboarding-birth');
const onboardingPlace = onboardingPreferences.elements.place;
const onboardingPlaces = document.querySelector('#onboarding-places');
const onboardingPlaceStatus = document.querySelector('#onboarding-place-status');
const appOnboarding = location.pathname === '/onboarding';
if (appOnboarding) document.documentElement.classList.add('app-onboarding');
let selectedOnboardingPlace;
let onboardingPlaceTimer;
let onboardingPlaceSearch;
const profilePreferences = document.querySelector('#profile-preferences-form');
let accountPreferences = null;
let afterOnboarding;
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
const chatEditBirth = document.querySelector('#chat-edit-birth');
const aiQuestion = document.querySelector('#ai-question');
const aiSend = document.querySelector('#ai-send');
const aiMessage = document.querySelector('#ai-message');
const aiLanguage = document.querySelector('#ai-language');
const aiMode = document.querySelector('#ai-mode');
const aiLanguageKey = 'astrovaish.reply-language';
const aiModeKey = 'astrovaish.guidance-mode';
try {
  const savedLanguage = localStorage.getItem(aiLanguageKey);
  if (Array.from(aiLanguage.options).some(option => option.value === savedLanguage)) aiLanguage.value = savedLanguage;
} catch { /* The selector still works when browser storage is disabled. */ }
try {
  const savedMode = localStorage.getItem(aiModeKey);
  if (Array.from(aiMode.options).some(option => option.value === savedMode)) aiMode.value = savedMode;
} catch { /* The selector still works when browser storage is disabled. */ }
aiLanguage.addEventListener('change', () => {
  try { localStorage.setItem(aiLanguageKey, aiLanguage.value); } catch { /* Optional browser preference. */ }
});
aiMode.addEventListener('change', () => {
  try { localStorage.setItem(aiModeKey, aiMode.value); } catch { /* Optional browser preference. */ }
});
const astrologerButtons = [...document.querySelectorAll('[data-astrologer]')];
const astrologerPicker = document.querySelector('#chat-astrologers');
const astrologerNames = {meera:'Meera',arjun:'Arjun',lakshmi:'Lakshmi',ananya:'Monica',rishi:'Rishi'};
const chatAstrologers = new Map(astrologerButtons.map(button => [button.dataset.astrologer, {
  name:astrologerNames[button.dataset.astrologer],
  avatar:button.querySelector('img').getAttribute('src'),
  specialty:button.querySelector('span').dataset.specialty
}]));
const chatAstrologerTitle = document.querySelector('#chat-astrologer-title');
const chatAstrologerSpecialty = document.querySelector('#chat-astrologer-specialty');
const chatAstrologerRate = document.querySelector('#chat-astrologer-rate');
const chatAstrologerRateNote = document.querySelector('#chat-astrologer-rate-note');
const homeAstrologerRateNote = document.querySelector('#home-astrologer-rate-note');
const astrologerRateLabels = document.querySelectorAll('[data-astrologer-rate]');
let astrologerRates;
let astrologerRatesRequest;
let appChatIsFree = false;
const chatAstrologerAvatar = document.querySelector('.chat-current-avatar');
const chatPickerMenu = document.querySelector('#chat-picker-menu');
const chatOptionsMenu = document.querySelector('#chat-options-menu');
const chatSidebar = document.querySelector('#chat-sidebar');
const chatMobileMenu = document.querySelector('#chat-mobile-menu');
const chatBack = document.querySelector('#chat-back');
const chatIdentityCopy = document.querySelector('.chat-current-copy');
const chatIdentityActions = document.querySelector('.chat-identity-actions');
const chatMobileRates = document.querySelector('#chat-mobile-rates');
const wideChat = matchMedia('(min-width: 851px)');

function setMobileChatMenu(open) {
  chatMobileMenu.setAttribute('aria-expanded',String(open));
  chatSidebar.toggleAttribute('data-mobile-open',open);
  if (!open && !wideChat.matches) {
    chatPickerMenu.open = false;
    chatOptionsMenu.open = false;
  }
}

function setChatMenuDefaults() {
  const rateLocation = wideChat.matches ? chatIdentityCopy : chatMobileRates;
  if (chatIdentityActions.parentElement !== rateLocation) {
    rateLocation.append(chatIdentityActions,chatAstrologerRateNote);
  }
  setMobileChatMenu(false);
  chatPickerMenu.open = wideChat.matches;
  chatOptionsMenu.open = false;
}
setChatMenuDefaults();
wideChat.addEventListener('change',setChatMenuDefaults);

chatMobileMenu.addEventListener('click',()=>{
  const open = chatMobileMenu.getAttribute('aria-expanded')!=='true';
  if (open && document.activeElement===aiQuestion) aiQuestion.blur();
  setMobileChatMenu(open);
});
document.addEventListener('pointerdown',event=>{
  if (!wideChat.matches && !chatSidebar.contains(event.target) && !chatMobileMenu.contains(event.target)) {
    setMobileChatMenu(false);
  }
});
document.addEventListener('keydown',event=>{
  if (event.key !== 'Escape') return;
  if (chatSidebar.hasAttribute('data-mobile-open')) {
    event.preventDefault();
    setMobileChatMenu(false);
    chatMobileMenu.focus();
  } else if (wideChat.matches) {
    const menu = event.target.closest('.chat-tools[open]');
    if (!menu) return;
    event.preventDefault();
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});

const mobileSiteNav = document.querySelector('.site-bottom-nav');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--chat-bottom-nav', mobileSiteNav.getBoundingClientRect().height + 'px');
}).observe(mobileSiteNav);

const chatViewport = window.visualViewport;
function updateChatViewport() {
  const keyboard = location.pathname === '/chat' && !wideChat.matches &&
    document.activeElement === aiQuestion && chatViewport && chatViewport.scale < 1.1 &&
    window.innerHeight - chatViewport.height > 120;
  const root = document.documentElement;
  if (keyboard && !root.classList.contains('chat-keyboard-open')) {
    setMobileChatMenu(false);
    rememberChatScroll();
  }
  root.classList.toggle('chat-keyboard-open',Boolean(keyboard));
  if (keyboard) {
    root.style.setProperty('--chat-viewport',chatViewport.height+'px');
    root.style.setProperty('--chat-viewport-top',chatViewport.offsetTop+'px');
  } else {
    root.style.removeProperty('--chat-viewport');
    root.style.removeProperty('--chat-viewport-top');
  }
}
chatViewport?.addEventListener('resize',updateChatViewport);
chatViewport?.addEventListener('scroll',updateChatViewport);
window.addEventListener('resize',updateChatViewport);
aiQuestion.addEventListener('focus',()=>{
  rememberChatScroll();
  updateChatViewport();
});
aiQuestion.addEventListener('blur',()=>queueMicrotask(updateChatViewport));
let chatSpecialist = 'meera';
const aiThreads = new Map();
const activeAstrologer = () => chatAstrologers.get(chatSpecialist);
const localizedAstrologerName = (astrologer = activeAstrologer()) => appLanguage.t(astrologer.name);
function updateChatIdentity() {
  const astrologer = activeAstrologer();
  chatAstrologerTitle.textContent = localizedAstrologerName(astrologer);
  chatAstrologerSpecialty.textContent = appLanguage.t(astrologer.specialty);
  chatAstrologerAvatar.src = astrologer.avatar;
  showAstrologerRate(chatAstrologerRate,chatSpecialist);
  chatAstrologerRateNote.hidden = chatAstrologerRate.hidden || appChatIsFree || websiteWallet.isActive();
  chatAstrologerRateNote.textContent = appLanguage.t('Planned rates. No per-minute charges yet.');
}

function showAstrologerRate(label,id) {
  const {chatPaise,callPaise} = astrologerRates?.[id] ?? {};
  const format = new Intl.NumberFormat(appLanguage.current,{style:'currency',currency:'INR',
    minimumFractionDigits:0,maximumFractionDigits:2});
  const parts = [];
  if (appChatIsFree) {
    parts.push(appLanguage.t('Free chat and calls'));
  } else {
    if (Number.isInteger(chatPaise)) parts.push(appLanguage.t('Chat {amount}/min',{amount:format.format(chatPaise/100)}));
    if (websiteWallet.isActive() && !websiteWallet.isCallBilled()) parts.push(appLanguage.t('Free calls'));
    else if (Number.isInteger(callPaise)) parts.push(appLanguage.t('Call {amount}/min',{amount:format.format(callPaise/100)}));
  }
  label.replaceChildren(...parts.map(text=>{
    const rate = document.createElement('span');
    rate.textContent = text;
    return rate;
  }));
  label.hidden = !parts.length;
  return parts.length > 0;
}

function refreshAstrologerRates(fetchLatest) {
  function render() {
    for (const label of astrologerRateLabels) showAstrologerRate(label,label.dataset.astrologerRate);
    homeAstrologerRateNote.hidden = appChatIsFree || websiteWallet.isActive() ||
      ![...astrologerRateLabels].some(label=>!label.hidden && label.closest('#site-home'));
    updateChatIdentity();
  }
  if (astrologerRates) render();
  if (!astrologerRatesRequest && (fetchLatest || !astrologerRates)) {
    astrologerRatesRequest = requestJson('/api/astrologer-rates').then(({rates,billingActive,callsBilled,appFree,minimumTopUpPaise})=>{
      appChatIsFree = appFree===true;
      websiteWallet.setActive(billingActive,callsBilled);
      astrologerRates = rates;
      const billingDetails = document.getElementById('chat-billing-details');
      billingDetails.hidden = !billingActive;
      if (Number.isInteger(minimumTopUpPaise)) {
        const amount = new Intl.NumberFormat(appLanguage.current,{style:'currency',currency:'INR',maximumFractionDigits:0}).format(minimumTopUpPaise/100);
        billingDetails.querySelector('[data-chat-top-up]').textContent = appLanguage.t('Minimum top-up {amount}',{amount});
      }
      billingDetails.querySelector('[data-call-billing]').hidden = !callsBilled;
      render();
    }).catch(()=>{}).finally(()=>{ astrologerRatesRequest = null; });
  }
}
function activeAiThread() {
  if (activeProfileReport) return reportThread;
  if (!aiThreads.has(chatSpecialist)) aiThreads.set(chatSpecialist, {messages:[], loaded:false, request:null});
  return aiThreads.get(chatSpecialist);
}
let aiLastAnsweredQuestion = '';
let aiLastReply = '';
let aiLastSuggestionTopic = 'starter';
const otpDialog = document.querySelector('#otp-dialog');
const otpClose = document.querySelector('#otp-close');
const otpContactForm = document.querySelector('#otp-contact-form');
const otpCodeForm = document.querySelector('#otp-code-form');
const otpContactCaption = document.querySelector('#otp-contact-caption');
const otpContact = document.querySelector('#otp-contact');
const otpCountry = document.querySelector('#otp-country');
const otpChannelButtons = [...otpContactForm.querySelectorAll('[data-otp-channel]')];
const otpSend = document.querySelector('#otp-send');
const otpVerify = document.querySelector('#otp-verify');
const otpChange = document.querySelector('#otp-change');
const otpSent = document.querySelector('#otp-sent');
const otpMessage = document.querySelector('#otp-message');

let currentUser = null;
let deletionChallenge = '';
let deletionPending = false;
let profileRequest = null;
let activeProfileReport = null;
let reportThread = null;
let profileReportRequest = null;
let openedReportId = null;
const profileReportList = document.querySelector('#profile-report-list');
const profileReportsStatus = document.querySelector('#profile-reports-status');
const chatReportContext = document.querySelector('#chat-report-context');
const chatReportSource = document.querySelector('#chat-report-source');
const chatReportSignIn = document.querySelector('#chat-report-sign-in');
const chatReportClose = document.querySelector('#chat-report-close');
let pendingAction = null;
let challengeId = null;
let otpChannel = 'email';
let lastGeocode = null;
let birthProfileLoad = Promise.resolve();
let savedBirthProfile;
let placeSearchTimer = null;
let placeSearchController = null;

function message(element, text = '', type = '') {
  const namesProvider = /\b(?:Astrology\s?API|Divine\s?API|Prokerala|Sarvam(?: AI)?|Anthropic|Claude|API)\b/i;
  element.textContent = type === 'error' && namesProvider.test(text)
    ? 'This service is temporarily unavailable. Please try again later.'
    : text;
  element.className = `form-message${type ? ` ${type}` : ''}`;
}

async function requestJson(url, options = {}) {
  let response;
  try { response = await fetch(url, options); }
  catch (error) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') throw error;
    const unavailable = new Error('Couldn’t reach Astrovaish. Check your connection and try again.');
    unavailable.code = 'NETWORK_UNAVAILABLE';
    throw unavailable;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong. Please try again.');
    error.code = data.code;
    error.status = response.status;
    throw error;
  }
  return data;
}

function applyAccountPreferences(preferences) {
  const changed = preferences?.chartLayout !== accountPreferences?.chartLayout ||
    preferences?.language !== accountPreferences?.language;
  accountPreferences = preferences;
  if (preferences && changed) {
    catalogChartLayout.value = preferences.chartLayout || 'south';
    appLanguage.save(preferences.language);
    settingsLanguage.value = appLanguage.current;
    if (location.pathname === '/profile') profilePreferences.elements.language.value = preferences.language;
    if (Array.from(catalogLanguage.options).some(option => option.value === preferences.language && !option.disabled)) {
      catalogLanguage.value = preferences.language;
    }
    if (Array.from(aiLanguage.options).some(option => option.value === preferences.language) && aiLanguage.value !== preferences.language) {
      aiLanguage.value = preferences.language;
      aiLanguage.dispatchEvent(new Event('change'));
    }
    resetCatalogDownload();
  }
  if (changed) document.dispatchEvent(new Event('astrovaish-preferences'));
}

function showUser(user, preferences = null) {
  if (currentUser?.id !== user.id) {
    aiThreads.clear();
    clearReportConversation();
    savedBirthProfile = undefined;
    currentPrices = null;
  }
  currentUser = user;
  applyAccountPreferences(preferences);
  accountButton.hidden = true;
  profileSignIn.hidden = true;
  profileDetails.hidden = false;
  welcomeName.textContent = `Welcome, ${user.name}`;
  accountNote.textContent = 'Your verified Astrovaish account is active on this device.';
  settingsSession.hidden = false;
  saveBirthButton.hidden = false;
  beginBirthProfileLoad();
  if (location.pathname === '/reports') loadCatalogPricing(true);
  document.dispatchEvent(new Event('predictions-account'));
  if (chatReportId() || (location.pathname==='/reports' && new URLSearchParams(location.search).has('view'))) renderSitePage();
  else loadAiHistory();
}

function beginBirthProfileLoad() {
  const user = currentUser;
  birthProfileLoad = loadBirthProfile();
  birthProfileLoad.then(() => {
    if (currentUser === user) updateChatWelcome();
  }, () => {});
  return birthProfileLoad;
}

async function loadBirthProfile() {
  const user = currentUser;
  try {
    const {profile}=await requestJson('/api/birth-profile');
    if(currentUser !== user)return null;
    savedBirthProfile = profile;
    if (!profile?.birth)return null;
    const birth=profile.birth,pad=value=>String(value).padStart(2,'0');
    birthForm.elements.name.value=profile.name||currentUser?.name||'';
    birthForm.elements.date.value=`${birth.year}-${pad(birth.month)}-${pad(birth.day)}`;
    birthForm.elements.time.value=`${pad(birth.hour)}:${pad(birth.min)}`;
    if(profile.gender)birthForm.elements.gender.value=profile.gender;
    birthForm.elements.place.value=birth.place||'';
    lastGeocode=birth.place ? {query:birth.place,place:birth.place,lat:Number(birth.lat),lon:Number(birth.lon),timeZone:birth.timeZone} : null;
    resolvedLocation.textContent=`${birth.place} · ${Number(birth.lat).toFixed(5)}, ${Number(birth.lon).toFixed(5)} · Saved to your account`;
    return profile;
  } catch (error) {
    if (appOnboarding) throw error;
    return null;
  }
}

async function saveActiveProfile(details) {
  if(!currentUser)return;
  const user = currentUser;
  const {profile} = await requestJson('/api/birth-profile',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(details)});
  if (currentUser === user && profile) {
    savedBirthProfile = profile;
    updateChatWelcome();
    document.dispatchEvent(new Event('astrovaish-birth-profile-saved'));
  }
}

function setProfileRows(list, rows) {
  list.replaceChildren();
  for (const [label, value] of rows) {
    if (value === null || value === undefined || value === '') continue;
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = appLanguage.t(label);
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
  profileReportList.replaceChildren();
  message(profileReportsStatus);
  for (const list of [profileContact, profileBirth, profileChart]) setProfileRows(list, []);
  profileChartSection.hidden = true;
  message(profileBirthMessage);
  message(profileChartMessage);
  message(contactChangeResult);
}

function clearReportConversation() {
  if (!profileReportRequest) return;
  profileReportRequest.abort();
  profileReportRequest = null;
  activeProfileReport = null;
  reportThread = null;
  openedReportId = null;
  chatReportSource.textContent = '';
  aiQuestion.value = '';
  message(aiMessage);
  document.dispatchEvent(new Event('astrovaish-report-context-change'));
}

function chatReportId(url = new URL(location.href)) {
  if (!['/chat','/profile'].includes(url.pathname)) return null;
  const value = url.searchParams.get('report');
  return /^[a-f0-9-]{36}$/i.test(value ?? '') ? value : null;
}

function reportChatHref(id, summarize=false) {
  return '/chat?'+new URLSearchParams(summarize ? {report:id,summary:'1'} : {report:id});
}

const androidReportLinkKey = 'astrovaish.open-report-chat';
function consumeAndroidReportLink() {
  if (!androidApp || location.pathname !== '/chat') return false;
  try {
    const pending = JSON.parse(localStorage.getItem(androidReportLinkKey));
    if (!pending) return false;
    localStorage.removeItem(androidReportLinkKey);
    const url = new URL(pending.href, location.origin);
    if (Date.now() > pending.expires || url.origin !== location.origin || url.pathname !== '/chat' || !chatReportId(url)) return false;
    history.replaceState(null,'',url);
    return true;
  } catch { return false; }
}

function reportAstrologerTitle(report) {
  const name = localizedAstrologerName(chatAstrologers.get(report.specialist));
  return appLanguage.t('Ask {name} about this report',{name});
}

async function openProfileReport(id, {summarize=false}={}) {
  clearReportConversation();
  openedReportId = id;
  const controller = new AbortController();
  profileReportRequest = controller;
  aiChatLog.replaceChildren();
  aiQuestion.value = '';
  message(aiMessage);
  updateAiSuggestion();
  document.dispatchEvent(new Event('astrovaish-report-context-change'));
  chatReportSource.textContent = appLanguage.t('Loading your report conversation…');
  try {
    const result = await requestJson(`/api/birth-reports/${id}/chat`,{signal:controller.signal});
    const {report,messages} = result ?? {};
    if (controller.signal.aborted) return;
    if (report?.id!==id || !chatAstrologers.has(report.specialist) || !Array.isArray(messages)) {
      throw new Error(appLanguage.t('Saved report unavailable.'));
    }
    selectChatAstrologer(report.specialist,{loadHistory:false});
    activeProfileReport = report;
    reportThread = {messages,loaded:true};
    chatReportClose.href = '/chat?' + new URLSearchParams({astrologer:report.specialist});
    chatReportSource.textContent = `${appLanguage.t(report.title)} · ${report.subjectName}`;
    renderAiHistory(messages);
    document.dispatchEvent(new Event('astrovaish-report-context-change'));
    if (summarize) {
      const url = new URL(location.href);
      url.searchParams.delete('summary');
      history.replaceState(null,'',url);
      renderedRoute = url.pathname + url.search;
      message(aiMessage,appLanguage.t('Preparing your report summary…'));
      try {
        const {summary} = await requestJson(`/api/birth-reports/${id}/summary`,{
          method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:controller.signal
        });
        if (controller.signal.aborted) return;
        if (!summary) throw new Error(appLanguage.t('Your report summary is temporarily unavailable.'));
        const question = {role:'user',content:appLanguage.t('Summarize this report')};
        const answer = {role:'assistant',content:summary};
        reportThread.messages = [...messages,question,answer];
        renderAiHistory(reportThread.messages);
        message(aiMessage);
      } catch (error) {
        if (!controller.signal.aborted) message(aiMessage,error.message,'error');
      }
    }
  } catch(error) {
    if (!controller.signal.aborted) chatReportSource.textContent = error.message;
  }
}

async function loadProfileReports(signal) {
  message(profileReportsStatus,appLanguage.t('Loading your reports…'));
  try {
    const {reports} = await requestJson('/api/birth-reports/library',{signal});
    if (signal.aborted) return;
    const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang || 'en',{dateStyle:'medium'});
    const rows = reports.map(report=>{
      const row = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = appLanguage.t(report.title);
      const details = document.createElement('p');
      details.textContent = `${report.subjectName} · ${dateFormat.format(new Date(report.createdAt))} · ${new Intl.DisplayNames([document.documentElement.lang || 'en'],{type:'language'}).of(report.language)}`;
      const download = document.createElement('a');
      download.className = 'site-action report-download';
      download.href = report.download;
      download.textContent = appLanguage.t('Download PDF');
      const summary = document.createElement('a');
      summary.className = 'site-action report-download';
      summary.textContent = appLanguage.t('Summarize report');
      summary.href = reportChatHref(report.id,true);
      const chat = document.createElement('a');
      chat.className = 'site-action report-download';
      chat.textContent = reportAstrologerTitle(report);
      chat.href = reportChatHref(report.id);
      const actions = document.createElement('div');
      actions.className = 'report-action-row';
      actions.append(download,summary,chat);
      const view = document.createElement('a');
      view.className = 'site-action report-download';
      view.textContent = appLanguage.t('View report');
      view.href = reportPageHref(report.id);
      actions.prepend(view);
      row.append(title,details,actions);
      return row;
    });
    profileReportList.replaceChildren(...rows);
    message(profileReportsStatus,reports.length ? '' : appLanguage.t('New reports you generate will appear here.'));
  } catch(error) {
    if (!signal.aborted) message(profileReportsStatus,error.message,'error');
  }
}

function renderProfileContact() {
  const {name, email, phone} = currentUser;
  setProfileRows(profileContact, [['Account name', name], ['Email address', email], ['Mobile number', phone]]);
}

const birthDateFormat = new Intl.DateTimeFormat('en-IN', {dateStyle:'long', timeZone:'UTC'});
const twoDigits = value => String(value).padStart(2, '0');

async function openProfile() {
  const user = currentUser;
  if (!user || profilePage.hidden || profileRequest) return;
  clearProfileDetails();
  profileRequest = new AbortController();
  const {signal} = profileRequest;
  const isOpen = () => !signal.aborted && user === currentUser && !profilePage.hidden;
  profilePreferences.elements.chartLayout.value = accountPreferences?.chartLayout ?? '';
  profilePreferences.elements.language.value = accountPreferences?.language ?? '';
  message(profilePreferences.querySelector('[role="status"]'));
  renderProfileContact();
  loadProfileReports(signal);
  message(profileBirthMessage, 'Loading your saved birth details…');
  let saved;
  try {
    ({profile:saved} = await requestJson('/api/birth-profile', {signal}));
  } catch {
    if (isOpen()) message(profileBirthMessage, 'Your saved details could not be loaded. Reopen Profile to try again.', 'error');
    return;
  }
  if (!isOpen()) return;
  if (saved?.birth && !savedBirthProfile?.birth) beginBirthProfileLoad();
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
  currentPrices = null;
  resetCatalogDownload();
  if (location.pathname === '/reports') loadCatalogPricing(true);
  savedBirthProfile = null;
  accountPreferences = null;
  afterOnboarding = null;
  if (onboardingDialog.open) onboardingDialog.close();
  document.dispatchEvent(new Event('predictions-account'));
  aiThreads.clear();
  accountButton.hidden = false;
  profileSignIn.hidden = false;
  profileDetails.hidden = true;
  welcomeName.textContent = 'Your Astrovaish profile';
  accountNote.textContent = 'Sign in when you’re ready to continue.';
  settingsSession.hidden = true;
  settingsLanguage.value = appLanguage.current;
  message(logoutMessage);
  saveBirthButton.hidden = true;
  saveProfileMessage.hidden = true;
  if (contactChangeDialog.open) contactChangeDialog.close();
  if (deletionDialog.open) deletionDialog.close();
  clearProfileDetails();
  clearReportConversation();
  if (hadAccount) {
    birthForm.reset();
    aiChatForm.reset();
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
  resetCatalogDownload();
  if (chatReportId()) renderSitePage();
}

function updateContactField(channel) {
  const wasEmail = otpChannel === 'email';
  const email = channel === 'email';
  otpChannel = channel;
  for (const button of otpChannelButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.otpChannel === channel));
  }
  otpContactCaption.textContent = email ? 'Email address' : `${channel === 'whatsapp' ? 'WhatsApp' : 'Mobile'} number`;
  if (wasEmail !== email) otpContact.value = '';
  if (otpContact.type !== (email ? 'email' : 'tel')) otpContact.type = email ? 'email' : 'tel';
  otpContact.autocomplete = email ? 'email' : 'tel-national';
  otpContact.inputMode = email ? 'email' : 'tel';
  otpContact.placeholder = email ? 'you@example.com' : 'Enter mobile number';
  otpContact.setAttribute('aria-label', email ? 'Email address' : 'Mobile number without country code');
  otpCountry.hidden = email;
  otpCountry.disabled = email;
  message(otpMessage);
}

function verificationContact() {
  if (otpChannel === 'email') return otpContact.value.trim();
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
  if (appOnboarding) {
    document.querySelector('#otp-copy').textContent =
      'Verify your mobile number to get started. If you already have an account using email, you can sign in with that email.';
    document.querySelector('#otp-privacy').hidden = false;
    otpClose.hidden = true;
    otpChange.textContent = 'Change number or request another code';
  }
  updateContactField(appOnboarding ? 'sms' : 'email');
  document.querySelector('#otp-title').textContent = title;
  openSetupStep(otpDialog);
}

function openSetupStep(dialog) {
  if (!appOnboarding) {
    dialog.showModal();
    return;
  }
  dialog.show();
  window.scrollTo(0, 0);
  dialog.querySelector('h2').focus({preventScroll:true});
}

function closeOtp() {
  otpDialog.close();
  pendingAction = null;
  challengeId = null;
}

async function withVerifiedAccount(action) {
  if (currentUser) {
    if (onboardingDialog.open) return;
    return action();
  }
  openOtp(action);
}

async function withReportAccount(action) {
  const snapshot={birth:Object.fromEntries(new FormData(birthForm)),partner:Object.fromEntries(new FormData(partnerForm)),geocode:lastGeocode,matches:partnerMatches,language:catalogLanguage.value,chartLayout:catalogChartLayout.value};
  return withVerifiedAccount(async()=>{
    for(const [key,value] of Object.entries(snapshot.birth))if(birthForm.elements[key])birthForm.elements[key].value=value;
    for(const [key,value] of Object.entries(snapshot.partner))if(partnerForm.elements[key])partnerForm.elements[key].value=value;
    lastGeocode=snapshot.geocode;partnerMatches=snapshot.matches;catalogLanguage.value=snapshot.language;catalogChartLayout.value=snapshot.chartLayout;
    return action();
  });
}

async function updateAccountPreferences(input) {
  const user = currentUser;
  const {preferences} = await requestJson('/api/account/preferences',{
    method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)
  });
  if (user !== currentUser) return false;
  applyAccountPreferences(preferences);
  return true;
}

async function changeDisplayLanguage(language) {
  if (currentUser && accountPreferences) {
    return updateAccountPreferences({...accountPreferences,language});
  }
  appLanguage.save(language);
  settingsLanguage.value = appLanguage.current;
  return true;
}

settingsLanguage.addEventListener('change', async () => {
  settingsLanguage.disabled = true;
  message(settingsLanguageStatus);
  try {
    await changeDisplayLanguage(settingsLanguage.value);
  } catch {
    message(settingsLanguageStatus,appLanguage.t('Display language could not be saved.'),'error');
  } finally {
    settingsLanguage.value = appLanguage.current;
    settingsLanguage.disabled = false;
  }
});

function openOnboarding(action, profile) {
  afterOnboarding = action;
  onboardingPreferences.reset();
  onboardingPreferences.elements.language.value = appLanguage.current;
  if (appOnboarding) {
    selectedOnboardingPlace = undefined;
    const fields = onboardingPreferences.elements;
    fields.name.value = profile?.name || (currentUser.name === 'Astrovaish User' ? '' : currentUser.name);
    fields.chartLayout.value = accountPreferences?.chartLayout || '';
    fields.language.value = accountPreferences?.language ?? appLanguage.current;
    if (profile?.birth) {
      const {birth} = profile;
      const pad = value => String(value).padStart(2,'0');
      fields.date.value = `${birth.year}-${pad(birth.month)}-${pad(birth.day)}`;
      fields.time.value = `${pad(birth.hour)}:${pad(birth.min)}`;
      fields.gender.value = profile.gender || '';
      fields.place.value = birth.place || '';
      if (birth.timeZone) selectOnboardingPlace(birth);
    }
    onboardingBirth.hidden = onboardingBirth.disabled = false;
    document.querySelector('#onboarding-copy').textContent =
      'Your mobile number is verified. Add your birth details and choose how you’d like to see your chart.';
  }
  message(onboardingPreferences.querySelector('[role="status"]'));
  openSetupStep(onboardingDialog);
}

function selectOnboardingPlace(place) {
  selectedOnboardingPlace = place;
  onboardingPlace.value = place.place;
  onboardingPlaceStatus.textContent = `Selected: ${place.place} · ${place.timeZone}`;
  onboardingPlaces.hidden = true;
  onboardingPlaces.replaceChildren();
}

onboardingPlace.addEventListener('input', () => {
  clearTimeout(onboardingPlaceTimer);
  onboardingPlaceSearch?.abort();
  selectedOnboardingPlace = undefined;
  onboardingPlaces.hidden = true;
  onboardingPlaces.replaceChildren();
  const query = onboardingPlace.value.trim();
  onboardingPlaceStatus.textContent = query.length < 2 ? 'Type a city or town and choose a match.' : 'Looking for places…';
  if (query.length < 2) return;
  onboardingPlaceTimer = setTimeout(async () => {
    const controller = new AbortController();
    onboardingPlaceSearch = controller;
    try {
      const result = await requestJson('/api/places?query='+encodeURIComponent(query),{signal:controller.signal});
      if (controller.signal.aborted || onboardingPlace.value.trim() !== query) return;
      const places = result.places.filter(place=>place.timeZone);
      const exact = places.find(place=>place.place.toLowerCase() === query.toLowerCase());
      if (exact) {
        selectOnboardingPlace(exact);
        return;
      }
      onboardingPlaces.replaceChildren(...places.map(place => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = place.place;
        button.addEventListener('click', () => { selectOnboardingPlace(place); onboardingPlace.focus({preventScroll:true}); });
        item.append(button);
        return item;
      }));
      onboardingPlaces.hidden = !places.length;
      onboardingPlaceStatus.textContent = places.length ? 'Choose the correct birthplace below.' : 'No match. Try a nearby town or city.';
    } catch (error) {
      if (!controller.signal.aborted) onboardingPlaceStatus.textContent = error.message;
    }
  },300);
});

async function finishAppOnboarding(user) {
  let profile;
  try {
    profile = await birthProfileLoad;
  } catch {
    const retry = document.createElement('button');
    retry.textContent = 'Retry loading your profile';
    retry.addEventListener('click', () => location.reload());
    document.querySelector('#main-content').prepend(retry);
    return;
  }
  if (currentUser?.id !== user.id) return;
  if (user.phone && (!accountPreferences || !profile?.birth?.place || !profile?.gender)) {
    openOnboarding(null,profile);
  } else {
    completeAppOnboarding();
  }
}

function completeAppOnboarding() {
  location.replace(/\bAstrovaishAndroid\/5\b/.test(navigator.userAgent) ? '/?onboarding=complete' : '/');
}

for (const form of [onboardingPreferences,profilePreferences]) {
  form.addEventListener('submit',async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('button[type="submit"]');
    const status = form.querySelector('[role="status"]');
    submit.disabled = true;
    message(status,'Saving preferences…');
    try {
      if (form === onboardingPreferences && appOnboarding) {
        if (!selectedOnboardingPlace || values.place !== selectedOnboardingPlace.place) {
          onboardingPlace.focus();
          throw new Error('Choose your birthplace from the matching places.');
        }
        const [year,month,day] = values.date.split('-').map(Number);
        const [hour,min] = values.time.split(':').map(Number);
        await requestJson('/api/account/onboarding',{
          method:'PUT',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({name:values.name,gender:values.gender,chartLayout:values.chartLayout,language:values.language,
            birth:{...selectedOnboardingPlace,year,month,day,hour,min}})
        });
        completeAppOnboarding();
        return;
      }
      if (!await updateAccountPreferences(values)) return;
      if (form === onboardingPreferences) {
        const action = afterOnboarding;
        afterOnboarding = null;
        onboardingDialog.close();
        if (action) await action();
      } else message(status,'Preferences saved.','success');
    } catch (error) {
      message(status,error.message,'error');
    } finally {
      submit.disabled = false;
    }
  });
}
onboardingDialog.addEventListener('cancel',event => event.preventDefault());

for (const button of otpChannelButtons) {
  button.addEventListener('click', () => {
    updateContactField(button.dataset.otpChannel);
    otpContact.focus();
  });
}
otpContactForm.addEventListener('submit', async event => {
  event.preventDefault();
  otpSend.disabled = true;
  message(otpMessage, 'Sending your verification code…');
  try {
    const result = await requestJson('/api/auth/otp/request', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ name:appOnboarding ? undefined : birthForm.elements.name.value, channel:otpChannel, contact:verificationContact() })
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
    showUser(result.user,result.preferences);
    const action = pendingAction;
    otpDialog.close();
    pendingAction = null;
    challengeId = null;
    otpCodeForm.reset();
    if (appOnboarding) await finishAppOnboarding(result.user);
    else if (!result.preferences) openOnboarding(action);
    else if (action) await action();
  } catch (error) { message(otpMessage, error.message, 'error'); }
  finally { otpVerify.disabled = false; }
});

otpChange.addEventListener('click', () => {
  challengeId = null;
  otpCodeForm.hidden = true;
  otpContactForm.hidden = false;
  otpCodeForm.reset();
  message(otpMessage);
  otpContact.focus();
});
otpClose.addEventListener('click', closeOtp);
otpDialog.addEventListener('cancel', event => { event.preventDefault(); if (!appOnboarding) closeOtp(); });
profileSignIn.addEventListener('click', () => withVerifiedAccount(() => {
  openProfile();
  focusProfileSection();
}));
accountButton.addEventListener('click', () => openOtp(location.pathname === '/profile' ? () => {
  openProfile();
  focusProfileSection();
} : null));

const contactChangeDialog = document.querySelector('#contact-change-dialog');
const contactChangeRequest = document.querySelector('#contact-change-request');
const contactChangeVerify = document.querySelector('#contact-change-verify');
const contactChangeMessage = document.querySelector('#contact-change-message');
const contactChangeResult = document.querySelector('#contact-change-result');
const contactChangeCancel = document.querySelector('#contact-change-cancel');
const newContact = contactChangeRequest.elements.contact;
let contactChangeField;
let contactChangeChallenge;
let contactChangePending = false;

function returnToContactInput() {
  contactChangeChallenge = null;
  contactChangeVerify.reset();
  contactChangeVerify.hidden = true;
  contactChangeRequest.hidden = false;
  message(contactChangeMessage);
  newContact.focus();
}

function setContactChangePending(pending) {
  contactChangePending = pending;
  for (const control of contactChangeDialog.querySelectorAll('input, button')) control.disabled = pending;
}

for (const button of document.querySelectorAll('[data-edit-contact]')) {
  button.addEventListener('click', () => {
    if (!currentUser || contactChangeDialog.open) return;
    contactChangeField = button.dataset.editContact;
    const email = contactChangeField === 'email';
    document.querySelector('#contact-change-title').textContent = email ? 'Edit email address' : 'Edit mobile number';
    document.querySelector('#contact-change-label').textContent = email ? 'New email address' : 'New mobile number with country code';
    newContact.type = email ? 'email' : 'tel';
    newContact.autocomplete = email ? 'email' : 'tel';
    newContact.placeholder = email ? '' : 'e.g. +919876543210';
    contactChangeRequest.reset();
    returnToContactInput();
    contactChangeDialog.showModal();
  });
}
document.querySelector('#contact-change-restart').addEventListener('click', returnToContactInput);
contactChangeCancel.addEventListener('click', () => contactChangeDialog.close());
contactChangeDialog.addEventListener('cancel', event => { if (contactChangePending) event.preventDefault(); });
contactChangeRequest.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser || contactChangePending) return;
  const userId = currentUser.id;
  setContactChangePending(true);
  message(contactChangeMessage, 'Sending your verification code…');
  let codeSent = false;
  try {
    const result = await requestJson('/api/account/contact-code', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({field:contactChangeField,contact:newContact.value.trim()})
    });
    if (currentUser?.id !== userId || !contactChangeDialog.open) return;
    contactChangeChallenge = result.challengeId;
    contactChangeRequest.hidden = true;
    contactChangeVerify.hidden = false;
    message(contactChangeMessage, `Code sent to ${result.destination}.`);
    codeSent = true;
  } catch (error) {
    message(contactChangeMessage, error.message, 'error');
  } finally {
    setContactChangePending(false);
    if (contactChangeDialog.open) (codeSent ? contactChangeVerify.elements.code : newContact).focus();
  }
});
contactChangeVerify.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser || !contactChangeChallenge || contactChangePending) return;
  setContactChangePending(true);
  message(contactChangeMessage, 'Verifying your code…');
  try {
    const {user} = await requestJson('/api/account/contact', {
      method:'PUT', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({challengeId:contactChangeChallenge,code:contactChangeVerify.elements.code.value})
    });
    if (currentUser?.id !== user.id) return;
    Object.assign(currentUser, user);
    renderProfileContact();
    contactChangeDialog.close();
    message(contactChangeResult, contactChangeField === 'email' ? 'Email address updated.' : 'Mobile number updated.', 'success');
  } catch (error) {
    message(contactChangeMessage, error.message, 'error');
  } finally {
    setContactChangePending(false);
    if (contactChangeDialog.open) contactChangeVerify.elements.code.focus();
  }
});

function openAccountDeletion() {
  if (!currentUser || deletionDialog.open) return;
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
async function signOut() {
  if (logoutPending) return;
  logoutPending = true;
  logoutButton.disabled = true;
  message(logoutMessage, 'Signing out…');
  try {
    await requestJson('/api/auth/logout', {method:'POST'});
    showSignedOut();
    location.replace('/?signed-out=1');
  } catch {
    message(logoutMessage, 'Could not sign out. Check your connection and try again.', 'error');
  } finally {
    logoutPending = false;
    logoutButton.disabled = false;
  }
}
logoutButton.addEventListener('click', signOut);

function usePlaceSuggestion() {
  const option = [...placeOptions.options].find(item => item.value === placeInput.value);
  if (!option) { lastGeocode = null; return; }
  lastGeocode = { query:option.value, place:option.value, lat:Number(option.dataset.lat), lon:Number(option.dataset.lon), timeZone:option.dataset.timeZone };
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
      placeOptions.replaceChildren(...result.places.map(place => { const option=document.createElement('option'); option.value=place.place; option.dataset.lat=place.lat; option.dataset.lon=place.lon; if(place.timeZone) option.dataset.timeZone=place.timeZone; return option; }));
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
  const fields = {day,month,year,hour,min,place:lastGeocode.place,lat:lastGeocode.lat,lon:lastGeocode.lon};
  const saved = savedBirthProfile?.birth;
  const tzone = saved && Object.keys(fields).every(key => fields[key] === saved[key]) ? saved.tzone : 5.5;
  return { name:values.get('name'), gender:values.get('gender'), birth:{
    ...fields,tzone,...(lastGeocode.timeZone ? {timeZone:lastGeocode.timeZone} : {})
  }};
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
    if (currentUser === user) {
      message(saveProfileMessage, 'Birth details saved to your profile.', 'success');
      document.dispatchEvent(new Event('predictions-account'));
      if (location.pathname === '/chat') {
        setChatBirthDetails(false);
        message(aiMessage,'Birth details saved.','success');
        aiQuestion.focus();
      }
    }
  } catch (error) {
    if (currentUser === user) message(saveProfileMessage, error.message, 'error');
  } finally {
    saveBirthButton.disabled = false;
  }
});

const serviceTabs = [...document.querySelectorAll('.report-card')];
const reportPreviews = [...document.querySelectorAll('[data-preview-report]')];
const servicePanels = document.querySelectorAll('.service-panel');
const catalogLanguage = document.querySelector('#catalog-language');
const catalogChartLayout = document.querySelector('#catalog-chart-layout');

function chooseService(panelId) {
  for (const tab of serviceTabs) {
    const selected = tab.dataset.panel === panelId;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-pressed', String(selected));
  }
  for (const panel of servicePanels) panel.hidden = panel.id !== panelId;
  document.dispatchEvent(new Event('astrovaish-report-selection'));
}

const workspace = document.querySelector('#app-workspace');
const siteHome = document.querySelector('#site-home');
const reportTabs = document.querySelector('#report-catalog');
const basicReportIntro = document.querySelector('#basic-report-intro');
const reportPreviewButtons = basicReportIntro.querySelectorAll('[data-report-preview]');
const reportExamples = basicReportIntro.querySelectorAll('[data-report-example]');
for (const button of reportPreviewButtons) {
  button.addEventListener('click',()=>{
    for (const item of reportPreviewButtons) item.setAttribute('aria-pressed',String(item===button));
    for (const example of reportExamples) example.hidden=example.dataset.reportExample!==button.dataset.reportPreview;
  });
}
document.querySelector('#basic-report-start').addEventListener('click',()=>{
  const sectionTitle = document.querySelector('#details-title');
  sectionTitle.focus({preventScroll:true});
  sectionTitle.scrollIntoView({block:'start'});
});
const reportOrder = document.querySelector('#report-order');
const workspaceTitle = document.querySelector('#workspace-title');
const workspaceDescription = document.querySelector('#workspace-description');
const siteLinks = document.querySelectorAll('.site-links a, .site-bottom-nav a');
const androidApp = document.documentElement.classList.contains('astrovaish-android');
const detailsPanel = document.querySelector('.details-panel');
const servicesPanel = document.querySelector('.services');
let chatBirthDetailsOpen = false;
function setChatBirthDetails(open) {
  chatBirthDetailsOpen = open;
  detailsPanel.hidden = !open;
  chatEditBirth.setAttribute('aria-expanded',String(open));
  chatEditBirth.querySelector('span').textContent = appLanguage.t(open ? 'Hide birth details' : 'Birth details');
}
chatEditBirth.addEventListener('click', () => {
  setChatBirthDetails(!chatBirthDetailsOpen);
  if (chatBirthDetailsOpen) {
    if (!wideChat.matches) {
      setMobileChatMenu(false);
      detailsPanel.scrollIntoView({block:'start'});
    }
    birthForm.elements.name.focus();
  }
});
const defaultReportPanel = (()=>{const d=new Date();return (d.getFullYear()===2026&&d.getMonth()===11)||(d.getFullYear()===2027&&d.getMonth()===0)?'horoscope-2027-panel':'basic-horoscope-panel';})();
let reportPanel = defaultReportPanel;
const isMatchingPanel = panel => panel === 'matching-panel' || panel === 'basic-matching-panel';
let renderedRoute;
let homeQuestionDraft = '';
const homeChatQuestions = new Map([
  ['career','What does my birth chart say about my career right now?'],
  ['relationships','What does my birth chart suggest I focus on in relationships?'],
  ['dasha','What does my current Dasha mean for me?']
]);
const profileSections = new Map([
  ['my-reports', '#profile-reports-title'],
  ['birth-details', '#profile-birth-title'],
  ['contact-info', '#profile-contact-title'],
  ['delete-account', '#profile-delete-title']
]);

function focusProfileSection() {
  const selector = profileSections.get(new URLSearchParams(location.search).get('section'));
  if (selector && !profileDetails.hidden) document.querySelector(selector).focus();
}

for (const tab of serviceTabs) {
  tab.addEventListener('click', () => {
    if (location.pathname === '/reports') {
      const url = new URL(location.href);
      url.searchParams.set('report',tab.dataset.reportType);
      history.replaceState(null,'',url);
      renderedRoute = url.pathname + url.search;
    }
    reportPanel = tab.dataset.panel;
    resetCatalogDownload();
    renderSitePage();
    const preview = reportPreviews.find(section => !section.hidden);
    if (!(window.AstrovaishReports && matchMedia('(max-width:767px)').matches)) (preview ?? detailsPanel).scrollIntoView({block:'start'});
  });
}

function renderSitePage() {
  if(location.pathname!=='/reports')window.AstrovaishFamily?.restore();
  consumeAndroidReportLink();
  const url = new URL(location.href);
  const reportId = chatReportId(url);
  if (reportId && url.pathname === '/profile') {
    url.pathname = '/chat';
    history.replaceState(null,'',url);
  }
  const isChat = location.pathname === '/chat';
  const isReportView = location.pathname==='/reports' && url.searchParams.has('view');
  const isReports = !isReportView && (location.pathname === '/reports' || location.hash === '#app-workspace');
  const isPredictions = location.pathname === '/predictions';
  const isProfile = location.pathname === '/profile';
  const isSettings = location.pathname === '/settings';
  const isHome = !appOnboarding && !isChat && !isReports && !isReportView && !isPredictions && !isProfile && !isSettings;
  const leavingReport = !reportId && Boolean(profileReportRequest);
  if (leavingReport) clearReportConversation();
  const route = location.pathname + location.search;
  const routeChanged = route !== renderedRoute;
  if (routeChanged) {
    renderedRoute = route;
    const params = new URLSearchParams(location.search);
    if (isReports) {
      const report = serviceTabs.find(tab => tab.dataset.reportType === params.get('report'));
      const linkedPanel = report?.dataset.panel ?? defaultReportPanel;
      if (reportPanel !== linkedPanel) {
        reportPanel = linkedPanel;
        resetCatalogDownload();
      }
    }
    if (isChat && !reportId) {
      const specialist = params.get('astrologer') || 'meera';
      if (leavingReport && specialist === chatSpecialist) loadAiHistory();
      else selectChatAstrologer(specialist);
      const question = homeChatQuestions.get(params.get('topic'));
      if (question && (!aiQuestion.value.trim() || aiQuestion.value === homeQuestionDraft)) {
        homeQuestionDraft = question;
        aiQuestion.value = question;
        aiQuestion.dispatchEvent(new Event('input'));
      }
    }
  }
  siteHome.hidden = !isHome;
  if (isHome) loadHomePricing(routeChanged);
  if (isHome || isChat) refreshAstrologerRates(routeChanged);
  workspace.hidden = appOnboarding || isHome || isPredictions || isProfile || isSettings || isReportView;
  savedReportPage.render(isReportView,url,currentUser);
  profilePage.hidden = !isProfile;
  chatReportContext.hidden = !reportId;
  chatReportSignIn.hidden = Boolean(currentUser);
  chatReportClose.href = '/chat?' + new URLSearchParams({astrologer:chatSpecialist});
  chatEditBirth.hidden = Boolean(reportId);
  aiMode.closest('label').hidden = Boolean(reportId);
  document.querySelector('#settings-page').hidden = !isSettings;
  if (!isProfile && contactChangeDialog.open) contactChangeDialog.close();
  if (!isProfile && profileRequest) clearProfileDetails();
  document.querySelector('#predictions-page').hidden = !isPredictions;
  reportTabs.hidden = !isReports;
  const selectedReport = serviceTabs.find(tab => tab.dataset.panel === reportPanel)?.dataset.reportType;
  for (const preview of reportPreviews) preview.hidden = !isReports || preview.dataset.previewReport !== selectedReport;
  document.getElementById('report-delivery-details').hidden = !isReports;
  basicReportIntro.hidden = !isReports || reportPanel!==defaultReportPanel;
  workspace.classList.toggle('birth-reports-workspace',isReports);
  reportOrder.hidden = !isReports || isChat;
  const matchingReport = isReports && isMatchingPanel(reportPanel);
  workspace.classList.toggle('matching-report-workspace',matchingReport);
  if (isReports && !isChat) {
    applyReportAvailability();
    if (matchingReport && partnerForm.parentElement.id !== reportPanel) {
      document.getElementById(reportPanel).append(partnerForm);
    }
    loadCatalogPricing(routeChanged);
  }
  document.querySelector('#details-title').textContent = appLanguage.t(matchingReport
    ? 'Person 1 · Birth details' : 'Your birth details');
  workspace.classList.toggle('chat-workspace', isChat);
  document.body.classList.toggle('chat-page', isChat);
  detailsPanel.hidden = isChat && (Boolean(reportId) || !chatBirthDetailsOpen);
  if (isChat && detailsPanel.nextElementSibling === servicesPanel) detailsPanel.before(servicesPanel);
  if (!isChat && servicesPanel.nextElementSibling === detailsPanel) servicesPanel.before(detailsPanel);
  chooseService(isChat ? 'ai-panel' : reportPanel);
  if (!isChat) chatBirthDetailsOpen = false;
  if (isChat) updateChatIdentity();
  if (routeChanged) {
    if (isChat) {
      setChatMenuDefaults();
      if (!wideChat.matches) chatSuggestions.open = false;
    }
    updateChatViewport();
  }
  chatBack.href = reportId ? reportPageHref(reportId) : '/';
  chatBack.setAttribute('aria-label',appLanguage.t(reportId ? 'Back to report' : 'Home'));
  if (isChat && !reportId) {
    setChatBirthDetails(chatBirthDetailsOpen);
    updateChatWelcome();
    loadContextualFollowups();
  }
  workspaceTitle.textContent = appLanguage.t(isChat ? 'AI Astrology Chat' : 'Birth Reports');
  workspaceDescription.textContent = appLanguage.t(isChat
    ? 'Choose an astrologer and ask about your birth chart.'
    : 'Vedic reports based on your birth details.');
  document.title = appOnboarding ? 'Set up Astrovaish' : isHome ? 'Astrovaish · Personal Vedic Astrology' : (isPredictions ? appLanguage.t('Predictions') : isProfile ? appLanguage.t('My profile') : isSettings ? appLanguage.t('Settings') : workspaceTitle.textContent) + ' · Astrovaish';
  document.querySelector('.site-settings').toggleAttribute('data-current', isSettings);
  for (const link of siteLinks) {
    if ((isHome && link.pathname === '/') || (isChat && link.pathname === '/chat') ||
        ((isReports || isReportView) && link.pathname === '/reports') || (isPredictions && link.pathname === '/predictions') ||
        (isProfile && link.pathname === '/profile')) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }
  if (isProfile) {
    openProfile();
    if (routeChanged) focusProfileSection();
  }
  if (reportId) {
    const summarize = url.searchParams.get('summary')==='1';
    if (currentUser && (openedReportId!==reportId || (routeChanged && summarize))) openProfileReport(reportId,{summarize});
    if (!currentUser) chatReportSource.textContent = appLanguage.t('Sign in to open your saved report.');
  }
  if (isReports && routeChanged && new URLSearchParams(location.search).get('edit') === 'birth-details') {
    birthForm.elements.name.focus();
  }
  document.dispatchEvent(new Event('predictions-route'));
}

window.addEventListener('astrovaish-chat-foreground', async () => {
  refreshAstrologerRates(true);
  if (consumeAndroidReportLink()) renderSitePage();
  const user = currentUser;
  await birthProfileLoad;
  if (currentUser && currentUser === user && !savedBirthProfile?.birth && !chatBirthDetailsOpen) {
    beginBirthProfileLoad();
  }
});

function navigateTo(path) {
  if (location.pathname + location.search + location.hash === path) return;
  history.pushState(null, '', path);
  window.scrollTo(0, 0);
  renderSitePage();
  if (location.hash) {
    let anchor;
    try { anchor=document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* Keep the route usable with a malformed fragment. */ }
    if(anchor&&!anchor.closest('[hidden]')){
      anchor.setAttribute('tabindex','-1');
      anchor.focus({preventScroll:true});
      anchor.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.hasAttribute('data-motion-paused')?'instant':'smooth'});
      return;
    }
  }
  if (location.pathname === '/profile' && profileSections.has(new URLSearchParams(location.search).get('section')) && !profileDetails.hidden) return;
  if (location.pathname === '/reports' && new URLSearchParams(location.search).get('edit') === 'birth-details') return;
  const heading = location.pathname === '/predictions' ? document.querySelector('#predictions-title')
    : location.pathname === '/profile' ? document.querySelector('#profile-page-title')
    : location.pathname === '/settings' ? document.querySelector('#settings-title')
    : location.pathname === '/chat' ? chatAstrologerTitle
    : location.pathname === '/reports' && new URLSearchParams(location.search).has('view') ? document.querySelector('#report-view-title')
    : workspace.hidden ? document.querySelector('#home-title') : workspaceTitle;
  heading.focus({preventScroll:true});
}

document.addEventListener('click', event => {
  if (!androidApp || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href]');
  if (!link || link.origin !== location.origin || link.pathname !== '/chat' || !chatReportId(new URL(link.href))) return;
  if (location.pathname === '/chat') return;
  // The installed Android app opens its microphone-enabled Chat WebView for /chat without a query.
  try {
    localStorage.setItem(androidReportLinkKey,JSON.stringify({href:link.pathname+link.search,expires:Date.now()+30_000}));
    event.preventDefault();
    location.assign('/chat');
  } catch { /* Use the report link itself if storage is unavailable. */ }
});
chatReportClose.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateTo(chatReportClose.pathname+chatReportClose.search);
});
chatReportSignIn.addEventListener('click',()=>withVerifiedAccount(renderSitePage));

for (const link of document.querySelectorAll('.site-brand, .site-links a, .site-bottom-nav a, .site-settings, .chat-mobile-site-settings, #chat-back, #settings-profile a, #profile-edit, #site-home a, .prediction-profile-link')) {
  link.addEventListener('click', event => {
    if (androidApp || event.defaultPrevented || link.hasAttribute('download') || link.origin!==location.origin ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.hash && link.pathname===location.pathname && link.search===location.search) return;
    event.preventDefault();
    navigateTo(link.pathname + link.search + link.hash);
  });
}
window.addEventListener('popstate', renderSitePage);
document.addEventListener('astrovaish-display-language', () => {
  renderSitePage();
  if (location.pathname === '/chat') updateAiSuggestion();
  if (currentUser && !profilePage.hidden) renderProfileContact();
});

function aiBubble(role, content, astrologer=activeAstrologer()) {
  const bubble = document.createElement('div');
  bubble.className = `ai-bubble ${role}`;
  const label = document.createElement('strong');
  label.textContent = role === 'assistant' ? localizedAstrologerName(astrologer) : appLanguage.t('You');
  if (role === 'assistant') {
    const avatar = document.createElement('img');
    avatar.className = 'site-chat-avatar';
    avatar.src = astrologer.avatar;
    avatar.alt = '';
    avatar.width = 25;
    avatar.height = 25;
    bubble.append(avatar);
  }
  bubble.append(label);
  const blocks = role === 'assistant' ? content.split(/^##[\t ]+(.+)[\t ]*$/m) : [content];
  const addText = (parent, text) => {
    if (!text.trim()) return;
    const paragraph = document.createElement('p');
    paragraph.textContent = text.trim();
    parent.append(paragraph);
  };
  addText(bubble, blocks[0]);
  for (let index = 1; index < blocks.length; index += 2) {
    const section = document.createElement('section');
    section.className = 'ai-reply-section';
    const heading = document.createElement('h3');
    heading.textContent = blocks[index].trim();
    section.append(heading);
    addText(section, blocks[index+1]);
    bubble.append(section);
  }
  return bubble;
}

const astrologerSuggestionTopics = [
  ['gemstone', /\b(?:gemstones?|diamonds?|red coral|rub(?:y|ies)|sapphires?|emeralds?|pearls?|hessonite|cat.?s eye|which stone)\b|வைரம்|பவளம்|மாணிக்கம்|நீலம்|புஷ்பராகம்|மரகதம்|முத்து|ரத்தின|ரத்தினக்கல்|हीरा|मूंगा|माणिक्य|पुखराज|नीलम|पन्ना|मोती|रत्न/iu],
  ['finance', /\b(?:financ\w*|money|income|wealth|saving\w*|expenses|debt|salary)\b|வருமானம்|பணம்|செலவு|சேமிப்பு|நிதி|धन|पैसे|बचत|आय|वित्त/iu],
  ['peyarchi', /\b(?:rahu|ketu|peyarchi)\b|ராகு|கேது|பெயர்ச்சி|राहु|केतु|गोचर/iu],
  ['property', /\b(?:property|industrial shed|mortgage|rental)\b|சொத்து|வாடகை|संपत्ति|किराया/iu],
  ['family', /\b(?:family|household)\b|குடும்ப|परिवार|पारिवारिक/iu],
  ['relationships', /\b(?:love|relationships?|marri\w*|spouse|partner|divorc\w*|wife|husband)\b|திருமண|காதல்|உறவு|துணை|மனைவி|கணவர்|शादी|रिश्त|विवाह|प्रेम/iu],
  ['work', /\b(?:work|business|career|job|promotion|financ\w*|money|income|wealth|expenses)\b|வேலை|தொழில்|வருமானம்|பணம்|செலவு|नौकरी|करियर|व्यापार|धन|पैसे/iu]
];

const astrologerQuestions = {
  en: {
    starter: ['What does my current Dasha suggest I should focus on?'],
    general: ['Can you explain your last answer in simpler terms?', 'What is one practical next step for this situation?'],
    work: ['What should I focus on to make progress at work over the next few months?', 'Where should I be careful with expenses or new commitments?'],
    property: ['What changes for this property decision in my next Dasha phase?', 'What should I check before moving ahead with this property decision?'],
    family: ['What changes for my family relationships in my next Dasha phase?', 'What could I do now to ease these tensions at home?'],
    relationships: ['What relationship pattern should I pay attention to right now?', 'What would help me build more trust in a relationship?'],
    peyarchi: ['How might the Rahu–Ketu shift affect my work and home life?', 'What should I pay attention to in the first few months after the Rahu–Ketu shift?']
  },
  ta: {
    starter: ['இப்போது நடக்கும் தசையில் நான் எதில் கவனம் செலுத்த வேண்டும்?'],
    general: ['உங்கள் பதிலை இன்னும் எளிமையாக விளக்க முடியுமா?', 'இந்தச் சூழலில் நான் அடுத்து என்ன செய்யலாம்?'],
    work: ['அடுத்த சில மாதங்களில் வேலையில் முன்னேற எதில் கவனம் செலுத்தலாம்?', 'செலவுகள் அல்லது புதிய பொறுப்புகளில் எதில் கவனமாக இருக்க வேண்டும்?'],
    property: ['அடுத்த தசைக் கட்டத்தில் இந்தச் சொத்து வாங்குவது குறித்து என்ன மாறலாம்?', 'இந்தச் சொத்தை வாங்குவதற்கு முன் எதைச் சரிபார்க்க வேண்டும்?'],
    family: ['அடுத்த தசைக் கட்டத்தில் என் குடும்ப உறவுகளில் என்ன மாறலாம்?', 'வீட்டில் இந்தப் பதற்றத்தைக் குறைக்க இப்போது என்ன செய்யலாம்?'],
    relationships: ['உறவுகளில் இப்போது எந்த விஷயத்தைக் கவனிக்க வேண்டும்?', 'உறவில் நம்பிக்கையை வளர்க்க என்ன செய்யலாம்?'],
    peyarchi: ['ராகு–கேது பெயர்ச்சி என் வேலை மற்றும் குடும்ப வாழ்க்கையை எப்படிப் பாதிக்கலாம்?', 'ராகு–கேது பெயர்ச்சிக்குப் பிந்தைய முதல் சில மாதங்களில் எதில் கவனம் செலுத்த வேண்டும்?']
  },
  hi: {
    starter: ['मेरी वर्तमान दशा के अनुसार मुझे किस बात पर ध्यान देना चाहिए?'],
    general: ['क्या आप अपना पिछला जवाब सरल शब्दों में समझा सकते हैं?', 'इस स्थिति में मैं अगला कौन-सा कदम उठा सकता हूँ?'],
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

const aiFollowups = document.querySelector('#ai-followups');
const chatSuggestions = document.querySelector('#chat-suggestions');
const chatTranscript = document.querySelector('.chat-transcript');
let keepLatestOnResize = true;
function rememberChatScroll() {
  keepLatestOnResize = chatAtLatest();
}
chatTranscript.addEventListener('scroll',rememberChatScroll);
new ResizeObserver(()=>{
  if (keepLatestOnResize && document.activeElement===aiQuestion) scrollChatToLatest();
}).observe(chatTranscript);
chatSuggestions.addEventListener('toggle',()=>{
  if (chatSuggestions.open && !wideChat.matches && !chatSuggestions.hidden) {
    chatSuggestions.scrollIntoView({block:'nearest'});
  }
});
chatSuggestions.open = wideChat.matches;
wideChat.addEventListener('change',()=>{ chatSuggestions.open=wideChat.matches; });
const specialistStarters = {
  arjun:['What career or business opportunity should I focus on now?', 'இப்போது வேலை அல்லது தொழிலில் எதில் கவனம் செலுத்தலாம்?', 'अभी करियर या व्यवसाय में किस अवसर पर ध्यान दूँ?'],
  lakshmi:['What does my chart suggest about income and savings?', 'என் வருமானம், சேமிப்பு பற்றி ஜாதகம் என்ன சொல்கிறது?', 'आय और बचत के बारे में मेरी कुंडली क्या बताती है?'],
  ananya:['What should I focus on in my family relationships?', 'குடும்ப உறவுகளில் எதில் கவனம் செலுத்தலாம்?', 'पारिवारिक रिश्तों में मुझे किस बात पर ध्यान देना चाहिए?'],
  rishi:['What changes when my next Bhukti starts?', 'அடுத்த புத்தி தொடங்கும்போது என்ன மாறும்?', 'मेरी अगली अंतर्दशा शुरू होने पर क्या बदलेगा?']
};
let aiFollowupRequest = null;
let aiFollowupResult = null;
const followupStones = [
  [/\bdiamonds?\b|வைரம்|हीरा/giu, ['diamond','வைரம்','हीरा']],
  [/\b(?:red )?coral\b|பவளம்|मूंगा/giu, ['red coral','சிவப்புப் பவளம்','लाल मूंगा']],
  [/\brub(?:y|ies)\b|மாணிக்கம்|माणिक्य/giu, ['ruby','மாணிக்கம்','माणिक्य']],
  [/\byellow sapphire\b|புஷ்பராகம்|पुखराज/giu, ['yellow sapphire','புஷ்பராகம்','पुखराज']],
  [/\bblue sapphire\b|நீலம்|नीलम/giu, ['blue sapphire','நீலக்கல்','नीलम']],
  [/\bemeralds?\b|மரகதம்|पन्ना/giu, ['emerald','மரகதம்','पन्ना']],
  [/\bpearls?\b|முத்து|मोती/giu, ['pearl','முத்து','मोती']]
];

function contextualFollowups(topic, language, question, reply) {
  if (topic === 'gemstone') {
    const languageIndex = {en:0,ta:1,hi:2}[language];
    const namesIn = text => followupStones.flatMap(([pattern, names]) =>
      [...text.matchAll(pattern)].map(match => ({name:names[languageIndex], index:match.index})))
      .sort((a,b) => a.index - b.index).map(({name}) => name);
    const focus = namesIn(question).at(-1) || namesIn(reply)[0] ||
      {en:'this gemstone',ta:'இந்த ரத்தினம்',hi:'यह रत्न'}[language];
    const alternative = [...new Set([...namesIn(reply), ...namesIn(question)])].find(name => name !== focus);
    const venus = /\bVenus\b|சுக்கிரன்|சுக்கிர|शुक्र/iu.test(reply);
    if (language === 'ta') return [
      alternative ? `${focus} மற்றும் ${alternative} குறித்து என் ஜாதகம் என்ன சொல்கிறது?` : `${focus} என் ஜாதகத்திற்குப் பொருந்துமா?`,
      `${focus} அணிந்தால் எந்த உலோகத்தில் பதிக்கலாம்?`,
      venus ? 'என் ஜாதகத்தில் சுக்கிரனின் நிலை இந்த ரத்தினத் தேர்வை எப்படிப் பாதிக்கிறது?' : 'என் ஜாதகத்தில் எந்தக் கிரகத்தை வைத்து இந்த ரத்தினத்தை மதிப்பிடுகிறீர்கள்?'
    ];
    if (language === 'hi') return [
      alternative ? `मेरी कुंडली के अनुसार ${focus} और ${alternative} में क्या अंतर है?` : `${focus} मेरी कुंडली के लिए कैसा है?`,
      `अगर मैं ${focus} पहनूँ, तो किस धातु में जड़वाऊँ?`,
      venus ? 'मेरी कुंडली में शुक्र की स्थिति इस रत्न के चुनाव पर कैसे असर डालती है?' : 'इस रत्न का आकलन मेरी कुंडली के किस ग्रह से होता है?'
    ];
    return [
      alternative ? `How do ${focus} and ${alternative} compare for my chart?` : `What should I consider if I already wear ${focus}?`,
      `If I wear ${focus}, does the choice of metal matter?`,
      venus ? 'How does Venus in my chart affect this gemstone recommendation?' : 'Which planet in my chart matters most for this gemstone?'
    ];
  }

  if (topic === 'finance') {
    const year = question.match(/(?<!\d)20\d{2}(?!\d)/u)?.[0];
    if (language === 'ta') return [
      year ? `${year}ஆம் ஆண்டில் சேமிப்புக்கு எந்த மாதங்களில் கவனம் செலுத்தலாம்?` : 'அடுத்த சில மாதங்களில் சேமிப்பை எப்படித் திட்டமிடலாம்?',
      'பெரிய செலவுகளைத் திட்டமிடும்போது எதைக் கவனிக்கலாம்?',
      'வருமானம், சேமிப்பு பற்றி என் ஜாதகத்தின் எந்த அமைப்புகள் பேசுகின்றன?'
    ];
    if (language === 'hi') return [
      year ? `${year} में बचत पर ध्यान देने के लिए कौन-से महीने अहम हैं?` : 'अगले कुछ महीनों में मैं अपनी बचत की योजना कैसे बनाऊँ?',
      'बड़े खर्चों की योजना बनाते समय किस बात पर ध्यान दूँ?',
      'मेरी कुंडली में आय और बचत किन भावों से जुड़ी हैं?'
    ];
    return [
      year ? `Which months in ${year} should I focus on saving?` : 'What should I focus on to build savings over the next few months?',
      'What should I consider before making a large financial commitment?',
      'Which houses in my chart relate to income and savings?'
    ];
  }
  return null;
}

const chartFollowup = {
  en: 'Which part of my birth chart points to this?',
  ta: 'என் பிறப்பு ஜாதகத்தில் எந்த அமைப்பு இதைக் குறிக்கிறது?',
  hi: 'मेरी जन्म कुंडली का कौन-सा योग इस ओर संकेत करता है?',
  ml: 'എന്റെ ജാതകത്തിലെ ഏത് സ്ഥാനമാണ് ഇത് സൂചിപ്പിക്കുന്നത്?',
  te: 'నా జాతకంలో ఏ స్థానం దీన్ని సూచిస్తోంది?'
};
const regionalStarterQuestions = {
  ml: {
    meera:'ഇപ്പോഴത്തെ ദശയിൽ എന്തിലാണ് ശ്രദ്ധിക്കേണ്ടത്?',
    arjun:'ഇപ്പോൾ ജോലിയിലോ ബിസിനസിലോ ഏത് അവസരത്തിലാണ് ശ്രദ്ധിക്കേണ്ടത്?',
    lakshmi:'വരുമാനവും സമ്പാദ്യവും സംബന്ധിച്ച് എന്റെ ജാതകം എന്താണ് പറയുന്നത്?',
    ananya:'കുടുംബബന്ധങ്ങളിൽ എന്തിലാണ് ശ്രദ്ധിക്കേണ്ടത്?',
    rishi:'എന്റെ അടുത്ത അന്തർദശ തുടങ്ങുമ്പോൾ എന്ത് മാറും?'
  },
  te: {
    meera:'ప్రస్తుత దశలో దేనిపై దృష్టి పెట్టాలి?',
    arjun:'ఇప్పుడు ఉద్యోగంలో లేదా వ్యాపారంలో ఏ అవకాశంపై దృష్టి పెట్టాలి?',
    lakshmi:'ఆదాయం, పొదుపు గురించి నా జాతకం ఏం చెబుతోంది?',
    ananya:'కుటుంబ సంబంధాల్లో దేనిపై దృష్టి పెట్టాలి?',
    rishi:'నా తదుపరి అంతర్దశ మొదలైనప్పుడు ఏం మారుతుంది?'
  }
};
const generalQuestionHooks = {
  en:['What is the most useful next step for me?', 'Which upcoming date should I review this again?', 'What should I watch before deciding?'],
  ta:['எனக்கு அடுத்த பயனுள்ள படி என்ன?', 'அடுத்து எந்தத் தேதியில் இதை மீண்டும் பார்க்கலாம்?', 'முடிவு எடுப்பதற்கு முன் எதைக் கவனிக்க வேண்டும்?'],
  hi:['मेरे लिए अगला उपयोगी कदम क्या है?', 'मुझे किस आने वाली तारीख पर इसे फिर देखना चाहिए?', 'निर्णय लेने से पहले मुझे क्या देखना चाहिए?'],
  ml:['എനിക്ക് അടുത്തതായി ചെയ്യാവുന്ന പ്രയോജനകരമായ കാര്യം എന്താണ്?', 'വരാനിരിക്കുന്ന ഏത് തീയതിയിൽ ഇത് വീണ്ടും പരിശോധിക്കണം?', 'തീരുമാനത്തിന് മുമ്പ് ഞാൻ എന്താണ് ശ്രദ്ധിക്കേണ്ടത്?'],
  te:['నేను తర్వాత తీసుకోవాల్సిన ఉపయోగకరమైన అడుగు ఏమిటి?', 'రాబోయే ఏ తేదీన దీన్ని మళ్లీ పరిశీలించాలి?', 'నిర్ణయం తీసుకునే ముందు నేను ఏమి గమనించాలి?']
};
const openingQuestions = {
  en:['What are my strengths according to my birth chart?', 'What should I focus on in the next few months?'],
  ta:['என் பிறப்பு ஜாதகத்தின்படி என் பலங்கள் என்ன?', 'அடுத்த சில மாதங்களில் நான் எதில் கவனம் செலுத்தலாம்?'],
  hi:['मेरी जन्म कुंडली के अनुसार मेरी खूबियाँ क्या हैं?', 'अगले कुछ महीनों में मुझे किस बात पर ध्यान देना चाहिए?'],
  ml:['എന്റെ ജനന ജാതകം അനുസരിച്ച് എന്റെ ശക്തികൾ എന്തൊക്കെയാണ്?', 'അടുത്ത കുറച്ച് മാസങ്ങളിൽ എന്തിലാണ് ശ്രദ്ധിക്കേണ്ടത്?'],
  te:['నా జన్మ జాతకం ప్రకారం నా బలాలు ఏమిటి?', 'రాబోయే కొన్ని నెలల్లో దేనిపై దృష్టి పెట్టాలి?']
};

function updateAiSuggestion() {
  if (chatReportId()) {
    const prompts = activeProfileReport ? ['What are the key findings?','Which dates should I pay attention to?',
      'What should I focus on first?','Summarize this report'] : [];
    aiFollowups.replaceChildren(...prompts.map(prompt => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = appLanguage.t(prompt);
      button.addEventListener('click', () => {
        if (aiSend.disabled) return;
        aiQuestion.value = button.textContent;
        updateAiFollowupVisibility();
        aiQuestion.focus();
      });
      return button;
    }));
    updateAiFollowupVisibility();
    return;
  }
  const language = aiLanguage.value !== 'auto' ? aiLanguage.value
    : /\p{Script=Tamil}/u.test(aiLastAnsweredQuestion) ? 'ta'
      : /\p{Script=Devanagari}/u.test(aiLastAnsweredQuestion) ? 'hi'
        : /\p{Script=Malayalam}/u.test(aiLastAnsweredQuestion) ? 'ml'
          : /\p{Script=Telugu}/u.test(aiLastAnsweredQuestion) ? 'te' : aiLastAnsweredQuestion ? 'en' : appLanguage.current;
  const topic = aiLastSuggestionTopic;
  const generated = aiFollowupResult?.key === aiFollowupKey(language) ? aiFollowupResult.questions : [];
  const regional = regionalStarterQuestions[language];
  let questions;
  if (generated.length) {
    questions = generated;
  } else if (aiMode.value === 'general') {
    questions = generalQuestionHooks[language] ?? generalQuestionHooks.en;
  } else if (regional) {
    questions = [topic === 'starter' ? regional[chatSpecialist] : chartFollowup[language]];
  } else {
    const contextual = contextualFollowups(topic,language,aiLastAnsweredQuestion,aiLastReply);
    const starter = topic === 'starter' ? specialistStarters[chatSpecialist]?.[{en:0,ta:1,hi:2}[language]] : null;
    const defaults = astrologerQuestions[language] ?? astrologerQuestions.en;
    questions = contextual ?? (starter ? [starter] : [...(defaults[topic] ?? defaults.general)]);
    if (!contextual && topic !== 'starter') questions.push(chartFollowup[language] ?? chartFollowup.en);
  }
  if (topic==='starter' && aiMode.value!=='general') questions = [...questions,...openingQuestions[language]];
  const rows = [...new Set(questions)].filter(question => question !== aiLastAnsweredQuestion).map(question => {
    const button = document.createElement('button');
    button.type = 'button';
    button.lang = language;
    button.textContent = question;
    button.addEventListener('click', () => {
      if (aiSend.disabled || aiQuestion.value.trim()) return;
      sendAiQuestion(question);
    });
    return button;
  });
  aiQuestion.lang = language;
  aiFollowups.replaceChildren(...rows);
  updateAiFollowupVisibility();
}

function updateAiFollowupVisibility() {
  aiFollowups.hidden = aiSend.disabled || Boolean(aiQuestion.value.trim()) || !aiFollowups.childElementCount;
  chatSuggestions.hidden = aiFollowups.hidden;
  if (chatSuggestions.hidden && !wideChat.matches) chatSuggestions.open = false;
  else if (!chatSuggestions.hidden && aiLastSuggestionTopic==='starter' && !currentUser) chatSuggestions.open = true;
}

aiQuestion.addEventListener('input', updateAiFollowupVisibility);
function aiFollowupKey(language) {
  return JSON.stringify([currentUser?.id, chatSpecialist, language, aiMode.value, aiLastAnsweredQuestion, aiLastReply]);
}

function loadContextualFollowups() {
  if (location.pathname !== '/chat' || chatReportId() || !currentUser || !aiLastAnsweredQuestion || !aiLastReply) return;
  const language = aiQuestion.lang;
  const key = aiFollowupKey(language);
  if (aiFollowupResult?.key === key || aiFollowupRequest?.key === key) return;
  aiFollowupRequest?.controller.abort();
  const controller = new AbortController();
  aiFollowupRequest = { key, controller };
  requestJson('/api/ai-chat/followups?' + new URLSearchParams({language,specialist:chatSpecialist,mode:aiMode.value}), {signal:controller.signal})
    .then(result => {
      if (aiFollowupKey(aiQuestion.lang) !== key || result.question !== aiLastAnsweredQuestion ||
          !Array.isArray(result.questions) || !result.questions.length) return;
      aiFollowupResult = { key, questions:result.questions };
      updateAiSuggestion();
    })
    .catch(() => {})
    .finally(() => {
      if (aiFollowupRequest?.controller === controller) aiFollowupRequest = null;
    });
}

aiLanguage.addEventListener('change', () => {
  updateAiSuggestion();
  loadContextualFollowups();
});
aiMode.addEventListener('change', () => {
  aiFollowupResult = null;
  updateAiSuggestion();
  loadContextualFollowups();
});
updateAiSuggestion();

function appendAiMessage(item) {
  const bubble = aiBubble(item.role, item.content);
  if (item.role === 'assistant') bubble.append(reportReplyButton(chatSpecialist, item.content, aiLanguage.value));
  aiChatLog.append(bubble);
}

function chatAtLatest() {
  return chatTranscript.scrollHeight - chatTranscript.scrollTop - chatTranscript.clientHeight < 80;
}

function scrollChatToLatest() {
  if (location.pathname !== '/chat' || aiChatLog.closest('[hidden]')) return;
  chatTranscript.scrollTop = chatTranscript.scrollHeight;
}

function showAiTyping() {
  const bubble = document.createElement('div');
  bubble.className = 'ai-bubble ai-typing';
  bubble.setAttribute('role', 'status');
  const label = document.createElement('span');
  label.className = 'ai-typing-label';
  label.textContent = activeAstrologer().name + ' is preparing a reply.';
  bubble.append(label);
  for (let dot = 0; dot < 3; dot++) {
    const indicator = document.createElement('span');
    indicator.className = 'ai-typing-dot';
    indicator.setAttribute('aria-hidden', 'true');
    bubble.append(indicator);
  }
  aiChatLog.append(bubble);
  scrollChatToLatest();
  return bubble;
}

function chatWelcomeText() {
  if (activeProfileReport) return appLanguage.t('I have your report open. Ask me to summarize it or explain a finding.');
  if (!currentUser) return appLanguage.t('Ask what you’d like to understand about your birth chart.');
  if (savedBirthProfile?.birth) return appLanguage.t('Your saved birth chart is ready. What would you like to explore?');
  if (savedBirthProfile === null) return appLanguage.t('Add your birth details to ask about your chart.');
  return appLanguage.t('What would you like to explore about your birth chart?');
}

function updateChatWelcome() {
  const welcome = aiChatLog.querySelector('[data-chat-welcome] p');
  if (welcome) welcome.textContent = chatWelcomeText();
}

function renderAiHistory(messages) {
  aiChatLog.replaceChildren();
  const lastReplyIndex = messages.findLastIndex(item => item.role === 'assistant');
  const answered = messages.slice(0, Math.max(0, lastReplyIndex)).filter(item => item.role === 'user');
  aiLastAnsweredQuestion = answered.at(-1)?.content || '';
  aiLastReply = messages[lastReplyIndex]?.content || '';
  aiLastSuggestionTopic = answered.reduce((topic, item) => suggestionTopic(item.content, topic), 'starter');
  if (messages.length) {
    messages.forEach(appendAiMessage);
  } else {
    const welcome = aiBubble('assistant', chatWelcomeText());
    welcome.dataset.chatWelcome = '';
    aiChatLog.append(welcome);
  }
  updateAiSuggestion();
  if (messages.length) scrollChatToLatest();
  loadContextualFollowups();
}

async function loadAiHistory(render = true) {
  const specialist = chatSpecialist;
  const user = currentUser;
  const thread = activeAiThread();
  if (chatReportId()) return thread;
  if (render) renderAiHistory(thread.messages);
  if (!currentUser || thread.loaded || thread.messages.length) return thread;
  if (!thread.request) {
    thread.request = requestJson('/api/ai-chat/history?specialist=' + specialist)
      .then(result => {
        if (currentUser !== user) return;
        thread.messages = result.messages || [];
        thread.loaded = true;
      })
      .catch(() => {})
      .finally(() => { thread.request = null; });
  }
  await thread.request;
  if (render && currentUser === user && chatSpecialist === specialist && !chatReportId() && !aiSend.disabled) {
    renderAiHistory(thread.messages);
  }
  return thread;
}

function selectChatAstrologer(specialist,{loadHistory=true}={}) {
  if (aiSend.disabled || chatSpecialist === specialist || !chatAstrologers.has(specialist)) return;
  document.dispatchEvent(new Event('astrovaish-astrologer-change'));
  chatSpecialist = specialist;
  updateChatIdentity();
  for (const option of astrologerButtons) option.setAttribute('aria-pressed', String(option.dataset.astrologer === specialist));
  aiQuestion.value = '';
  homeQuestionDraft = '';
  aiFollowupRequest?.controller.abort();
  aiFollowupResult = null;
  message(aiMessage);
  document.dispatchEvent(new Event('astrovaish-astrologer-selected'));
  if (loadHistory) loadAiHistory();
}

for (const button of astrologerButtons) {
  button.addEventListener('click', () => {
    const specialist = button.dataset.astrologer;
    if (!wideChat.matches && !aiSend.disabled) {
      setMobileChatMenu(false);
      chatAstrologerTitle.focus({preventScroll:true});
    }
    if (chatReportId()) {
      if (!aiSend.disabled && specialist!==chatSpecialist) navigateTo('/chat?'+new URLSearchParams({astrologer:specialist}));
      return;
    }
    selectChatAstrologer(specialist);
    if (chatSpecialist !== specialist) return;
    const url = new URL(location.href);
    url.searchParams.set('astrologer', specialist);
    history.replaceState(null, '', url);
    renderedRoute = url.pathname + url.search;
  });
}

async function askAstrologer(details, question, language, voice, signal, deferReply, reportId=null) {
  const user = currentUser;
  const specialist = chatSpecialist;
  const inConversation = () => currentUser === user && chatSpecialist === specialist &&
    chatReportId() === reportId && !signal?.aborted;
  aiSend.disabled = true;
  aiLanguage.disabled = true;
  aiMode.disabled = true;
  let typing;
  let stopCheckingWallet;
  try {
    const hadHistory = activeAiThread().loaded;
    const thread = await loadAiHistory(false);
    if (!inConversation()) return;
    if (!hadHistory && thread.loaded) renderAiHistory(thread.messages);
    aiChatLog.querySelector('[data-chat-welcome]')?.remove();
    const entry = { role:'user', content:question };
    const useTrial = !voice && !reportId && await websiteWallet.canUseTrial();
    if (!inConversation()) return;
    if (!voice && !useTrial && !await websiteWallet.authorizeChat(specialist)) return;
    if (!inConversation()) return;
    const showUserAfterReply = voice || websiteWallet.isActive();
    if (!showUserAfterReply) {
      thread.messages.push(entry);
      appendAiMessage(entry);
    }
    typing = showAiTyping();
    if (!reportId && !voice && details !== savedBirthProfile) await saveActiveProfile(details);
    if (!inConversation()) return;
    const endpoint = reportId ? `/api/birth-reports/${reportId}/chat` : '/api/ai-chat';
    const payload = reportId ? {question,language,voice} : {
      birth:details.birth,gender:details.gender,question,specialist,language,voice,mode:aiMode.value
    };
    if (!voice && !useTrial) stopCheckingWallet = websiteWallet.watchChatMeter();
    const result = await requestJson(endpoint, {
      method:'POST', headers:{'Content-Type':'application/json',...(useTrial
        ? {'X-Astrovaish-Chat-Trial':'true'} : websiteWallet.sessionHeaders(voice))},
      signal,
      body:JSON.stringify(payload)
    });
    if (!inConversation()) return;
    if (typeof result?.reply !== 'string' || !result.reply.trim()) throw new Error(activeAstrologer().name + ' could not prepare a reply.');
    typing.remove();
    if (!voice && !useTrial) websiteWallet.noteChatSuccess();
    if (showUserAfterReply) {
      const followQuestion = chatAtLatest();
      thread.messages.push(entry);
      appendAiMessage(entry);
      if (followQuestion) scrollChatToLatest();
    }
    if (aiQuestion.value.trim() === question) aiQuestion.value = '';
    let shown = false;
    const showReply = () => {
      if (shown || currentUser !== user) return;
      shown = true;
      const answer = {role:'assistant',content:result.reply};
      thread.messages.push(answer);
      if (chatSpecialist !== specialist || chatReportId() !== reportId) return;
      const followReply = chatAtLatest();
      appendAiMessage(answer);
      message(aiMessage,'Answer ready.','success');
      aiLastAnsweredQuestion = question;
      aiLastReply = result.reply;
      aiLastSuggestionTopic = suggestionTopic(question,aiLastSuggestionTopic);
      updateAiSuggestion();
      loadContextualFollowups();
      if (followReply) requestAnimationFrame(scrollChatToLatest);
    };
    if (deferReply) deferReply(showReply);
    else showReply();
    return result.reply;
  } catch (error) {
    if (voice) throw error;
    if (websiteWallet.isActive() && [402,409].includes(error.status)) websiteWallet.forgetChat();
    if (inConversation()) message(aiMessage, error.message, 'error');
  } finally {
    stopCheckingWallet?.();
    typing?.remove();
    aiSend.disabled = false;
    aiLanguage.disabled = false;
    aiMode.disabled = false;
  }
}

aiChatForm.addEventListener('submit', event => {
  event.preventDefault();
  sendAiQuestion(aiQuestion.value.trim());
});

async function sendAiQuestion(question, language = aiLanguage.value, voice = false, signal, deferReply) {
  if (aiSend.disabled || !question) return;
  const specialist = chatSpecialist;
  const reportId = chatReportId();
  if (!voice) document.dispatchEvent(new Event('meera-typed-turn'));
  return withVerifiedAccount(async () => {
    if (specialist !== chatSpecialist || reportId !== chatReportId() || aiSend.disabled) return;
    aiSend.disabled = true;
    aiLanguage.disabled = true;
    astrologerPicker.disabled = true;
    updateAiFollowupVisibility();
    try {
      if (reportId) {
        if (activeProfileReport?.id !== reportId) throw new Error(appLanguage.t('Saved report unavailable.'));
        const reportSignal = profileReportRequest.signal;
        message(aiMessage,appLanguage.t('Reading your report…'));
        return await askAstrologer(null,question,language==='auto' ? activeProfileReport.language : language,voice,
          signal ? AbortSignal.any([signal,reportSignal]) : reportSignal,deferReply,reportId);
      }
      message(aiMessage, 'Checking your birth details…');
      await birthProfileLoad;
      if (signal?.aborted) return;
      if (!savedBirthProfile?.birth && !birthForm.checkValidity()) await beginBirthProfileLoad();
      if (signal?.aborted) return;
      const saved = savedBirthProfile?.birth && !chatBirthDetailsOpen ? savedBirthProfile : null;
      if (!saved && !birthForm.checkValidity()) {
        if (savedBirthProfile === undefined) throw new Error('Your saved birth details couldn’t be loaded. Please try again.');
        setChatBirthDetails(true);
        const missingBirth = 'Add your birth details to ask ' + activeAstrologer().name + ' about your chart.';
        message(aiMessage, missingBirth);
        if (!aiQuestion.value.trim()) aiQuestion.value = question;
        birthForm.reportValidity();
        if (voice) throw new Error(missingBirth);
        return;
      }
      const details = saved || await birthPayload();
      message(aiMessage);
      return await askAstrologer(details, question, language, voice, signal, deferReply);
    } catch (error) {
      if (voice) throw error;
      message(aiMessage, error.message, 'error');
    }
    finally {
      aiSend.disabled = false;
      aiLanguage.disabled = false;
      astrologerPicker.disabled = false;
      updateAiFollowupVisibility();
    }
  });
}

async function downloadResponse(response, filename) {
  if (!response.ok) { const data=await response.json().catch(()=>({})); throw new Error(data.error||'The report could not be downloaded.'); }
  const disposition=response.headers.get('Content-Disposition') ?? '';
  const encodedName=disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const downloadName=encodedName ? decodeURIComponent(encodedName) : disposition.match(/filename="([^"]+)"/i)?.[1] || filename;
  const blob=await response.blob(); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download=downloadName; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
}

const catalogGenerate = document.querySelector('#catalog-generate');
const catalogWebsiteCheckout = document.querySelector('#catalog-website-checkout');
const catalogReportOptions = document.querySelector('#catalog-report-options');
const catalogDownload = document.querySelector('#catalog-download');
const catalogReportSummary = document.querySelector('#catalog-report-summary');
const catalogReportChat = document.querySelector('#catalog-report-chat');
const catalogReportView = document.querySelector('#catalog-report-view');
const catalogReportUpgrade = document.querySelector('#catalog-report-upgrade');
const catalogStatus = document.querySelector('#catalog-status');
const partnerForm = document.querySelector('#partner-birth');
const partnerPlace = partnerForm.elements.place;
const partnerOptions = document.querySelector('#partner-place-options');
const partnerStatus = document.querySelector('[data-partner-place-status]');
const homePriceLabels = [...document.querySelectorAll('[data-home-report-price]')];
let homePrices;
let homePriceRequest;
let currentPrices;
let priceRequest;
let pendingReport;
let razorpayScript;
let partnerMatches = [];
let partnerTimer;
let partnerRequest;

function applyReportAvailability() {
  const hasChart = reportPanel !== 'basic-matching-panel';
  catalogChartLayout.closest('label').hidden = !hasChart;
  document.getElementById('report-chart-hint').hidden = !hasChart;
  const annual = reportPanel === 'horoscope-2027-panel';
  const selected = serviceTabs.find(card=>card.dataset.panel === reportPanel)?.dataset.reportType;
  const offer = currentPrices?.[selected];
  const languages = offer?.languages ?? ['en','ta','hi','ml','te'];
  const supportedLanguages = document.getElementById('report-supported-languages');
  const displayNames = new Intl.DisplayNames(appLanguage.current,{type:'language'});
  supportedLanguages.textContent = offer?.languages?.length ? appLanguage.t('Available PDF languages: {languages}',{
    languages:new Intl.ListFormat(appLanguage.current).format(offer.languages.map(language=>displayNames.of(language)))
  }) : '';
  supportedLanguages.hidden = !supportedLanguages.textContent;
  const preferredLanguage = accountPreferences?.language;
  const preferredWasDisabled = Array.from(catalogLanguage.options)
    .some(option => option.value === preferredLanguage && option.disabled);
  for (const option of catalogLanguage.options) {
    option.hidden = option.disabled = !languages.includes(option.value);
  }
  if (!languages.includes(catalogLanguage.value) ||
      (preferredWasDisabled && catalogLanguage.value === 'en' && languages.includes(preferredLanguage))) {
    catalogLanguage.value = languages.includes(preferredLanguage) ? preferredLanguage : 'en';
  }
  const unavailable = annual && offer?.available === false;
  document.querySelector('#annual-report-status').hidden = !unavailable;
  const doshas = reportPanel === 'doshas-remedies-panel' &&
    currentPrices?.['doshas-remedies']?.available === false;
  document.querySelector('#dosha-report-status').hidden = !doshas;
  if (unavailable || doshas) reportOrder.hidden = true;
}

function showReportPrice(element, offer) {
  element.replaceChildren();
  element.hidden = !offer?.label;
  if (!offer?.label) return;
  if (offer.originalLabel) {
    const original = document.createElement('del');
    original.textContent = offer.originalLabel;
    original.setAttribute('aria-label',`Original price ${offer.originalLabel}`);
    element.append(original,' ');
  }
  const payable = document.createElement('strong');
  payable.textContent = appLanguage.t(offer.label);
  if (offer.originalLabel) payable.setAttribute('aria-label',`Offer price ${offer.label}`);
  element.append(payable);
}

function updateSelectedReportPrice() {
  const selected = serviceTabs.find(card=>card.dataset.panel === reportPanel)?.dataset.reportType;
  const offer = currentPrices?.[selected];
  showReportPrice(document.getElementById('selected-report-price'),offer);
  const paid = offer?.requiresPayment || offer?.amount > 0 || ['vedic-life','matching'].includes(selected);
  const unavailable = offer?.available === false;
  const websiteCheckoutOnly = offer?.websiteCheckoutOnly === true;
  catalogWebsiteCheckout.hidden = !websiteCheckoutOnly;
  catalogReportOptions.hidden = websiteCheckoutOnly;
  const action = unavailable ? 'Temporarily unavailable' : offer?.testCheckout ? 'Test checkout'
    : offer?.liveCheckout ? 'Pay and generate' : paid ? 'Checkout unavailable' : 'Generate report';
  catalogGenerate.textContent = appLanguage.t(action);
  if (unavailable || (paid && !offer?.testCheckout && !offer?.liveCheckout)) catalogGenerate.setAttribute('aria-disabled','true');
  else catalogGenerate.removeAttribute('aria-disabled');
  document.dispatchEvent(new Event('astrovaish-report-selection'));
}

function loadHomePricing(refresh) {
  if (homePrices) {
    for (const label of homePriceLabels) showReportPrice(label,homePrices[label.dataset.homeReportPrice]);
  }
  if (homePriceRequest || (!refresh && homePrices)) return;
  homePriceRequest = requestJson('/api/report-catalog?public=1').then(prices => {
    homePrices = prices;
    document.dispatchEvent(new CustomEvent('astrovaish-prices',{detail:prices}));
    for (const label of homePriceLabels) showReportPrice(label,prices[label.dataset.homeReportPrice]);
  }).catch(()=>{}).finally(()=>{ homePriceRequest = null; });
}

function loadCatalogPricing(refresh) {
  updateSelectedReportPrice();
  if (priceRequest) return priceRequest;
  if (!refresh && currentPrices) return;
  const owner = currentUser;
  return priceRequest = requestJson('/api/report-catalog').then(result => {
    if (currentUser !== owner) return;
    currentPrices = result;
    document.dispatchEvent(new CustomEvent('astrovaish-prices',{detail:result}));
    for (const card of serviceTabs) {
      showReportPrice(card.querySelector('[data-report-price]'),result[card.dataset.reportType]);
    }
    applyReportAvailability();
    updateSelectedReportPrice();
  }).catch(() => {}).finally(() => {
    priceRequest = null;
    if (currentUser !== owner && location.pathname === '/reports') return loadCatalogPricing(true);
  });
}

function resetCatalogDownload() {
  for (const action of [catalogDownload,catalogReportSummary,catalogReportChat,catalogReportView,catalogReportUpgrade]) {
    action.hidden = true;
    action.removeAttribute('href');
  }
  message(catalogStatus);
}

catalogReportUpgrade.addEventListener('click',event=>{
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateTo(catalogReportUpgrade.pathname+catalogReportUpgrade.search);
});

catalogLanguage.addEventListener('change', resetCatalogDownload);
catalogChartLayout.addEventListener('change', resetCatalogDownload);
birthForm.addEventListener('input', resetCatalogDownload);
partnerForm.addEventListener('input', resetCatalogDownload);

partnerPlace.addEventListener('input', () => {
  clearTimeout(partnerTimer);
  partnerRequest?.abort();
  const query = partnerPlace.value.trim();
  if (partnerMatches.some(match => match.place === query)) return;
  partnerMatches = [];
  partnerOptions.replaceChildren();
  partnerStatus.textContent = 'Type a town or city, then choose a match.';
  if (query.length < 2) return;
  partnerTimer = setTimeout(async () => {
    partnerRequest = new AbortController();
    try {
      const result = await requestJson('/api/places?query=' + encodeURIComponent(query),{signal:partnerRequest.signal});
      if (partnerPlace.value.trim() !== query) return;
      partnerMatches = result.places.filter(place => place.timeZone);
      partnerOptions.replaceChildren(...partnerMatches.map(place => new Option(place.place)));
      partnerStatus.textContent = partnerMatches.length ? 'Choose the birthplace from the suggestions.' : 'No match. Try a nearby city.';
    } catch (error) {
      if (error.name !== 'AbortError') partnerStatus.textContent = 'Place suggestions are temporarily unavailable.';
    }
  },350);
});

async function catalogPerson(form, place) {
  if (!form.reportValidity()) throw new Error('Complete the birth details first.');
  const values = new FormData(form);
  const query = String(values.get('place')).trim();
  if (!place?.timeZone) {
    const {places} = await requestJson('/api/places?query=' + encodeURIComponent(query.split(',')[0].trim()));
    const canonical = value => value.trim().toLowerCase();
    place = places.find(match => canonical(match.place) === canonical(query) && match.timeZone);
  }
  if (!place?.timeZone) {
    form.elements.place.focus();
    throw new Error('Choose the birthplace from the suggestions so the local time can be calculated.');
  }
  const [year,month,day] = values.get('date').split('-').map(Number);
  const [hour,min] = values.get('time').split(':').map(Number);
  return {name:values.get('name'),gender:values.get('gender'),birth:{
    day,month,year,hour,min,place:place.place,lat:place.lat,lon:place.lon,timeZone:place.timeZone
  }};
}

function setReportGenerating(active) {
  reportOrder.toggleAttribute('data-generating',active);
}

async function generateCatalogReport(input) {
  if (pendingReport) return;
  const owner = currentUser;
  const signature = JSON.stringify(input);
  const startingRoute = location.pathname + location.search;
  const controls = [catalogGenerate,catalogLanguage,catalogChartLayout,...serviceTabs,...birthForm.elements,...partnerForm.elements]
    .filter(element => 'disabled' in element && !element.disabled);
  for (const control of controls) control.disabled = true;
  catalogGenerate.disabled = true;
  pendingReport = true;
  try {
    const offer = currentPrices?.[input.report];
    const testCheckout = Boolean(offer?.testCheckout);
    const openingCheckout = testCheckout || Boolean(offer?.requiresPayment || offer?.amount>0);
    setReportGenerating(!openingCheckout);
    message(catalogStatus,appLanguage.t(openingCheckout ? 'Opening checkout…' : 'Preparing your report…'));
    let result = await requestJson('/api/birth-reports',{
      method:'POST',headers:{'Content-Type':'application/json'},body:testCheckout ? JSON.stringify({...input,testCheckout:true}) : signature
    });
    if (result.status==='checkout') {
      setReportGenerating(false);
      if(Number.isInteger(input.expectedAmountPaise)&&result.amount!==input.expectedAmountPaise){
        if(!await window.AstrovaishLaunch.confirmOrder(input,{...offer,amount:result.amount/100}))return;
      }
      window.AstrovaishLaunch?.purchaseState(result,'checkout');
      window.AstrovaishReports?.stage('pay');
      result = await openRazorpayCheckout(result);
    }
    if (!result || currentUser !== owner) return;
    window.AstrovaishLaunch?.purchaseState(result,result.status);
    if (testCheckout) {
      if (currentUser !== owner || !result) return;
      if (result.status==='payment_pending') {
        message(catalogStatus,'Payment confirmation is pending. Select Test checkout again to check the same order.');
        return;
      }
      if (result.status!=='ready' || !result.download) throw new Error('Test payment is still being checked. Try again to resume.');
      catalogDownload.href = result.download;
      catalogDownload.hidden = false;
      message(catalogStatus,'Test payment confirmed. Your sample PDF is ready.','success');
      return;
    }
    if (['payment_pending','report_pending'].includes(result.status)) {
      const purchase = '/api/birth-reports/purchases/'+result.purchaseId;
      const waitUntil = Date.now()+90_000;
      while (currentUser === owner && ['payment_pending','report_pending'].includes(result.status) && Date.now()<waitUntil) {
        const preparing = result.status==='report_pending';
        setReportGenerating(preparing);
        message(catalogStatus,appLanguage.t(preparing ? 'Payment received. Preparing your report…' : 'Confirming your payment…'));
        await new Promise(resolve=>setTimeout(resolve,5000));
        if (currentUser !== owner) return;
        result = await requestJson(purchase);
      }
      if (result.status==='report_pending') {
        message(catalogStatus,appLanguage.t('Payment received. Your report will appear in My reports when it is ready.'));
        return;
      }
      if (!result.id) {
        message(catalogStatus,appLanguage.t('Payment confirmation is pending. Try again to check the same order.'));
        return;
      }
    }
    const path = '/api/birth-reports/' + result.id;
    const translating = input.report === 'horoscope-2027' && input.language !== 'en';
    const deadline = Date.now() + (translating ? 12 * 60_000 : 290_000);
    if (result.status==='running') {
      setReportGenerating(true);
      message(catalogStatus,appLanguage.t('Preparing your report…'));
    }
    while (result.status === 'running' && currentUser === owner && Date.now()<deadline) {
      await new Promise(resolve=>setTimeout(resolve,3300));
      result = await requestJson(path);
    }
    if (currentUser !== owner) return;
    if (result.status !== 'ready') throw new Error(result.error || 'The report is still being prepared. Generate again to check its status.');
    catalogReportView.href = reportPageHref(result.id);
    catalogReportView.hidden = false;
    catalogDownload.href = path + '/download';
    catalogDownload.hidden = false;
    catalogReportChat.href = reportChatHref(result.id);
    catalogReportChat.hidden = false;
    catalogReportSummary.href = reportChatHref(result.id,true);
    catalogReportSummary.hidden = false;
    const upgrade = input.report === 'basic-horoscope' ? ['vedic-life','View Full Horoscope']
      : input.report === 'basic-matching' ? ['matching','View Detailed Kundli Matching'] : null;
    if (upgrade) {
      catalogReportUpgrade.href = '/reports?report='+upgrade[0];
      catalogReportUpgrade.textContent = appLanguage.t(upgrade[1]);
      catalogReportUpgrade.hidden = false;
    }
    window.AstrovaishReports?.stage('report');
    message(catalogStatus,appLanguage.t('Your PDF is ready.'),'success');
    window.AstrovaishLaunch?.metric(input.report==='basic-horoscope'?'free_report_complete':'report_ready',{report:input.report,language:input.language});
    if(input.report==='basic-horoscope'){window.AstrovaishLaunch?.metric('free_form_complete',{report:input.report});window.AstrovaishLaunch?.metric('teaser_view',{report:input.report});}
    if (input.report==='basic-horoscope' && location.pathname+location.search===startingRoute) {
      navigateTo(reportPageHref(result.id));
    }
  } catch (error) {
    if (currentUser === owner) message(catalogStatus,error.message,'error');
  } finally {
    setReportGenerating(false);
    pendingReport = false;
    for (const control of controls) control.disabled = false;
    catalogGenerate.disabled = false;
  }
}

async function openRazorpayCheckout(order,{path='/api/birth-reports/purchases/'+order.purchaseId,status=catalogStatus}={}) {
  if (!window.Razorpay) {
    razorpayScript ??= new Promise((resolve,reject)=>{
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        reject(new Error('Razorpay could not load. Try again to resume your order.'));
      };
      document.head.append(script);
    }).catch(error=>{ razorpayScript = null; throw error; });
    await razorpayScript;
  }
  message(status,appLanguage.t(order.testMode ? 'Complete the simulated payment in Razorpay Test Mode.' : 'Complete your payment in Razorpay.'));
  return new Promise((resolve,reject)=>{
    let isVerifying = false;
    const checkout = new window.Razorpay({
      key:order.keyId,order_id:order.orderId,amount:order.amount,currency:order.currency,
      image:new URL('/astrovaish-checkout-logo.png',location.origin).href,
      config:{display:{blocks:{upi:{name:'UPI',instruments:[{method:'upi'}]}},sequence:['block.upi'],preferences:{show_default_blocks:true}}},
      name:'Astrovaish',description:order.title+(order.testMode ? ' · Test Mode' : ''),theme:{color:'#79501e'},
      modal:{ondismiss:()=>{
        if (isVerifying) return;
        message(status,appLanguage.t('Checkout closed. You can reopen the same order.'));
        if(path.startsWith('/api/birth-reports/purchases/'))window.AstrovaishLaunch?.purchaseState(order,'checkout_closed');
        resolve(null);
      }},
      handler:payment=>{
        isVerifying = true;
        window.AstrovaishLaunch?.metric('payment_callback');
        message(status,appLanguage.t('Confirming your payment…'));
        requestJson(path,{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payment)
        }).then(resolve,reject);
      }
    });
    checkout.on('payment.failed',()=>{message(status,appLanguage.t('The payment failed. You can retry the same order.'),'error');if(path.startsWith('/api/birth-reports/purchases/'))window.AstrovaishLaunch?.purchaseState(order,'payment_failed');window.AstrovaishLaunch?.metric('payment_fail');});
    checkout.open();
  });
}

catalogGenerate.addEventListener('click', async () => {
  if (catalogGenerate.disabled) return;
  const report = serviceTabs.find(card => card.dataset.panel===reportPanel)?.dataset.reportType;
  if (catalogGenerate.getAttribute('aria-disabled') === 'true') {
    message(catalogStatus,currentPrices?.[report]?.available === false
      ? appLanguage.t('Temporarily unavailable') : appLanguage.t('Checkout unavailable'));
    return;
  }
  if (!report) return;
  catalogGenerate.disabled = true;
  resetCatalogDownload();
  try {
    const selected = lastGeocode?.query === placeInput.value.trim() ? lastGeocode : null;
    const profile = await catalogPerson(birthForm,selected);
    if (isMatchingPanel(reportPanel)) profile.partner = await catalogPerson(partnerForm,
      partnerMatches.find(place=>place.place===partnerPlace.value.trim()));
    window.AstrovaishReports?.stage(currentUser?'details':'verify');
    await withReportAccount(async () => {
      await loadCatalogPricing(true);
      const offer=currentPrices?.[report];
      const input={...profile,report,language:catalogLanguage.value,chartLayout:catalogChartLayout.value};
      if(offer?.amount>0){
        if(!window.AstrovaishLaunch)throw new Error('Checkout review is loading. Please try again.');
        if(!await window.AstrovaishLaunch.confirmOrder(input,offer))return;
        input.expectedAmountPaise=Math.round(offer.amount*100);
      }
      window.AstrovaishLaunch?.metric(offer?.amount>0?'pay_click':'free_report_start',{report,language:input.language});
      return generateCatalogReport(input);
    });
  } catch (error) {
    message(catalogStatus,error.message,'error');
  } finally {
    catalogGenerate.disabled = false;
  }
});
renderSitePage();

rahuInterpretation.addEventListener('change', () => {
  rahuClaudeNote.hidden = rahuInterpretation.value !== 'claude';
});

async function generateRahu(details, {language,interpretation}) {
  rahuButton.disabled=true;
  rahuLanguage.disabled=true;
  rahuInterpretation.disabled=true;
  message(rahuMessage,interpretation==='claude'
    ? 'Calculating your chart and preparing your reading…'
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
  forecastText(parent,'p','These are traditional numerology associations. Use them as personal preferences.');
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
  showUser(result.user,result.preferences);
  if (appOnboarding) return finishAppOnboarding(result.user);
  if (goToAccountDeletion) openAccountDeletion();
  else if (location.pathname === '/profile') {
    openProfile();
    focusProfileSection();
  }
}).catch(() => {
  showSignedOut();
  if (appOnboarding) openOtp(null,'Welcome to Astrovaish');
  else if (goToAccountDeletion) openOtp(openAccountDeletion, 'Sign in to delete your account');
});

window.AstrovaishReportForm={
  read:async()=>({...await catalogPerson(birthForm,lastGeocode?.query===placeInput.value.trim()?lastGeocode:null),chartLayout:catalogChartLayout.value}),
  snapshot:()=>({values:Object.fromEntries(new FormData(birthForm)),geocode:lastGeocode}),
  restore:state=>{for(const [key,value]of Object.entries(state.values))if(birthForm.elements[key])birthForm.elements[key].value=value;lastGeocode=state.geocode;},
  fill:profile=>{const b=profile.birth;birthForm.elements.name.value=profile.name;birthForm.elements.gender.value=profile.gender;birthForm.elements.date.value=[b.year,String(b.month).padStart(2,'0'),String(b.day).padStart(2,'0')].join('-');birthForm.elements.time.value=String(b.hour).padStart(2,'0')+':'+String(b.min).padStart(2,'0');placeInput.value=b.place;lastGeocode={...b,query:b.place};birthForm.dispatchEvent(new Event('input',{bubbles:true}));},
  verify:work=>withReportAccount(work)
};
