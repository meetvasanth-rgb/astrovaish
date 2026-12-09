import {hindiPlanets,hindiThemes} from './kundli-hindi.mjs';
import { dashaDate } from './ai-chat.mjs';

export const planetNames = {Sun:'சூரியன்',Moon:'சந்திரன்',Mars:'செவ்வாய்',Mercury:'புதன்',Jupiter:'குரு',Venus:'சுக்கிரன்',Saturn:'சனி',Rahu:'ராகு',Ketu:'கேது',Ascendant:'லக்னம்'};
export const signNames = {Aries:'மேஷம்',Taurus:'ரிஷபம்',Gemini:'மிதுனம்',Cancer:'கடகம்',Leo:'சிம்மம்',Virgo:'கன்னி',Libra:'துலாம்',Scorpio:'விருச்சிகம்',Sagittarius:'தனுசு',Capricorn:'மகரம்',Aquarius:'கும்பம்',Pisces:'மீனம்'};
const themes = [
  {titles:['Salaried work','சம்பளப் பணி'],houses:[10,6,11],readings:[
    ['Discuss role scope or responsibilities when you have results to show.','செய்த பணியின் முடிவுகளைத் தொகுத்து, பதவி அல்லது பொறுப்பு பற்றிப் பேசுங்கள்.'],
    ['Build skills and steady routines at work.','பணித் திறன்களையும் அன்றாட ஒழுங்கையும் மேம்படுத்துங்கள்.'],
    ['Check pay, workload and travel before accepting a change.','மாற்றத்தை ஏற்கும் முன் ஊதியம், வேலைச்சுமை, பயணம் ஆகியவற்றைப் பாருங்கள்.']]},
  {titles:['Business','சொந்தத் தொழில்'],houses:[3,7,10,11],readings:[
    ['Test a new offer with paying customers. Expand only when demand is consistent.','புதிய சேவையைப் பணம் செலுத்தும் வாடிக்கையாளர்களிடம் சோதியுங்கள். தேவை நிலைத்த பிறகு விரிவாக்குங்கள்.'],
    ['Improve repeat sales and operating routines. For a new venture, start with a small trial.','மீள் விற்பனையையும் பணிமுறையையும் மேம்படுத்துங்கள். புதிய தொழிலுக்கு சிறிய சோதனையுடன் தொடங்குங்கள்.'],
    ['Review collections, costs and each partner’s commitments before expanding.','விரிவாக்கத்துக்கு முன் வசூல், செலவு, கூட்டாளிகளின் பொறுப்புகளைச் சரிபாருங்கள்.']]},
  {titles:['Finances','வருமானமும் நிதியும்'],houses:[2,11],readings:[
    ['Review pricing or pay and compare the net income after costs.','விலை அல்லது ஊதியத்தை ஆய்வு செய்து, செலவுக்குப் பின் நிகர வருமானத்தை ஒப்பிடுங்கள்.'],
    ['Track income, recurring expenses and repayments regularly.','வருமானம், தொடர் செலவுகள், தவணைகளைத் தொடர்ந்து பதிவு செய்யுங்கள்.'],
    ['Review cash reserves and existing commitments before adding expenses.','புதிய செலவுக்கு முன் கையிருப்பையும் ஏற்கெனவே உள்ள பொறுப்புகளையும் பாருங்கள்.']]},
  {titles:['Marriage and relationships','திருமணமும் உறவுகளும்'],houses:[2,5,7],readings:[
    ['Talk about expectations and the commitments you can both sustain.','இருவரின் எதிர்பார்ப்புகளையும் நிறைவேற்றக்கூடிய பொறுப்புகளையும் பேசுங்கள்.'],
    ['Set aside time for regular conversations and share household responsibilities.','தொடர்ந்து பேசுவதற்கு நேரம் ஒதுக்கி, வீட்டுப் பொறுப்புகளைப் பகிருங்கள்.'],
    ['Give disagreements time to settle and check assumptions before deciding.','கருத்து வேறுபாடுகள் அடங்க நேரம் கொடுத்து, முடிவுக்கு முன் புரிதலைச் சரிபாருங்கள்.']]},
  {titles:['Home, land and property','வீடு, நிலம் மற்றும் சொத்து'],houses:[4,2,11],readings:[
    ['Compare suitable properties and negotiate after checking documents and costs.','ஆவணங்களையும் செலவையும் பார்த்த பின் பொருத்தமான சொத்துகளை ஒப்பிட்டு விலை பேசுங்கள்.'],
    ['Review permissions, maintenance and total cost over time.','அனுமதி, பராமரிப்பு, நீண்டகால மொத்தச் செலவு ஆகியவற்றைப் பாருங்கள்.'],
    ['Check title and repayments carefully. For a rental property, budget for vacancy.','உரிமைப் பத்திரம், தவணை ஆகியவற்றைச் சரிபாருங்கள். வாடகை இடம் காலியாக இருக்கும் காலத்தையும் கணக்கிடுங்கள்.']]}
];

