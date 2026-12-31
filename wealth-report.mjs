const ORIGIN = 'https://pdf.divineapi.com';
const LANGUAGES = {en:'en',ta:'tm',hi:'hi',ml:'ml',te:'tl'};
const regionalBranding = {
  ml:{bio:'Astrovaish നൽകുന്ന വ്യക്തിഗത വൈദിക ജ്യോതിഷ റിപ്പോർട്ട്.',
    titles:{'vedic-life-report':'സമ്പൂർണ്ണ ജാതകം','wealth-finance-report':'സമ്പത്തും ധനകാര്യവും','marriage-love-life-report':'വിവാഹവും കുടുംബവും'}},
  te:{bio:'Astrovaish అందించే వ్యక్తిగత వైదిక జ్యోతిష నివేదిక.',
    titles:{'vedic-life-report':'పూర్తి జాతకం','wealth-finance-report':'సంపద, ఆర్థిక వ్యవహారాలు','marriage-love-life-report':'వివాహం, కుటుంబం'}}
};
const MAX_PDF_BYTES = 30 * 1024 * 1024;

export function divineWealthConfigured(env = process.env) {
  return Boolean(env.DIVINEAPI_ACCESS_TOKEN?.trim() && env.DIVINEAPI_API_KEY?.trim());
}

function reportUrl(value, path) {
  let url;
  try { url = new URL(value); } catch { /* Rejected below. */ }
  if (!url || url.origin !== ORIGIN || url.username || url.password || !path.test(url.pathname)) {
    throw new Error('The Wealth Report service returned an invalid report link.');
  }
  return url.href;
}

function pdfUrl(value) {
  return reportUrl(value, /^\/reports\/pdfs\/[a-z0-9-]+\.pdf$/i);
}

async function requestReport(url, options, fetchImpl) {
  const rejected=message=>Object.assign(new Error(message),{providerRejected:true});
  const response = await fetchImpl(url,{...options,redirect:'error',signal:AbortSignal.timeout(15_000)});
  if (response.status === 401 || response.status === 403) {
    throw rejected('Wealth Report credentials need access to the live PDF Reports API.');
  }
  if (response.status === 402) throw rejected('The Wealth Report provider has insufficient report credits.');
  if (response.status === 429) throw rejected('The Wealth Report service is busy. Please try again shortly.');
  if (response.status === 422) {
    const result = await response.json().catch(() => null);
    const details = Array.isArray(result?.details) ? result.details : [];
    if (details.some(detail => typeof detail === 'string' && /(?:mobile|phone)/i.test(detail))) {
      throw rejected('DivineAPI requires a company phone number to generate this PDF.');
    }
    throw rejected('DivineAPI rejected the Wealth Report details.');
  }
  if (!response.ok) throw new Error('The Wealth Report service could not complete this request.');
  return response.json();
}

export async function startDivineWealth({ birth, name, gender, language }, env = process.env, fetchImpl = fetch) {
  return startDivineReport({birth,name,gender,language},'wealth-finance-report','Astrovaish Wealth & Finance Report',env,fetchImpl);
}

export async function startDivineLife(profile,env=process.env,fetchImpl=fetch) {
  return startDivineReport(profile,'vedic-life-report','Astrovaish Full Horoscope',env,fetchImpl);
}

export function startDivineMarriage(profile,env=process.env,fetchImpl=fetch) {
  return startDivineReport(profile,'marriage-love-life-report','Astrovaish Marriage & Family',env,fetchImpl);
}

export function startDivineDoshas(profile,env=process.env,fetchImpl=fetch) {
  return startDivineReport({...profile,language:'en'},'comprehensive-dosha-remedies-report','Astrovaish Doshas & Remedies',env,fetchImpl);
}

async function startDivineReport({ birth, name, gender, language },reportType,reportName,env,fetchImpl) {
  if (!divineWealthConfigured(env)) throw new Error('The Wealth Report service is not configured yet.');
  if (!Object.hasOwn(LANGUAGES,language)) throw new Error('Choose a supported report language.');
  const branding = regionalBranding[language];
  const localizedTitle = branding?.titles[reportType];
  if (!birth.place || !['male','female'].includes(gender)) throw new Error('Save your birthplace and gender to create the Wealth Report.');
  const {day,month,year,hour,min,place,lat,lon,tzone} = birth;
  const result = await requestReport(ORIGIN+'/api/v1/reports/generate',{
    method:'POST',
    headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${env.DIVINEAPI_ACCESS_TOKEN.trim()}`, 'x-api-key':env.DIVINEAPI_API_KEY.trim() },
    body:JSON.stringify({
      report_type:reportType, full_name:name, gender, day, month, year, hour, min, sec:0,
      place,lat,lon,tzone,lan:LANGUAGES[language],
      remedy:reportType==='comprehensive-dosha-remedies-report' || reportType==='vedic-life-report'&&language!=='ta',
      company_name:'Astrovaish',company_url:'https://astrovaish.com',
      company_email:env.ASTROVAISH_COMPANY_EMAIL || 'contact@astrovaish.com',
      company_mobile:env.DIVINEAPI_COMPANY_MOBILE?.trim() || '',
      company_bio:branding?.bio ?? 'Personal Vedic astrology reports from Astrovaish.',
      footer_text:'Astrovaish',logo_url:'https://astrovaish.com/assets/report/ganesha-cover.png',
      report_name:localizedTitle ? 'Astrovaish · '+localizedTitle : reportName, background_color:'#FFFFFF',
      theme_color:'#9C681E', heading_color:'#514036', text_primary_color:'#433B35', text_secondary_color:'#62564D'
    })
  },fetchImpl);
  if (result.status === 'completed') return {pdfUrl:pdfUrl(result.pdfUrl)};
  if (result.status !== 'processing') throw new Error('The Wealth Report service could not start the report.');
  return {
    statusUrl:reportUrl(result.statusUrl,/^\/api\/v1\/reports\/[a-z0-9-]+\/status$/i),
    ...(result.pdfUrl ?
      {pendingPdfUrl:pdfUrl(result.pdfUrl)} : {})
  };
}

export async function refreshDivineWealth(job, fetchImpl = fetch) {
  if (job.pdfUrl) return job;
  const result = await requestReport(job.statusUrl,{method:'GET'},fetchImpl);
  if (result.status === 'processing') return job;
  if (result.status === 'completed') return {pdfUrl:pdfUrl(result.pdfUrl)};
  if (result.status === 'failed' || result.status === 'error') return {failed:true};
  throw new Error('The Wealth Report service returned an unknown report status.');
}

export async function downloadDivineWealth(job, fetchImpl = fetch) {
  const response = await fetchImpl(job.pdfUrl,{redirect:'error',signal:AbortSignal.timeout(20_000)});
  if (!response.ok || !response.body || !/^application\/pdf\b/i.test(response.headers.get('Content-Type') || '')) {
    throw Object.assign(new Error('The Wealth Report PDF is temporarily unavailable.'),{status:response.status});
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.length;
    if (bytes > MAX_PDF_BYTES) throw new Error('The Wealth Report PDF exceeds the download size limit.');
    chunks.push(chunk);
  }
  const pdf = Buffer.concat(chunks);
  if (pdf.subarray(0,5).toString() !== '%PDF-') throw new Error('The Wealth Report service returned an invalid PDF.');
  return pdf;
}
