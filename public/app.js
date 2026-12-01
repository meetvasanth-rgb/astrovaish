const form = document.querySelector('#chart-form');
const button = document.querySelector('#run-button');
const reportButton = document.querySelector('#report-button');
const connection = document.querySelector('#connection');
const empty = document.querySelector('#empty');
const resultsEl = document.querySelector('#results');
const state = document.querySelector('#result-state');
const resolvedLocation = document.querySelector('#resolved-location');
const placeInput = form.elements.place;
const placeOptions = document.querySelector('#place-options');
const labels = {
  astro_details: 'Core astro details', planets: 'Planetary positions', basic_panchang: 'Panchang',
  'horo_chart/D9': 'Navamsa chart', 'horo_chart/D2': 'Hora chart', 'horo_chart/D7': 'Saptamsa chart',
  'horo_chart/D10': 'Dasamsa chart', 'horo_chart/D12': 'Dwadasamsa chart', current_vdasha: 'Current Vimshottari dasha',
  major_vdasha: 'Complete Mahadasha', shadbala: 'Shadbala', bhavabala: 'Bhavabala', sarvashtak: 'Sarvashtakvarga',
  kp_planets: 'KP planets', kp_house_cusps: 'KP house cusps', major_yogini_dasha: 'Yogini dasha',
  simple_manglik: 'Manglik check', kalsarpa_details: 'Kaal Sarp check'
};
let lastChart = null;
let lastGeocode = null;
let placeSearchTimer = null;
let placeSearchController = null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text == null ? '—' : String(text);
  if (className) node.className = className;
  return node;
}

async function checkConnection() {
  try {
    const response = await fetch('/api/status');
    const status = await response.json();
    connection.textContent = status.configured ? `● API configured · ${status.mode} · ${status.reportCalls || 18} report calculations` : '○ Add your credentials to .env and restart the server.';
    connection.className = `connection ${status.configured ? 'good' : 'bad'}`;
  } catch { connection.textContent = 'Could not connect to the local server.'; connection.className = 'connection bad'; }
}

function usePlaceSuggestion() {
  const option = [...placeOptions.options].find(item => item.value === placeInput.value);
  if (!option) {
    lastGeocode = null;
    return;
  }
  lastGeocode = { query: option.value, place: option.value, lat: Number(option.dataset.lat), lon: Number(option.dataset.lon) };
  resolvedLocation.textContent = `⌖  ${option.value} · ${lastGeocode.lat.toFixed(5)}, ${lastGeocode.lon.toFixed(5)}`;
}