function monthShift(time, months) {
  const date = new Date(time);
  const shifted = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+months,1));
  const days = new Date(Date.UTC(shifted.getUTCFullYear(),shifted.getUTCMonth()+1,0)).getUTCDate();
  shifted.setUTCDate(Math.min(days,date.getUTCDate()));
  return +shifted;
}

export function duration(from, to, language) {
  const a = new Date(from);
  const b = new Date(to);
  let months = (b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();
  if (monthShift(from,months)>to) months--;
  const values = [Math.floor(months/12),months%12,(to-monthShift(from,months))/86400000];
  const suffix = language==='ta'?[' ஆ',' மா',' நா']:language==='hi'?[' वर्ष',' माह',' दिन']:['y','m','d'];
  return values.map((n,i)=>n?`${n}${suffix[i]}`:'').filter(Boolean).join(' ') || `0${suffix[2]}`;
}

export function dateLabel(time, language) {
  return new Intl.DateTimeFormat(language==='ta'?'ta-IN':language==='hi'?'hi-IN':'en-GB',{
    day:'numeric',month:'short',year:'numeric',timeZone:'UTC',numberingSystem:'latn'
  }).format(time);
}

export async function kundliPeriods(birth, provider, now=new Date()) {
  const localDate=new Date(+now+Number(birth.tzone??0)*3600000);
  const from = Date.parse(localDate.toISOString().slice(0,10));
  const to = monthShift(from,120);
  const major = await provider('major_vdasha',birth);
  if (!major.ok || !Array.isArray(major.data)) throw new Error('The Dasha schedule could not be calculated.');
  const active = major.data.filter(row=>Object.hasOwn(planetNames,row.planet) &&
    row.planet!=='Ascendant' && dashaDate(row.end)>from && dashaDate(row.start)<to);
  const periods = (await Promise.all(active.map(async row=>{
    const result=await provider(`sub_vdasha/${row.planet.toLowerCase()}`,birth);
    if (!result.ok || !Array.isArray(result.data)) throw new Error('The Dasha sub-period schedule is unavailable.');
    return result.data.filter(minor=>Object.hasOwn(planetNames,minor.planet)&&minor.planet!=='Ascendant')
      .map(minor=>({major:row.planet,minor:minor.planet,
        start:Math.max(from,dashaDate(row.start),dashaDate(minor.start)),
        end:Math.min(to,dashaDate(row.end),dashaDate(minor.end))}))
      .filter(period=>period.start<period.end);
  }))).flat().sort((a,b)=>a.start-b.start);
  if (!periods.length || periods[0].start!==from || periods.at(-1).end!==to ||
      periods.some((p,i)=>i>0&&periods[i-1].end!==p.start)) throw new Error('The Dasha schedule does not cover the full ten years.');
  return {from,to,periods};
}

export function timelineThemes(chart, language) {
  const index=language==='ta'?1:0;
  return themes.map((topic,i)=>{
    const houses=topic.houses.map(n=>chart.derived_vedic_chart.houses[n-1]);
    return {
      title:language==='hi'?hindiThemes[i][0]:topic.titles[index],
      read(period) {
        const planet=chart.natal_planets.find(p=>p.planet===period.minor);
        const house=planet?.house;
        const supports=houses.some(row=>row.lord===period.minor||row.number===house);
        const watch=[6,8,12].includes(house);
        const rating=supports&&!watch?0:watch&&!supports?2:1;
        const planetLabel=index?planetNames[period.minor]:period.minor;
        const reason=house ? (language==='hi'? `${hindiPlanets[period.minor]} जन्म कुंडली के भाव ${house} में है।` : index
          ? `${planetLabel} பிறப்புக் கட்டத்தில் ${house}ஆம் வீட்டில் உள்ளார்.`
          : `${planetLabel} occupies natal house ${house}.`) : '';
        return {rating,reason,action:language==='hi'?hindiThemes[i][1][rating]:topic.readings[rating][index]};
      }
    };
  });
}
