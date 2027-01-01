(() => {
  'use strict';
  const gallery = document.querySelector('.devotional-gallery');
  const dialog = document.getElementById('temple-dialog');
  if (!gallery || !dialog || typeof dialog.showModal !== 'function') return;
  const languages = ['en', 'ta', 'hi', 'ml', 'te'];
  const copy = {
    close: ['Close', 'மூடுக', 'बंद करें', 'അടയ്ക്കുക', 'మూసివేయండి'],
    history: ['History & tradition', 'வரலாறும் மரபும்', 'इतिहास और परंपरा', 'ചരിത്രവും പാരമ്പര്യവും', 'చరిత్ర, సంప్రదాయం'],
    visit: ['Why devotees visit', 'பக்தர்கள் தரிசிக்கும் நோக்கங்கள்', 'भक्त क्यों आते हैं', 'ഭക്തർ സന്ദർശിക്കുന്നതെന്തിന്', 'భక్తులు ఎందుకు దర్శిస్తారు'],
    sources: ['Read more', 'மேலும் அறிய', 'और जानें', 'കൂടുതൽ അറിയൂ', 'మరింత తెలుసుకోండి'],
    photo: ['Photo', 'புகைப்படம்', 'तस्वीर', 'ചിത്രം', 'ఫోటో'],
    gallery: ['Temple gallery. Swipe or use the left and right arrow keys.', 'கோயில் படங்கள். விரலால் நகர்த்தவும் அல்லது இடது, வலது அம்புக்குறி விசைகளைப் பயன்படுத்தவும்.', 'मंदिर गैलरी। स्वाइप करें या बाएँ और दाएँ तीर वाली कुंजियाँ दबाएँ।', 'ക്ഷേത്ര ചിത്രങ്ങൾ. സ്വൈപ്പ് ചെയ്യുകയോ ഇടത്, വലത് അമ്പടയാള കീകൾ ഉപയോഗിക്കുകയോ ചെയ്യൂ.', 'ఆలయ చిత్రాలు. స్వైప్ చేయండి లేదా ఎడమ, కుడి బాణం కీలను ఉపయోగించండి.']
  };
  let temples = new Map(), active, opener, previousOverflow;
  const languageIndex = () => Math.max(0, languages.indexOf(document.documentElement.lang));
  const t = key => copy[key][languageIndex()];
  const field = values => values[languageIndex()] || values[0];
  const node = id => document.getElementById(id);
  const safeUrl = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
  };
  function link(label, url) {
    const a = document.createElement('a');
    a.textContent = label; a.href = safeUrl(url); a.target = '_blank'; a.rel = 'noopener noreferrer';
    return a;
  }
  function renderDialog() {
    if (!active) return;
    node('temple-dialog-title').textContent = field(active.names);
    node('temple-dialog-place').textContent = field(active.place);
    node('temple-dialog-image').src = active.photo.image;
    node('temple-dialog-image').alt = field(active.names);
    node('temple-dialog-history-title').textContent = t('history');
    node('temple-dialog-history').textContent = field(active.history);
    node('temple-dialog-visit-title').textContent = t('visit');
    node('temple-dialog-visit').textContent = field(active.visit);
    node('temple-dialog-sources-title').textContent = t('sources');
    node('temple-dialog-sources').replaceChildren(...active.sources.map(url => {
      const li = document.createElement('li'); li.append(link(new URL(url).hostname.replace(/^www\./, ''), url)); return li;
    }));
    node('temple-dialog-credit').replaceChildren(
      document.createTextNode(`${t('photo')}: ${active.photo.creator} · `),
      link(active.photo.license, active.photo.licenseUrl), document.createTextNode(' · '),
      link('Wikimedia Commons', active.photo.source)
    );
  }
  function localize() {
    gallery.querySelector('.devotional-window').setAttribute('aria-label', t('gallery'));
    node('temple-dialog-close').setAttribute('aria-label', t('close'));
    gallery.querySelectorAll('[data-temple-id]').forEach(card => {
      const temple = temples.get(card.dataset.templeId); if (!temple) return;
      card.querySelector('.temple-name').textContent = field(temple.names);
      card.querySelector('img').alt = field(temple.names);
      card.setAttribute('aria-label', field(temple.names));
      card.setAttribute('aria-haspopup', 'dialog');
    });
    renderDialog();
  }
  gallery.addEventListener('click', event => {
    const card = event.target.closest('[data-temple-id]');
    if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    const temple = temples.get(card.dataset.templeId); if (!temple) return;
    event.preventDefault(); active = temple; opener = card;
    renderDialog(); dialog.showModal(); dialog.scrollTop = 0;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.setAttribute('data-temple-open', '');
    document.dispatchEvent(new Event('astrovaish-motion-change'));
  });
  node('temple-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow ?? '';
    document.documentElement.removeAttribute('data-temple-open');
    document.dispatchEvent(new Event('astrovaish-motion-change'));
    // An animated duplicate is hidden from keyboard navigation; restore focus to the real card.
    const realCard = gallery.querySelector(`.devotional-group:not([aria-hidden]) [data-temple-id="${active?.id}"]`);
    const focusTarget = opener?.closest('[aria-hidden="true"]') ? realCard : opener;
    focusTarget?.focus({ preventScroll: true }); active = undefined;
  });
  document.addEventListener('astrovaish-display-language', localize);
  fetch('/temples.json', { cache: 'no-cache' }).then(response => {
    if (!response.ok) throw new Error('Temple details unavailable'); return response.json();
  }).then(data => { temples = new Map(data.temples.map(temple => [temple.id, temple])); localize(); }).catch(() => {
    // Cards remain ordinary links to the temple's official information if details cannot load.
  });
})();
