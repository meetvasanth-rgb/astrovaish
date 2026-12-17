const catalog = '/admin/report-pricing/catalog';
const currency = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
const template = document.querySelector('#price-form');

function toPaise(input) {
  const value = input.value.trim();
  if (!value && input.name === 'offer') return null;
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value)) return NaN;
  const [rupees,paise = ''] = value.split('.');
  return Number(rupees) * 100 + Number(paise.padEnd(2,'0'));
}

async function request(options) {
  const response = await fetch(catalog,options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Pricing is temporarily unavailable. Try again.');
  return data;
}

function displayPrice({regularPaise,offerPaise}, unit) {
  const preview = document.createDocumentFragment();
  if (offerPaise !== null) {
    const original = document.createElement('del');
    original.textContent = currency.format(regularPaise / 100);
    preview.append(original,' ');
  }
  const payable = offerPaise ?? regularPaise;
  preview.append(payable ? currency.format(payable / 100) + (unit === 'minute' ? ' / min' : '') : 'Free');
  return preview;
}

function editor(entry) {
  const form = template.content.firstElementChild.cloneNode(true);
  const {regular,offer} = form.elements;
  const fields = form.querySelector('fieldset');
  const message = form.querySelector('[role="status"]');
  const preview = form.querySelector('.admin-price-preview');
  const unit = entry.unit === 'minute' ? '₹/min' : '₹';
  fields.querySelector('legend').textContent = entry.title;
  fields.querySelector('.regular-label').textContent = `Regular price (${unit})`;
  fields.querySelector('.offer-label').textContent = `Offer price (${unit})`;
  regular.value = (entry.regularPaise / 100).toFixed(2);
  offer.value = entry.offerPaise === null ? '' : (entry.offerPaise / 100).toFixed(2);
  preview.append(displayPrice(entry,entry.unit));

  form.addEventListener('submit',async event => {
    event.preventDefault();
    const regularPaise = toPaise(regular);
    const offerPaise = toPaise(offer);
    message.hidden = false;
    message.className = 'form-message error';
    if (Number.isNaN(regularPaise) || Number.isNaN(offerPaise)) {
      message.textContent = 'Enter prices with up to two decimal places.';
      return;
    }
    fields.disabled = true;
    message.className = 'form-message';
    message.textContent = 'Saving…';
    try {
      const updated = await request({method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({item:entry.item,regularPaise,offerPaise})});
      preview.replaceChildren(displayPrice(updated,entry.unit));
      message.className = 'form-message success';
      message.textContent = 'Price saved.';
    } catch (error) {
      message.className = 'form-message error';
      message.textContent = error.message;
    } finally {
      fields.disabled = false;
    }
  });
  return form;
}

const loadStatus = document.querySelector('#pricing-status');
request().then(({items}) => {
  for (const entry of items) {
    const list = {minute:'#session-prices','test-report':'#test-report-prices',report:'#report-prices'}[entry.unit];
    document.querySelector(list).append(editor(entry));
  }
  loadStatus.hidden = true;
}).catch(error => {
  loadStatus.className = 'form-message error';
  loadStatus.textContent = error.message;
});
