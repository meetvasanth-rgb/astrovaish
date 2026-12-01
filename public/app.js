const form = document.querySelector('#chart-form');
const button = document.querySelector('#run-button');
const reportButton = document.querySelector('#report-button');
const connection = document.querySelector('#connection');
const empty = document.querySelector('#empty');
const resultsEl = document.querySelector('#results');
const state = document.querySelector('#result-state');
const labels = { astro_details: 'Core astro details', planets: 'Planetary positions', current_vdasha: 'Current Vimshottari dasha' };
let lastChart = null;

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
    connection.textContent = status.configured ? `● API configured · ${status.mode}` : '○ Add your credentials to .env and restart the server.';
    connection.className = `connection ${status.configured ? 'good' : 'bad'}`;
  } catch { connection.textContent = 'Could not connect to the local server.'; connection.className = 'connection bad'; }
}

function render({ birth, results }) {
  lastChart = { birth, results };
  reportButton.hidden = false;
  empty.hidden = true;
  resultsEl.hidden = false;
  const detail = results.astro_details?.data || {};
  const planets = Array.isArray(results.planets?.data) ? results.planets.data : [];
  const moon = planets.find(p => String(p.name).toLowerCase() === 'moon');
  const asc = planets.find(p => String(p.name).toLowerCase() === 'ascendant');
  const failures = Object.entries(results).filter(([, value]) => !value.ok);
  state.textContent = failures.length ? `${3 - failures.length}/3 RETURNED` : '3/3 RETURNED';
  document.querySelector('#notice').textContent = `Calculated for ${String(birth.day).padStart(2, '0')}/${String(birth.month).padStart(2, '0')}/${birth.year} at ${String(birth.hour).padStart(2, '0')}:${String(birth.min).padStart(2, '0')} (UTC${birth.tzone >= 0 ? '+' : ''}${birth.tzone}). Compare the exact birth time, coordinates and calculation settings with ClickAstro before judging a mismatch.`;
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
  const birth = { day, month, year, hour, min, lat: Number(values.get('lat')), lon: Number(values.get('lon')), tzone: Number(values.get('tzone')) };
  button.disabled = true; button.firstChild.textContent = 'Calculating… '; state.textContent = 'RUNNING';
  try {
    const response = await fetch('/api/chart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(birth) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The request failed.');
    render(result);
  } catch (error) {
    state.textContent = 'ERROR';
    connection.textContent = error.message; connection.className = 'connection bad';
  } finally { button.disabled = false; button.firstChild.textContent = 'Run comparison '; }
});

reportButton.addEventListener('click', async () => {
  if (!lastChart) return;
  reportButton.disabled = true;
  reportButton.firstChild.textContent = 'Generating PDF… ';
  try {
    const name = new FormData(form).get('name');
    const response = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, birth: lastChart.birth })
    });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || 'The report could not be generated.');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] || 'astrovaish-kundli.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    connection.textContent = error.message;
    connection.className = 'connection bad';
  } finally {
    reportButton.disabled = false;
    reportButton.firstChild.textContent = 'Download Kundli PDF ';
  }
});

checkConnection();
