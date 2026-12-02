import { mkdir, writeFile } from 'node:fs/promises';
import { analyseRahuKetu, buildRahuKetuPdf } from '../rahu-ketu-report.mjs';

const birth = { day:11, month:6, year:1981, hour:3, min:52, lat:9.36524, lon:78.83432, tzone:5.5, place:'Ramanathapuram, Tamil Nadu, India' };
const analysis = analyseRahuKetu({
  natalPlanets:[{name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo',nakshatra:'Hasta'},{name:'Rahu',sign:'Cancer',nakshatra:'Pushya'},{name:'Ketu',sign:'Capricorn',nakshatra:'Shravana'}],
  transitPlanets:[{name:'Rahu',sign:'Capricorn',nakshatra:'Dhanishta'},{name:'Ketu',sign:'Cancer',nakshatra:'Ashlesha'}],
  cycle:{
    useUpcoming:true,apiCalls:32,
    current:{start:'2025-05-18',end:'2026-12-05',rahu:{sign:'Aquarius'},ketu:{sign:'Leo'}},
    selected:{start:'2026-12-05',end:'2028-06-24',rahu:{sign:'Capricorn'},ketu:{sign:'Cancer'},stages:[
      {start:'2026-12-05',end:'2027-04-10',rahu:{sign:'Capricorn',nakshatra:'Dhanishta'},ketu:{sign:'Cancer',nakshatra:'Ashlesha'}},
      {start:'2027-04-10',end:'2027-11-23',rahu:{sign:'Capricorn',nakshatra:'Shravana'},ketu:{sign:'Cancer',nakshatra:'Pushya'}},
      {start:'2027-11-23',end:'2028-06-24',rahu:{sign:'Capricorn',nakshatra:'Uttara Ashadha'},ketu:{sign:'Cancer',nakshatra:'Punarvasu'}}
    ]}
  },
  dasha:{data:{dasha_periods:[{name:'Jupiter',start:'2014-05-31T00:00:00+05:30',end:'2030-05-31T00:00:00+05:30',antardasha:[{name:'Moon',start:'2025-09-30T00:00:00+05:30',end:'2027-01-30T00:00:00+05:30',pratyantardasha:[{name:'Venus',start:'2026-10-16T00:00:00+05:30',end:'2027-01-05T00:00:00+05:30'}]}]}]}},
  asOf:'5 December 2026'
});
const pdf = await buildRahuKetuPdf({name:'Vasanthkumar',birth,analysis});
const tamilPdf = await buildRahuKetuPdf({name:'Vasanthkumar',birth,analysis,language:'ta'});
await mkdir(new URL('../output/pdf/',import.meta.url),{recursive:true});
await writeFile(new URL('../output/pdf/astrovaish-rahu-ketu-sample.pdf',import.meta.url),pdf);
await writeFile(new URL('../output/pdf/astrovaish-rahu-ketu-tamil-sample.pdf',import.meta.url),tamilPdf);
console.log(`Generated English ${pdf.length} bytes and Tamil ${tamilPdf.length} bytes.`);
