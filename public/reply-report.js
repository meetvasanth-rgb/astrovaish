'use strict';

const reportReplyCopy = {
  en:{
    report:'Report reply', reason:'Reason', send:'Send report', cancel:'Cancel',
    privacy:'This sends the selected reply and reason to Astrovaish for review.',
    reasons:['Harmful advice or content','Harassment or discrimination','Misleading information','Personal information','Other'],
    sent:'Report sent.', failed:'Could not send the report. Try again.'
  },
  ta:{
    report:'பதிலைப் புகாரளிக்கவும்', reason:'காரணம்', send:'புகாரை அனுப்பவும்', cancel:'ரத்து செய்',
    privacy:'தேர்ந்தெடுத்த பதிலும் காரணமும் ஆய்வுக்காக Astrovaish-க்கு அனுப்பப்படும்.',
    reasons:['தீங்கு விளைவிக்கும் ஆலோசனை அல்லது உள்ளடக்கம்','துன்புறுத்தல் அல்லது பாகுபாடு','தவறாக வழிநடத்தும் தகவல்','தனிப்பட்ட தகவல்','மற்றவை'],
    sent:'புகார் அனுப்பப்பட்டது.', failed:'புகாரை அனுப்ப முடியவில்லை. மீண்டும் முயலவும்.'
  },
  hi:{
    report:'जवाब की रिपोर्ट करें', reason:'कारण', send:'रिपोर्ट भेजें', cancel:'रद्द करें',
    privacy:'चुना हुआ जवाब और कारण समीक्षा के लिए Astrovaish को भेजे जाएँगे।',
    reasons:['हानिकारक सलाह या सामग्री','उत्पीड़न या भेदभाव','भ्रामक जानकारी','निजी जानकारी','अन्य'],
    sent:'रिपोर्ट भेज दी गई।', failed:'रिपोर्ट नहीं भेजी जा सकी। फिर कोशिश करें।'
  }
};

function reportReplyButton(source, content, language) {
  const detected = /\p{Script=Tamil}/u.test(content) ? 'ta' : /\p{Script=Devanagari}/u.test(content) ? 'hi' : 'en';
  const copy = reportReplyCopy[language] || reportReplyCopy[detected];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'text-button report-reply-button';
  button.textContent = copy.report;
  button.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'otp-dialog report-reply-dialog';
    dialog.setAttribute('aria-label', copy.report);
    const form = document.createElement('form');
    const heading = document.createElement('h2');
    heading.textContent = copy.report;
    const note = document.createElement('p');
    note.textContent = copy.privacy;
    const reasonLabel = document.createElement('label');
    reasonLabel.textContent = copy.reason;
    const reason = document.createElement('select');
    const reasonKeys = ['harmful','harassment','misleading','privacy','other'];
    reason.append(...reasonKeys.map((key,index) => new Option(copy.reasons[index],key)));
    reasonLabel.append(reason);
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.textContent = copy.send;
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'text-button';
    cancel.textContent = copy.cancel;
    const status = document.createElement('p');
    status.className = 'form-message';
    status.setAttribute('role', 'status');
    form.append(heading,note,reasonLabel,submit,status,cancel);
    dialog.append(form);
    document.body.append(dialog);
    cancel.addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', event => { if (submit.disabled) event.preventDefault(); });
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (!button.disabled) button.focus();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      cancel.disabled = true;
      status.textContent = '';
      try {
        const response = await fetch('/api/reply-reports', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({source, reason:reason.value, excerpt:content.slice(0,2000)})
        });
        if (!response.ok) throw new Error('Report unavailable');
        button.textContent = copy.sent;
        button.disabled = true;
        button.setAttribute('aria-live', 'polite');
        dialog.close();
      } catch {
        status.textContent = copy.failed;
      } finally {
        submit.disabled = false;
        cancel.disabled = false;
      }
    });
    dialog.showModal();
  });
  return button;
}