placeInput.addEventListener('input', () => {
  clearTimeout(placeSearchTimer);
  placeSearchController?.abort();
  usePlaceSuggestion();
  const query = placeInput.value.trim();
  if (lastGeocode || query.length < 3) {
    if (query.length < 3) placeOptions.replaceChildren();
    return;
  }
  resolvedLocation.textContent = '⌖  Looking for matching places…';
  placeSearchTimer = setTimeout(async () => {
    placeSearchController = new AbortController();
    try {
      const response = await fetch(`/api/places?query=${encodeURIComponent(query)}`, { signal: placeSearchController.signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Place suggestions are temporarily unavailable.');
      if (placeInput.value.trim() !== query) return;
      placeOptions.replaceChildren(...result.places.map(place => {
        const option = document.createElement('option');
        option.value = place.place;
        option.dataset.lat = place.lat;
        option.dataset.lon = place.lon;
        return option;
      }));
      resolvedLocation.textContent = result.places.length ? '⌖  Choose a suggestion from the place list.' : '⌖  No match yet. Add the state or country and try again.';
    } catch (error) {
      if (error.name !== 'AbortError') resolvedLocation.textContent = `⌖  ${error.message}`;
    }
  }, 350);
});

placeInput.addEventListener('change', usePlaceSuggestion);

function render({ birth, results, cacheHit }) {
  lastChart = { birth, results };
  reportButton.hidden = false;
  empty.hidden = true;
  resultsEl.hidden = false;
  const detail = results.astro_details?.data || {};
  const planets = Array.isArray(results.planets?.data) ? results.planets.data : [];
  const moon = planets.find(p => String(p.name).toLowerCase() === 'moon');
  const asc = planets.find(p => String(p.name).toLowerCase() === 'ascendant');
  const failures = Object.entries(results).filter(([, value]) => !value.ok);
  const total = Object.keys(labels).length;
  state.textContent = failures.length ? `${total - failures.length}/${total} RETURNED` : `${total}/${total} RETURNED`;
  document.querySelector('#notice').textContent = `${cacheHit ? 'Loaded from the 24-hour cache. ' : ''}Calculated for ${String(birth.day).padStart(2, '0')}/${String(birth.month).padStart(2, '0')}/${birth.year} at ${String(birth.hour).padStart(2, '0')}:${String(birth.min).padStart(2, '0')} (UTC${birth.tzone >= 0 ? '+' : ''}${birth.tzone}). PDF downloads use this stored result and make no extra provider calls.`;
  const metrics = document.querySelector('#metrics'); metrics.replaceChildren();
  for (const [label, value, extra] of [
    ['Ascendant', detail.ascendant ?? asc?.sign, 'Lagna'],
    ['Moon sign', detail.sign ?? moon?.sign, 'Rasi'],
    ['Nakshatra', detail.Naksahtra ?? moon?.nakshatra, detail.Charan ? `Pada ${detail.Charan}` : 'Moon constellation']
  ]) {
    const card = element('div', '', 'metric');
    card.append(element('small', label), element('strong', value), element('div', extra, 'detail'));
    metrics.append(card);
  }
  const rows = document.querySelector('#planet-rows'); rows.replaceChildren();
  for (const planet of planets) {
    const row = document.createElement('tr');
    for (const value of [planet.name, planet.sign, planet.house, planet.nakshatra]) row.append(element('td', value));
    rows.append(row);
  }
  if (!planets.length) { const row = document.createElement('tr'); const cell = element('td', 'No planetary data returned. See the raw response below.'); cell.colSpan = 4; row.append(cell); rows.append(row); }
  const dasha = document.querySelector('#dasha'); dasha.replaceChildren();
  const periods = results.current_vdasha?.data || {};
  for (const [key, label] of [['major','Mahadasha'],['minor','Antardasha'],['sub_minor','Pratyantardasha']]) {
    const period = periods[key];
    if (!period) continue;
    const card = element('div', '', 'dasha-item');
    card.append(element('small', label), element('strong', period.planet), element('span', `${period.start || '?'} → ${period.end || '?'}`));
    dasha.append(card);
  }
  if (!dasha.children.length) dasha.append(element('p', 'No dasha data returned. See the raw response below.', 'error'));
  const raw = document.querySelector('#raw'); raw.replaceChildren();
  for (const [key, label] of Object.entries(labels)) {
    const item = document.createElement('details');
    item.append(element('summary', `${label} · ${results[key]?.ok ? 'success' : 'error'}`), element('pre', JSON.stringify(results[key]?.ok ? results[key].data : results[key], null, 2)));
    raw.append(item);
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(form);
  const [year, month, day] = values.get('date').split('-').map(Number);
  const [hour, min] = values.get('time').split(':').map(Number);
  const place = String(values.get('place') || '').trim();
  button.disabled = true; button.firstChild.textContent = 'Finding place… '; state.textContent = 'LOCATING';
  try {
    if (!lastGeocode || lastGeocode.query.toLowerCase() !== place.toLowerCase()) {
      const placeResponse = await fetch(`/api/geocode?place=${encodeURIComponent(place)}`);
      const placeResult = await placeResponse.json();
      if (!placeResponse.ok) throw new Error(placeResult.error || 'The place of birth could not be found.');
      lastGeocode = { query: place, ...placeResult };
    }
    const birth = { day, month, year, hour, min, place: lastGeocode.place, lat: lastGeocode.lat, lon: lastGeocode.lon, tzone: Number(values.get('tzone')) };
    resolvedLocation.textContent = `⌖  ${lastGeocode.place} · ${lastGeocode.lat.toFixed(5)}, ${lastGeocode.lon.toFixed(5)}`;
    button.firstChild.textContent = 'Calculating… '; state.textContent = 'RUNNING';
    const response = await fetch('/api/chart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(birth) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The request failed.');
    render(result);
  } catch (error) {
    state.textContent = 'ERROR';
    connection.textContent = error.message; connection.className = 'connection bad';
  } finally { button.disabled = false; button.firstChild.textContent = 'Generate My Kundli '; }
});

async function downloadKundli() {
  if (!lastChart) return;
  try {
    const name = new FormData(form).get('name');
    const response = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, birth: lastChart.birth, results: lastChart.results })
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || `The report could not be generated (error ${response.status}).`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || 'astrovaish-kundli.pdf';
    link.style.display = 'none';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    connection.textContent = 'PDF ready · check your Downloads folder.';
    connection.className = 'connection good';
  } catch (error) {
    throw error;
  }
}

reportButton.addEventListener('click', async () => {
  reportButton.disabled = true;
  reportButton.firstChild.textContent = 'Preparing PDF… ';
  try {
    await downloadKundli();
  } catch (error) {
    connection.textContent = error.message;
    connection.className = 'connection bad';
  } finally {
    reportButton.disabled = false;
    reportButton.firstChild.textContent = 'Download Kundli ';
  }
});

checkConnection();
