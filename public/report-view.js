const reportPageHref = id => '/reports?'+new URLSearchParams({view:id});

const savedReportPage = (() => {
  const page = document.querySelector('#saved-report-view');
  const title = page.querySelector('h1');
  const subject = page.querySelector('#report-view-subject');
  const artwork = page.querySelector('#report-view-art');
  const actions = page.querySelector('.report-view-actions');
  const download = page.querySelector('#report-view-download');
  const chat = page.querySelector('#report-view-chat');
  const state = page.querySelector('#report-view-state');
  const signIn = page.querySelector('#report-view-sign-in');
  const main = page.querySelector('.report-view-main');
  const summaryState = page.querySelector('#report-view-summary-state');
  const findings = page.querySelector('#report-view-findings');
  const retry = page.querySelector('#report-view-summary-retry');
  const summarize = page.querySelector('#report-view-summarize');
  const upgrade = page.querySelector('#report-view-upgrade');
  const upgradePrice = upgrade.querySelector('.report-view-upgrade-price');
  const form = page.querySelector('#report-view-updates');
  const choices = [...form.querySelectorAll('input[type=checkbox]')];
  const order = form.querySelector('.report-view-order');
  const total = form.querySelector('#report-view-total');
  const buy = form.querySelector('#report-view-buy');
  const buyState = form.querySelector('#report-view-buy-state');
  const review = page.querySelector('#report-view-review');
  const artByReport = {
    'basic-horoscope':'/site-full-horoscope.webp',
    'vedic-life':'/site-full-horoscope.webp',
    'horoscope-2027':'/site-ganesha-colour.webp?v=2',
    wealth:'/site-wealth-perumal.webp',
    marriage:'/report-art/relationships.jpg',
    matching:'/site-kundli-matching.webp',
    'basic-matching':'/site-kundli-matching.webp',
    'doshas-remedies':'/site-arunachaleswarar.webp'
  };
  let active;
  let previewPrices = null;

  function setText(element,text='') {
    element.textContent=text;
    element.hidden=!text;
  }

  function updateTotal() {
    const prices = previewPrices;
    const selected = prices ? choices.filter(choice=>choice.checked && Object.hasOwn(prices,choice.value)) : [];
    const sum = selected.reduce((value,choice)=>value+prices[choice.value],0);
    total.textContent = formatPrice(sum);
    buy.disabled = !selected.length;
    return selected;
  }

  const formatPrice = paise => new Intl.NumberFormat(appLanguage.current,{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format(paise/100);

  function configureOffers(prices) {
    order.hidden=buy.hidden=!prices;
    buy.disabled=true;
    for (const choice of choices) {
      const price = prices?.[choice.value];
      choice.disabled=!Number.isSafeInteger(price) || price<=0;
      choice.checked=false;
      choice.closest('label').querySelector('.report-view-price').textContent=choice.disabled ? '' : formatPrice(price);
    }
    previewPrices=prices ?? null;
    updateTotal();
    setText(buyState,prices ? '' : appLanguage.t('Follow-up purchases are coming soon.'));
  }

  function appendFinding(heading,body) {
    if (!heading && !body.trim()) return;
    const block=document.createElement(heading ? 'details' : 'section');
    block.className='report-view-finding';
    if (heading) {
      const label=document.createElement('summary');
      label.textContent=heading;
      block.append(label);
    }
    if (body.trim()) {
      const paragraph=document.createElement('p');
      paragraph.textContent=body.trim();
      block.append(paragraph);
    }
    findings.append(block);
  }

  function showSummary(summary) {
    setText(summaryState);
    retry.hidden=true;
    findings.replaceChildren();
    const blocks=summary.replace(/\*\*/g,'').split(/^#{1,3}[ \t]+(.+)$/m);
    appendFinding('',blocks[0]);
    for (let index=1;index<blocks.length;index+=2) appendFinding(blocks[index],blocks[index+1]);
  }

  function showChartFindings(chart,offer) {
    const sections = chart.timing ? [...chart.sections,{...chart.timing,topic:'timing',title:chart.timing.dates}] : chart.sections;
    findings.replaceChildren(...sections.map(({topic,label,title,reading,basis,reason,unlockQuestion,unlockLabel})=>{
      const card=document.createElement('details');
      card.className='report-topic-finding';
      card.dataset.topic=topic;
      card.open=topic==='personality';
      const summary=document.createElement('summary');
      const category=document.createElement('span');
      category.className='report-topic-label';
      category.textContent=label;
      const heading=document.createElement('strong');
      heading.textContent=title;
      summary.append(category,heading);
      const body=document.createElement('div');
      body.className='report-topic-body';
      const insight=document.createElement('p');
      insight.textContent=reading;
      const placement=document.createElement('p');
      placement.className='report-topic-basis';
      placement.textContent=reason ? basis+' '+reason : basis;
      body.append(insight,placement);
      if (unlockQuestion && unlockLabel) {
        const question=document.createElement('p');
        question.className='report-finding-question';
        question.textContent=unlockQuestion;
        const link=document.createElement('a');
        link.className='report-finding-unlock';
        link.href=upgrade.querySelector('a').href;
        link.textContent=unlockLabel;
        body.append(question,link);
      }
      card.append(summary,body);
      return card;
    }));
    upgrade.querySelector('p').textContent=chart.upgradePrompt ?? chart.question;
    upgrade.querySelector('p').lang=findings.lang;
    const original=upgradePrice.querySelector('del');
    original.textContent=offer?.originalLabel ?? '';
    original.hidden=!original.textContent;
    upgradePrice.querySelector('strong').textContent=offer?.amount>0 ? offer.label : '';
    upgradePrice.hidden=!(offer?.amount>0);
    upgrade.hidden=false;
  }

  async function loadSummary(entry) {
    retry.hidden=true;
    setText(summaryState,appLanguage.t('Preparing your report summary…'));
    try {
      const response = await requestJson(entry.endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:entry.controller.signal
      });
      if (active!==entry) return;
      if (!response.summary) throw new Error('Missing report summary');
      showSummary(response.summary);
    } catch {
      if (active!==entry) return;
      setText(summaryState,appLanguage.t('Your report summary is temporarily unavailable.'));
      retry.hidden=false;
    }
  }

  async function load(entry) {
    try {
      const {report,summary,summaryAvailable,findings:chart,upgrade:offer,previewPrices:prices}=await requestJson(entry.endpoint,{signal:entry.controller.signal});
      if (active!==entry) return;
      title.textContent=appLanguage.t(report.title);
      const pageCount=report.pages ? ' · '+appLanguage.t('{count} pages',{count:report.pages}) : '';
      const language=new Intl.DisplayNames([appLanguage.current],{type:'language'}).of(report.language);
      setText(subject,report.subjectName+' · '+language+pageCount);
      artwork.src=artByReport[report.type] ?? artByReport['vedic-life'];
      artwork.hidden=false;
      download.href=report.download;
      chat.href=reportChatHref(report.id);
      summarize.href=reportChatHref(report.id,true);
      summarize.hidden=false;
      const specialist=chatAstrologers.get(report.specialist);
      chat.querySelector('img').src=specialist.avatar;
      chat.querySelector('span').textContent=appLanguage.t('Ask {name}',{name:localizedAstrologerName(specialist)});
      setText(state);
      actions.hidden=main.hidden=false;
      configureOffers(prices);
      findings.lang=report.language;
      if (chart?.sections?.length) showChartFindings(chart,offer);
      else if (summary) showSummary(summary);
      else if (summaryAvailable) loadSummary(entry);
      else setText(summaryState,appLanguage.t('Your report summary is temporarily unavailable.'));
    } catch {
      if (active===entry) setText(state,appLanguage.t('Saved report unavailable.'));
    }
  }

  function render(visible,url,user) {
    page.hidden=!visible;
    const id=visible ? url.searchParams.get('view') : null;
    const key=visible ? JSON.stringify([id,user?.id,appLanguage.current]) : null;
    if (active?.key===key) return;
    active?.controller.abort();
    active=null;
    if (review.open) review.close();
    if (!visible) return;
    const entry={key,controller:new AbortController(),endpoint:'/api/birth-reports/'+encodeURIComponent(id)+'/summary'};
    active=entry;
    title.textContent=appLanguage.t('Your report');
    subject.hidden=artwork.hidden=actions.hidden=main.hidden=retry.hidden=summarize.hidden=upgrade.hidden=true;
    findings.replaceChildren();
    setText(summaryState);
    setText(state);
    signIn.hidden=Boolean(user);
    if (!/^[a-f0-9-]{36}$/i.test(id ?? '')) {
      signIn.hidden=true;
      setText(state,appLanguage.t('Saved report unavailable.'));
    } else if (!user) setText(state,appLanguage.t('Sign in to open your saved report.'));
    else {
      setText(state,appLanguage.t('Loading your report…'));
      load(entry);
    }
  }

  signIn.addEventListener('click',()=>withVerifiedAccount(renderSitePage));
  retry.addEventListener('click',()=>{if (active) loadSummary(active);});
  form.addEventListener('change',updateTotal);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const selected=updateTotal();
    if (!selected.length) return;
    const items=selected.map(choice=>{
      const item=document.createElement('li');
      item.textContent=choice.closest('label').querySelector('strong').textContent+' · '+formatPrice(previewPrices[choice.value]);
      return item;
    });
    page.querySelector('#report-view-order-items').replaceChildren(...items);
    page.querySelector('#report-view-review-total').textContent=total.textContent;
    review.showModal();
  });
  return {render};
})();
