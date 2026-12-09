import {setTimeout as delay} from 'node:timers/promises';
import {PDFDocument} from 'pdf-lib';
import {signNames} from './kundli-timeline.mjs';

const api = 'https://api.sarvam.ai';
const jobs = '/translate/document/jobs';
const target = 'ta-IN';
const pdfType = 'application/pdf';

function signedUrl(value) {
  const parsed = new URL(value);
  const sarvamUrl = parsed.origin === api && parsed.pathname.startsWith('/translate/document/');
  const storageUrl = parsed.origin === 'https://saas-prod-studio-app.s3.amazonaws.com' &&
    parsed.pathname.startsWith('/translation-studio/');
  if ((!sarvamUrl && !storageUrl) || parsed.username || parsed.password) {
    throw new Error('Sarvam returned an unexpected document URL.');
  }
  return parsed;
}

export async function buildTranslatedKundli(pdf, options) {
  const translated = await translateKundliDocument(pdf,options);
  const document = await PDFDocument.load(translated);
  return {pdf:translated,pages:document.getPageCount()};
}

export async function translateKundliDocument(pdf, {
  key = process.env.SARVAM_API_KEY, fetchImpl = fetch,
  signal = AbortSignal.timeout(15 * 60_000), pollInterval = 12_000, onStage = () => {}
} = {}) {
  if (!key?.trim()) throw new Error('Set SARVAM_API_KEY before translating a PDF.');
  if (pdf.subarray(0,5).toString() !== '%PDF-') throw new Error('The source must be a PDF.');
  const send = async (url, options, stage) => {
    onStage(stage);
    let response;
    try {
      response = await fetchImpl(url,{...options,redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(60_000)])});
    } catch (error) {
      signal.throwIfAborted();
      throw new Error(`Sarvam ${stage} could not be reached.`,{cause:error});
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Sarvam ${stage} failed (HTTP ${response.status}).`);
    }
    return response;
  };
  const request = async (route, stage, method='GET', body) => {
    const headers = {'api-subscription-key':key,Accept:'application/json'};
    if (body) headers['Content-Type']='application/json';
    const response = await send(api+route,{headers,method,body:body && JSON.stringify(body)},stage);
    return response.json();
  };
  const job = await request(jobs,'create job','POST',{
    job_name:'Astrovaish Kundli translation',
    original_filename:'kundli.pdf',
    source_language_code:'en-IN',
    target_language_codes:[target],
    genre:'RELIGIOUS',
    use_native_numerals:false,
    style_guidelines:'Preserve the order and layout of headings, tables, charts and images. Copy every name, date, time, degree, coordinate and numerical value exactly. Translate the report without adding or omitting content.',
    language_specific_guidelines:{
      [target]:`Use clear Tamil and consistent Vedic astrology terms. Use these zodiac names in charts and interpretations: ${Object.entries(signNames).map(([en,ta])=>en+' = '+ta).join(', ')}. In astrology Cancer means கடகம்.`
    }
  });
  if (typeof job.job_id !== 'string' || !/^[\w-]+$/.test(job.job_id)) {
    throw new Error('Sarvam did not return a valid job ID.');
  }
  const path = `${jobs}/${job.job_id}`;
  const upload = await send(signedUrl(job.upload_url),{
    method:'PUT',headers:{'Content-Type':pdfType,'x-ms-blob-type':'BlockBlob'},body:pdf
  },'upload PDF');
  await upload.body?.cancel();
  await request(path+'/start','start translation','POST');
  while (true) {
    const status = await request(path+'/live-status','check translation');
    const translation = status.translations?.find(row=>row.target_language_code===target);
    if (translation?.state === 'Completed' && !(translation.pages_failed > 0)) break;
    if (['Completed','Failed','PartiallyCompleted','Cancelled','Canceled'].includes(status.job_state) ||
        ['Failed','PartiallyCompleted','Cancelled','Canceled'].includes(translation?.state)) {
      throw new Error('Sarvam did not translate every page of the PDF.');
    }
    await delay(pollInterval,undefined,{signal});
  }
  await request(path+`/export?lang=${target}`,'start PDF export','POST');
  while (true) {
    const exported = await request(path+`/export/status?lang=${target}`,'check PDF export');
    if (exported?.export_state === 'Failed') throw new Error('Sarvam could not export the Tamil PDF.');
    if (exported?.export_state === 'Completed') {
      const response = await send(signedUrl(exported.download_url),{},'download Tamil PDF');
      const translated = Buffer.from(await response.arrayBuffer());
      if (translated.subarray(0,5).toString() !== '%PDF-') throw new Error('Sarvam did not return a PDF.');
      return translated;
    }
    await delay(pollInterval,undefined,{signal});
  }
}
