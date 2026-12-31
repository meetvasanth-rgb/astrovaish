const form = document.querySelector('#test-kundli');
const fields = form.querySelector('fieldset');
const placeInput = form.elements.place;
const placeList = document.querySelector('#birthplaces');
const placeStatus = document.querySelector('#place-status');
const status = document.querySelector('#test-status');
const download = document.querySelector('#test-download');
function updateReportSelection() {
  const report = form.elements.report.value;
  const language = form.elements.language;
  const extended = report !== 'kundli';
  for (const option of language.options) {
    option.hidden = option.disabled = ['ml','te'].includes(option.value) && !extended;
  }
  if (language.selectedOptions[0]?.disabled) language.value = 'ta';
  download.hidden = true;
  download.removeAttribute('href');
  status.textContent = '';
}
form.elements.language.addEventListener('change',updateReportSelection);
form.elements.report.addEventListener('change',updateReportSelection);
updateReportSelection();

async function request(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'The request failed. Try again.');
  return data;
}

function birthplaceLookup(input, list, feedback) {
  let selected;
  let timer;
  let pending;

  const clearResults = () => {
    list.hidden = true;
    list.replaceChildren();
  };
  const select = (place, focusInput = false) => {
    selected = place;
    input.value = place.place;
    feedback.textContent = `Selected: ${place.place} · ${place.timeZone}`;
    clearResults();
    updateReportSelection();
    if (focusInput) input.focus();
  };
  const normalise = value => value.trim().toLowerCase().replace(/\s*,\s*/g,',').replace(/\s+/g,' ');

  input.addEventListener('input', () => {
    clearTimeout(timer);
    pending?.abort();
    selected = undefined;
    clearResults();
    updateReportSelection();
    const query = input.value.trim();
    if (query.length < 2) {
      feedback.textContent = 'Type a town or city, then select a match.';
      return;
    }
    feedback.textContent = 'Looking for matching places…';
    timer = setTimeout(async () => {
      const controller = new AbortController();
      pending = controller;
      try {
        const {places} = await request('/admin/kundli/places?query=' + encodeURIComponent(query),{signal:controller.signal});
        if (controller.signal.aborted || input.value.trim() !== query) return;
        const exact = places.find(place => normalise(place.place) === normalise(query));
        if (exact) {
          select(exact);
          return;
        }
        list.replaceChildren(...places.map(place => {
          const item = document.createElement('li');
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = place.place;
          button.addEventListener('click', () => select(place,true));
          item.append(button);
          return item;
        }));
        list.hidden = places.length === 0;
        feedback.textContent = places.length ? 'Select the correct place below.' : 'No matching birthplace. Try a nearby town or city.';
      } catch (error) {
        if (!controller.signal.aborted) feedback.textContent = 'Couldn’t find places right now. Try again.';
      }
    },350);
  });
  return () => selected?.place === input.value.trim() ? selected : null;
}
const selectedBirthplace = birthplaceLookup(placeInput,placeList,placeStatus);
const partnerFields = document.querySelector('#admin-partner');
const partnerInput = form.elements['partner-place'];
const partnerFeedback = document.querySelector('#partner-place-status');
const selectedPartnerPlace = birthplaceLookup(partnerInput,document.querySelector('#admin-partner-places'),partnerFeedback);
const titles = {
  'vedic-life':'Full Horoscope',
  'horoscope-2027':'Personalized Horoscope 2027',
  wealth:'Wealth & Finance',
  marriage:'Marriage & Family',
  matching:'Kundli Matching',
  'doshas-remedies':'Doshas & Remedies',
  kundli:'Kundli'
};
form.elements.report.addEventListener('change', () => {
  const matching = form.elements.report.value==='matching';
  partnerFields.hidden = !matching;
  partnerFields.disabled = !matching;
  updateReportSelection();
});

function profileFrom(values,place,prefix='') {
  const [year,month,day] = values.get(prefix+'date').split('-').map(Number);
  const hour = Number(values.get(prefix+'hour')) % 12 + (values.get(prefix+'meridiem') === 'pm' ? 12 : 0);
  const min = Number(values.get(prefix+'minute'));
  return {name:String(values.get(prefix+'name')).trim(),gender:values.get(prefix+'gender'),birth:{...place,year,month,day,hour,min}};
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(form);
  const place = selectedBirthplace();
  if (!place) {
    placeStatus.textContent = 'Choose a birthplace from the suggestions.';
    placeInput.focus();
    return;
  }
  const report = values.get('report');
  const language = values.get('language');
  const profile = profileFrom(values,place);
  const person = profile.name;
  if (report==='matching') {
    const partnerPlace = selectedPartnerPlace();
    if (!partnerPlace) {
      partnerFeedback.textContent = 'Choose a birthplace from the suggestions.';
      partnerInput.focus();
      return;
    }
    profile.partner=profileFrom(values,partnerPlace,'partner-');
  }
  const title = titles[report];
  status.className = 'form-message';
  status.textContent = `Preparing the ${title}. This may take a few minutes…`;
  download.hidden = true;
  download.removeAttribute('href');
  fields.disabled = true;
  try {
    let result = await request('/admin/kundli/jobs', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...profile,language,report,chartLayout:values.get('chartLayout')})
    });
    const job = `/admin/kundli/jobs/${result.id}`;
    const deadline = Date.now() + (language==='ta' || report==='matching' && ['ml','te'].includes(language) ? 26 : 13) * 60_000;
    while (result.status === 'running' && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve,3500));
      result = await request(job);
    }
    if (result.status !== 'ready') throw new Error(result.error || 'The report is taking longer than expected. Generate again to check its status.');
    download.href = job + '/download';
    download.hidden = false;
    status.className = 'form-message success';
    status.textContent = `${person}’s ${{en:'English',ta:'Tamil',hi:'Hindi',ml:'Malayalam',te:'Telugu'}[language]} ${title} is ready (${result.pages} pages).`;
  } catch (error) {
    status.className = 'form-message error';
    status.textContent = error.message
      .replace(/^DivineAPI (?:(?:Full Horoscope|Vedic Life Report) )?/i, 'The report service ')
      .replace(/\b(?:Astrology\s?API|Divine\s?API|Prokerala|Sarvam(?: AI)?|Anthropic|Claude)\b/gi, 'the report service');
  } finally {
    fields.disabled = false;
  }
});
