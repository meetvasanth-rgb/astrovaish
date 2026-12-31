const authPanel = document.querySelector('#auth-panel');
const authForm = document.querySelector('#auth-form');
const authTitle = document.querySelector('#auth-title');
const authCopy = document.querySelector('#auth-copy');
const authNameLabel = document.querySelector('#auth-name-label');
const authSubmit = document.querySelector('#auth-submit');
const authSwitch = document.querySelector('#auth-switch');
const authMessage = document.querySelector('#auth-message');
const workspace = document.querySelector('#app-workspace');
const accountButton = document.querySelector('#account-button');
const logoutButton = document.querySelector('#logout-button');
const welcomeName = document.querySelector('#welcome-name');
const birthForm = document.querySelector('#birth-form');
const placeInput = birthForm.elements.place;
const placeOptions = document.querySelector('#place-options');
const resolvedLocation = document.querySelector('#resolved-location');
const kundliButton = document.querySelector('#kundli-button');
const kundliDownload = document.querySelector('#kundli-download');
const kundliMessage = document.querySelector('#kundli-message');
const rahuButton = document.querySelector('#rahu-button');
const rahuMessage = document.querySelector('#rahu-message');
const forecastResult = document.querySelector('#forecast-result');
const forecastMessage = document.querySelector('#forecast-message');

let authMode = 'register';
let lastGeocode = null;
let placeSearchTimer = null;
let placeSearchController = null;
let kundliUrl = null;
let kundliName = 'astrovaish-premium-kundli.pdf';

function message(element, text = '', type = '') {
  element.textContent = text;
  element.className = `form-message${type ? ` ${type}` : ''}`;
}

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === 'register';
  authTitle.textContent = registering ? 'Create your account' : 'Welcome back';
  authCopy.textContent = registering ? 'Save one secure login for your reports and forecasts.' : 'Sign in to continue to your reports and forecasts.';
  authNameLabel.hidden = !registering;
  authForm.elements.name.required = registering;
  authForm.elements.password.autocomplete = registering ? 'new-password' : 'current-password';
  authSubmit.textContent = registering ? 'Create account' : 'Sign in';
  authSwitch.textContent = registering ? 'I already have an account' : 'Create a new account';
  message(authMessage);
}

function showUser(user) {
  authPanel.hidden = true;
  workspace.hidden = false;
  welcomeName.textContent = `Welcome, ${user.name}`;
  accountButton.textContent = user.name;
  if (!birthForm.elements.name.value || birthForm.elements.name.value === 'vasanthkumar') birthForm.elements.name.value = user.name;
}

function showSignedOut() {
  authPanel.hidden = false;
  workspace.hidden = true;
  accountButton.textContent = 'Sign in';
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  authSubmit.disabled = true;
  message(authMessage, authMode === 'register' ? 'Creating your account…' : 'Signing you in…');
  try {
    const values = new FormData(authForm);
    const payload = { email: values.get('email'), password: values.get('password') };
    if (authMode === 'register') payload.name = values.get('name');
    const result = await requestJson(`/api/auth/${authMode}`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    showUser(result.user);
    authForm.reset();
  } catch (error) { message(authMessage, error.message, 'error'); }
  finally { authSubmit.disabled = false; }
});

authSwitch.addEventListener('click', () => setAuthMode(authMode === 'register' ? 'login' : 'register'));
accountButton.addEventListener('click', () => { if (!authPanel.hidden) authPanel.scrollIntoView({behavior:'smooth',block:'center'}); });
logoutButton.addEventListener('click', async () => { await fetch('/api/auth/logout',{method:'POST'}); showSignedOut(); setAuthMode('login'); });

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

