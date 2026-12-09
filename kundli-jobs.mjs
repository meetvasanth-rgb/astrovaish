import {createHash,randomUUID} from 'node:crypto';
import {chartContext} from './ai-chat.mjs';
import {kundliPeriods,planetNames} from './kundli-timeline.mjs';
import {translateKundliPdf} from './kundli-translation.mjs';
import {renderPersonalKundli} from './kundli-pdf.mjs';

const VERSION=1;
const TAMIL_LAYOUT_VERSION=3;
const jobs=new Map();
const jobLimit=4;

export function kundliIdentity(profile,language,edition){
  const {name,gender,birth}=profile;
  const version=language==='ta'?(edition?`ta-${TAMIL_LAYOUT_VERSION}-${edition}`:VERSION+1):VERSION;
  return createHash('sha256').update(JSON.stringify([version,name,gender,birth])).digest('hex');
}

export function findKundliJob(userId,language,identity){
  const job=jobs.get(`${userId}|${language}`);
  return job && (!identity||job.identity===identity)?job:null;
}

export function byKundliJobId(userId,id){
  return ['en','ta','hi'].map(language=>findKundliJob(userId,language)).find(job=>job?.id===id);
}

export function cancelKundliJobs(userId){
  for(const language of ['en','ta','hi']){
    findKundliJob(userId,language)?.controller.abort();
    jobs.delete(`${userId}|${language}`);
  }
}

export function startKundliJob(userId,language,profile,services){
  const slot=`${userId}|${language}`;
  const identity=kundliIdentity(profile,language,services.edition);
  const prior=jobs.get(slot);
  if(prior?.status==='running'){
    if(prior.identity!==identity)throw new Error('A Kundli in this language is already being prepared.');
    return prior;
  }
  if([...jobs.values()].filter(job=>job.status==='running').length>=jobLimit)throw new Error('Kundli generation is busy. Please try again shortly.');
  const controller=new AbortController();
  const chapterOnly=services.edition==='chapter-1';
  const job={id:randomUUID(),identity,language,chapterOnly,controller,status:'running'};
  jobs.set(slot,job);
  const expiry=setTimeout(()=>controller.abort(),(language==='ta'?25:12)*60_000);
  expiry.unref();
  (async()=>{
    try{
      const {birth,name}=profile;
      const [natal,schedule,navamsa]=await Promise.all([
        services.provider('planets',birth),kundliPeriods(birth,services.provider),
        language==='ta'?services.provider('horo_chart/D9',birth).catch(()=>null):null
      ]);
      const chart=chartContext(natal.data,null);
      if(!natal.ok||!chart.ascendant||Object.keys(planetNames).some(planet=>planet!=='Ascendant'&&!chart.natal_planets.some(row=>row.planet===planet)))
        throw new Error('The calculation service returned an incomplete birth chart.');
      chart.ascendant.planet='Ascendant';
      controller.signal.throwIfAborted();
      const providerPdf=await services.source(controller.signal);
      const translation=language==='ta'?await translateKundliPdf(providerPdf,profile,{
        key:services.sarvamKey,signal:controller.signal,chapterOnly
      }):null;
      controller.signal.throwIfAborted();
      const {pdf,pages}=await renderPersonalKundli({language,name,birth,chart,schedule,providerPdf,translation,
        chapterOnly,spacedLayout:Boolean(services.edition),navamsa:navamsa?.ok?navamsa.data:null});
      controller.signal.throwIfAborted();
      if(services.save)await services.save({identity,id:job.id,pdf,pages});
      else job.pdf=pdf;
      job.pages=pages;
      job.status='ready';
    }catch(error){
      job.status='failed';
      job.error=controller.signal.aborted?'Kundli generation stopped. Please try again.':
        /^(?:The Dasha|The calculation service|A Kundli paragraph|A section|Tamil translation|The Premium Kundli|AstrologyAPI|Premium report|Sarvam )/.test(error.message)
          ?error.message:'The Kundli could not be completed. Please try again.';
    }finally {
      clearTimeout(expiry);
      const cleanup=setTimeout(()=>{if(jobs.get(slot)===job)jobs.delete(slot);},15*60_000);
      cleanup.unref();
    }
  })();
  return job;
}
