const form = document.querySelector('#test-kundli');
const fields = form.querySelector('fieldset');
const placeInput = form.elements.place;
const placeList = document.querySelector('#birthplaces');
const placeStatus = document.querySelector('#place-status');
const status = document.querySelector('#test-status');
const download = document.querySelector('#test-download');
const permission = document.querySelector('#document-permission');
let places = [];
let searchTimer;
let searchRequest;

function updateDocumentPermission() {
  const tamil = form.elements.language.value === 'ta';
  permission.hidden = !tamil;
  form.elements.allowDocumentTranslation.required = tamil;
  if (!tamil)form.elements.allowDocumentTranslation.checked = false;
}
form.elements.language.addEventListener('change',updateDocumentPermission);
updateDocumentPermission();

async function request(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request failed. Try again.');
  return data;
}

placeInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchRequest?.abort();
  const query = placeInput.value.trim();
  const selected = places.find(place => place.place === query);
  if (selected) {
    placeStatus.textContent = `${selected.place} · ${selected.timeZone}`;
    return;
  }
  places = [];
  placeList.replaceChildren();
  placeStatus.textContent = 'Type a town or city, then select a match.';
  if (query.length < 3) return;
  placeStatus.textContent = 'Looking for matching places…';
  searchTimer = setTimeout(async () => {
    searchRequest = new AbortController();
    try {
      const result = await request(`/admin/kundli/places?query=${encodeURIComponent(query)}`, {signal:searchRequest.signal});
      if (placeInput.value.trim() !== query) return;
      places = result.places;
      placeList.replaceChildren(...places.map(place => new Option(place.place)));
      placeStatus.textContent = places.length ? 'Select the correct place from the suggestions.' : 'No matching birthplace. Try a nearby town or city.';
    } catch (error) {
      if (error.name !== 'AbortError') placeStatus.textContent = 'Couldn’t find places right now. Try again.';
    }
  },350);
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(form);
  const place = places.find(item => item.place === String(values.get('place')).trim());
  if (!place) {
    placeStatus.textContent = 'Choose a birthplace from the suggestions.';
    placeInput.focus();
    return;
  }
  const [year,month,day] = values.get('date').split('-').map(Number);
  const [hour,min] = values.get('time').split(':').map(Number);
  const person = String(values.get('name')).trim();
  status.className = 'form-message';
  status.textContent = 'Preparing the Kundli. This may take a few minutes…';
  download.hidden = true;
  download.removeAttribute('href');
  fields.disabled = true;
  try {
    let result = await request('/admin/kundli/jobs', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:person,gender:values.get('gender'),language:values.get('language'),
        allowDocumentTranslation:values.has('allowDocumentTranslation'),birth:{...place,year,month,day,hour,min}})
    });
    const job = `/admin/kundli/jobs/${result.id}`;
    const deadline = Date.now() + (values.get('language')==='ta'?26:13) * 60_000;
    while (result.status === 'running' && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve,3500));
      result = await request(job);
    }
    if (result.status !== 'ready') throw new Error(result.error || 'The report is taking longer than expected. Generate again to check its status.');
    download.href = job + '/download';
    download.hidden = false;
    status.className = 'form-message success';
    status.textContent = `${person}’s Kundli is ready (${result.pages} pages).`;
  } catch (error) {
    status.className = 'form-message error';
    status.textContent = error.message;
  } finally {
    fields.disabled = false;
  }
});