kundliButton.addEventListener('click', async () => {
  kundliButton.disabled=true; kundliDownload.hidden=true; message(kundliMessage,'Preparing your complete Kundli…');
  try {
    const details=await birthPayload();
    const result=await requestJson('/api/premium-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(details)});
    kundliUrl=result.downloadUrl; kundliName=result.filename; kundliDownload.hidden=false; message(kundliMessage,'Your Premium Kundli is ready.','success');
  } catch(error) { message(kundliMessage,error.message,'error'); }
  finally { kundliButton.disabled=false; }
});

async function downloadResponse(response, filename) {
  if (!response.ok) { const data=await response.json().catch(()=>({})); throw new Error(data.error||'The report could not be downloaded.'); }
  const disposition=response.headers.get('Content-Disposition') ?? '';
  const encodedName=disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const downloadName=encodedName ? decodeURIComponent(encodedName) : disposition.match(/filename="([^"]+)"/i)?.[1] || filename;
  const blob=await response.blob(); const url=URL.createObjectURL(blob); const link=document.createElement('a'); link.href=url; link.download=downloadName; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
}

kundliDownload.addEventListener('click', async () => {
  if(!kundliUrl)return; kundliDownload.disabled=true; message(kundliMessage,'Downloading your Kundli…');
  try { await downloadResponse(await fetch(kundliUrl),kundliName); message(kundliMessage,'Kundli downloaded.','success'); }
  catch(error){message(kundliMessage,error.message,'error');} finally{kundliDownload.disabled=false;}
});

rahuButton.addEventListener('click', async () => {
  rahuButton.disabled=true; message(rahuMessage,'Calculating natal and current Rahu–Ketu positions…');
  try { const details=await birthPayload(); const response=await fetch('/api/rahu-ketu-report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(details)}); await downloadResponse(response,`astrovaish-${String(details.name).toLowerCase().replace(/[^a-z0-9]+/g,'-')}-rahu-ketu-report.pdf`); message(rahuMessage,'Your Rahu–Ketu report has downloaded.','success'); }
  catch(error){message(rahuMessage,error.message,'error');} finally{rahuButton.disabled=false;}
});

function addForecastValue(parent,label,value) {
  if (value === null || value === undefined || value === '') return;
  if (Array.isArray(value)) { const heading=document.createElement('h4'); heading.textContent=label; parent.append(heading); const list=document.createElement('ul'); value.forEach(item=>{const li=document.createElement('li'); li.textContent=typeof item==='object'?JSON.stringify(item):String(item); list.append(li);}); parent.append(list); return; }
  if (typeof value === 'object') { const heading=document.createElement('h4'); heading.textContent=label; parent.append(heading); Object.entries(value).forEach(([key,item])=>addForecastValue(parent,key.replaceAll('_',' '),item)); return; }
  const heading=document.createElement('h4'); heading.textContent=label; const text=document.createElement('p'); text.textContent=String(value); parent.append(heading,text);
}

document.querySelectorAll('[data-forecast]').forEach(button => button.addEventListener('click',async()=>{
  const type=button.dataset.forecast; document.querySelectorAll('[data-forecast]').forEach(item=>item.disabled=true); forecastResult.hidden=true; forecastResult.replaceChildren(); message(forecastMessage,'Preparing your forecast…');
  try { const payload={type,sign:document.querySelector('#forecast-sign').value}; if(type==='vedic') payload.birth=(await birthPayload()).birth; const result=await requestJson('/api/forecast',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); const title=document.createElement('h3'); title.textContent=type==='vedic'?'Vedic Nakshatra forecast':`${type[0].toUpperCase()+type.slice(1)} ${payload.sign} horoscope`; forecastResult.append(title); Object.entries(result.data||{}).forEach(([key,value])=>addForecastValue(forecastResult,key.replaceAll('_',' '),value)); forecastResult.hidden=false; message(forecastMessage,result.cacheHit?'Loaded from today’s saved forecast.':'Your forecast is ready.','success'); }
  catch(error){message(forecastMessage,error.message,'error');} finally{document.querySelectorAll('[data-forecast]').forEach(item=>item.disabled=false);}
}));

setAuthMode('register');
requestJson('/api/auth/me').then(result=>showUser(result.user)).catch(showSignedOut);
