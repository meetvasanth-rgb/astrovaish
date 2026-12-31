import {createHash,randomUUID} from 'node:crypto';
import {chartContext} from './ai-chat.mjs';
import {kundliPeriods,planetNames} from './kundli-timeline.mjs';
import {translateKundliPdf} from './kundli-translation.mjs';
import {renderPersonalKundli} from './kundli-pdf.mjs';
import {annualCopy} from './annual-horoscope.mjs';

const VERSION=1;
const TAMIL_LAYOUT_VERSION=4;
const jobs=new Map();
const jobLimit=4;
const jobLanguages=Object.keys(annualCopy);

export function kundliIdentity(profile,language,edition,upgradePrice){
  const {name,gender,birth,partner,chartLayout}=profile;
  const version=edition==='illustrated-horoscope-2027' ? 'vedic-pdf-2027-1'
    : language==='ta'?`ta-${TAMIL_LAYOUT_VERSION}-${edition??'full'}`:VERSION;
  const identity = partner ? [version,name,gender,birth,partner] : [version,name,gender,birth];
  if(chartLayout) identity.push(chartLayout);
  if(upgradePrice) identity.push([upgradePrice.regularPaise,upgradePrice.offerPaise]);
  return createHash('sha256').update(JSON.stringify(identity)).digest('hex');
}

export function findKundliJob(userId,language,identity){
  const job=jobs.get(`${userId}|${language}`);
  return job && (!identity||job.identity===identity)?job:null;
}

export function byKundliJobId(userId,id){
  return jobLanguages.map(language=>findKundliJob(userId,language)).find(job=>job?.id===id);
}

export function cancelKundliJobs(userId){
  for(const language of jobLanguages){
    findKundliJob(userId,language)?.controller.abort();
    jobs.delete(`${userId}|${language}`);
  }
}

export function startKundliJob(userId,language,profile,services){
  const slot=`${userId}|${language}`;
  const identity=kundliIdentity(profile,language,services.edition,services.upgradePrice);
  const prior=jobs.get(slot);
  if(prior?.status==='running'){
    if(prior.identity!==identity||prior.edition!==services.edition)throw new Error('A Kundli in this language is already being prepared.');
    return prior;
  }
  if([...jobs.values()].filter(job=>job.status==='running').length>=jobLimit)throw new Error('Kundli generation is busy. Please try again shortly.');
  const controller=new AbortController();
  const chapterOnly=services.edition==='chapter-1';
  const job={id:randomUUID(),identity,language,chapterOnly,edition:services.edition,controller,status:'running',subjectName:profile.name};
  jobs.set(slot,job);
  const localizedMatching = services.edition==='illustrated-matching' && ['ml','te'].includes(language);
  const localizedAnnual = services.edition==='illustrated-horoscope-2027' && language!=='en';
  const expiry=setTimeout(()=>controller.abort(),(language==='ta' || localizedMatching || localizedAnnual ? 25 : 12)*60_000);
  expiry.unref();
  (async()=>{
    try{
      const result=services.generate ? await services.generate(controller.signal) : await generateKundli();
      controller.signal.throwIfAborted();
      const completed={identity,id:job.id,subjectName:job.subjectName,...result};
      if(services.archive)await services.archive(completed);
      if(services.save)await services.save(completed);
      else job.pdf=result.pdf;
      job.pages=result.pages;
      job.status='ready';
    }catch(error){
      job.status='failed';
      job.error=controller.signal.aborted?'Kundli generation stopped. Please try again.':
        /^(?:The report |The 2027 horoscope |You have reached today|The Dasha|The calculation service|A Kundli paragraph|A section|Tamil translation|The Premium Kundli|AstrologyAPI|Premium report|Sarvam |Prokerala |DivineAPI )/.test(error.message)
          ?error.message:'The Kundli could not be completed. Please try again.';
    }finally {
      clearTimeout(expiry);
      const cleanup=setTimeout(()=>{if(jobs.get(slot)===job)jobs.delete(slot);},15*60_000);
      cleanup.unref();
    }
    async function generateKundli(){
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
      return renderPersonalKundli({language,name,birth,chart,schedule,providerPdf,translation,chartLayout:profile.chartLayout,
        chapterOnly,spacedLayout:Boolean(services.edition),navamsa:navamsa?.ok?navamsa.data:null});
    }
  })();
  return job;
}
