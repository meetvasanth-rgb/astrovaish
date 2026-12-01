import { mkdir, writeFile } from 'node:fs/promises';
import { analyseRahuKetu, buildRahuKetuPdf } from '../rahu-ketu-report.mjs';

const birth = { day:11, month:6, year:1981, hour:3, min:52, lat:9.36524, lon:78.83432, tzone:5.5, place:'Ramanathapuram, Tamil Nadu, India' };
const analysis = analyseRahuKetu({
  natalPlanets:[{name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo',nakshatra:'Hasta'}],
  transitPlanets:[{name:'Rahu',sign:'Capricorn',nakshatra:'Dhanishta'},{name:'Ketu',sign:'Cancer',nakshatra:'Ashlesha'}],
  asOf:'5 December 2026'
});
const pdf = await buildRahuKetuPdf({name:'Vasanthkumar',birth,analysis});
await mkdir(new URL('../output/pdf/',import.meta.url),{recursive:true});
await writeFile(new URL('../output/pdf/astrovaish-rahu-ketu-sample.pdf',import.meta.url),pdf);
console.log(`Generated ${pdf.length} bytes.`);
