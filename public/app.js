const form = document.querySelector('#chart-form');
const button = document.querySelector('#run-button');
const reportButton = document.querySelector('#report-button');
const connection = document.querySelector('#connection');
const state = document.querySelector('#result-state');
const resolvedLocation = document.querySelector('#resolved-location');
const reportTitle = document.querySelector('#report-title');
const reportMessage = document.querySelector('#report-message');
const placeInput = form.elements.place;
const placeOptions = document.querySelector('#place-options');

let lastGeocode = null;
let downloadUrl = null;
let downloadName = 'astrovaish-premium-kundli.pdf';
let placeSearchTimer = null;
let placeSearchController = null;

async function checkConnection() {
  try {
    const response = await fetch('/api/status');
    const status = await response.json();
    connection.textContent = status.configured
      ? `● Premium Kundli API configured · ${status.mode}`
      : '○ Add AstrologyAPI credentials and restart the service.';
    connection.className = `connection ${status.configured ? 'good' : 'bad'}`;
  } catch {
    connection.textContent = 'Could not connect to the Astrovaish service.';
    connection.className = 'connection bad';
  }
}

function usePlaceSuggestion() {
  const option = [...placeOptions.options].find(item => item.value === placeInput.value);
  if (!option) {
    lastGeocode = null;
    return;
  }
  lastGeocode = {
    query: option.value,
    place: option.value,
    lat: Number(option.dataset.lat),
    lon: Number(option.dataset.lon)
  };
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
      resolvedLocation.textContent = result.places.length
        ? '⌖  Choose a suggestion from the place list.'
        : '⌖  No match yet. Add the state or country and try again.';
    } catch (error) {
      if (error.name !== 'AbortError') resolvedLocation.textContent = `⌖  ${error.message}`;
    }
  }, 350);
});

placeInput.addEventListener('change', usePlaceSuggestion);

form.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(form);
  const [year, month, day] = values.get('date').split('-').map(Number);
  const [hour, min] = values.get('time').split(':').map(Number);
  const place = String(values.get('place') || '').trim();
  button.disabled = true;
  reportButton.hidden = true;
  downloadUrl = null;
  button.firstChild.textContent = 'Finding place… ';
  state.textContent = 'LOCATING';
  try {
    if (!lastGeocode || lastGeocode.query.toLowerCase() !== place.toLowerCase()) {
      const placeResponse = await fetch(`/api/geocode?place=${encodeURIComponent(place)}`);
      const placeResult = await placeResponse.json();
      if (!placeResponse.ok) throw new Error(placeResult.error || 'The place of birth could not be found.');
      lastGeocode = { query: place, ...placeResult };
    }
    resolvedLocation.textContent = `⌖  ${lastGeocode.place} · ${lastGeocode.lat.toFixed(5)}, ${lastGeocode.lon.toFixed(5)}`;
    const birth = {
      day, month, year, hour, min,
      place: lastGeocode.place,
      lat: lastGeocode.lat,
      lon: lastGeocode.lon,
      tzone: Number(values.get('tzone'))
    };
    button.firstChild.textContent = 'Generating 150-page report… ';
    state.textContent = 'GENERATING';
    reportTitle.textContent = 'Creating your premium Kundli';
    reportMessage.textContent = 'AstrologyAPI is preparing the complete personalised report. This can take a minute.';
    const response = await fetch('/api/premium-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: values.get('name'), gender: values.get('gender'), birth })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'The premium report could not be generated.');
    downloadUrl = result.downloadUrl;
    downloadName = result.filename || downloadName;
    state.textContent = 'REPORT READY';
    reportTitle.textContent = 'Your 150-page Kundli is ready';
    reportMessage.textContent = 'Download the complete personalised Astrovaish report. Repeated template pages have been removed.';
    reportButton.hidden = false;
    connection.textContent = 'Premium Kundli generated successfully. Downloading it makes no additional paid API call.';
    connection.className = 'connection good';
  } catch (error) {
    state.textContent = 'ERROR';
    reportTitle.textContent = 'Report generation needs attention';
    reportMessage.textContent = error.message;
    connection.textContent = error.message;
    connection.className = 'connection bad';
  } finally {
    button.disabled = false;
    button.firstChild.textContent = 'Generate My Kundli ';
  }
});

reportButton.addEventListener('click', async () => {
  if (!downloadUrl) return;
  reportButton.disabled = true;
  reportButton.firstChild.textContent = 'Downloading… ';
  try {
    const response = await fetch(downloadUrl);
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || 'The completed report could not be downloaded.');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadName;
    link.style.display = 'none';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    connection.textContent = 'Premium Kundli downloaded · check your Downloads folder.';
    connection.className = 'connection good';
  } catch (error) {
    connection.textContent = error.message;
    connection.className = 'connection bad';
  } finally {
    reportButton.disabled = false;
    reportButton.firstChild.textContent = 'Download Kundli ';
  }
});

checkConnection();
