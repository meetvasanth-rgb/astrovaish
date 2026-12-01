import { mkdir, writeFile } from 'node:fs/promises';
import { buildKundliPdf } from '../plain-report.mjs';

const birth = { day: 11, month: 6, year: 1981, hour: 3, min: 52, place: 'Ramanathapuram, Tamil Nadu, India', lat: 9.37158, lon: 78.83077, tzone: 5.5 };
const planetRows = [
  ['Ascendant', 'Aries', 1, 'Bharani', 25.35], ['Sun', 'Taurus', 2, 'Mrigashirsha', 26.33],
  ['Moon', 'Virgo', 6, 'Hasta', 12.71], ['Mars', 'Taurus', 2, 'Rohini', 10.47],
  ['Mercury', 'Gemini', 3, 'Ardra', 11.54], ['Jupiter', 'Virgo', 6, 'Uttara Phalguni', 7.15],
  ['Venus', 'Gemini', 3, 'Ardra', 13.33], ['Saturn', 'Virgo', 6, 'Uttara Phalguni', 9.43],
  ['Rahu', 'Cancer', 4, 'Pushya', 10.4], ['Ketu', 'Capricorn', 10, 'Shravana', 10.4]
];
const planets = planetRows.map(([name, sign, house, nakshatra, normDegree]) => ({ name, sign, house, nakshatra, normDegree }));
const chart = labels => labels.map((planet_small, index) => ({ sign: index + 1, planet_small }));
const majorPlanets = ['Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury', 'Ketu', 'Venus', 'Sun'];
const majorDates = [['Birth', '31-5-1989'], ['31-5-1989', '31-5-1996'], ['31-5-1996', '31-5-2014'], ['31-5-2014', '31-5-2030'], ['31-5-2030', '31-5-2049'], ['31-5-2049', '31-5-2066'], ['31-5-2066', '31-5-2073'], ['31-5-2073', '31-5-2093'], ['31-5-2093', '31-5-2099']];
const shadNames = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const signNames = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

const results = {
  astro_details: { ok: true, data: { ascendant: 'Aries', AscendantLord: 'Mars', sign: 'Virgo', SignLord: 'Mercury', Naksahtra: 'Hasta', Charan: 1 } },
  planets: { ok: true, data: planets },
  basic_panchang: { ok: true, data: { tithi: 'Shukla Navami', nakshatra: 'Hasta', yog: 'Vyatipata', karan: 'Kaulava', sunrise: '05:54', sunset: '18:34', day: 'Thursday', paksha: 'Shukla' } },
  'horo_chart/D9': { ok: true, data: chart(['Sun', '', 'Moon', 'Mars', '', 'Mercury', 'Venus', '', 'Jupiter', 'Saturn', 'Rahu', 'Ketu']) },
  'horo_chart/D2': { ok: true, data: chart(['Sun Moon', 'Mars', '', 'Mercury Venus', '', 'Jupiter', '', 'Saturn', 'Rahu', 'Ketu', '', 'Asc']) },
  'horo_chart/D7': { ok: true, data: chart(['Asc', 'Venus', 'Sun', '', 'Mars', 'Moon', '', 'Mercury', 'Jupiter', '', 'Saturn', 'Rahu Ketu']) },
  'horo_chart/D10': { ok: true, data: chart(['Mercury', 'Sun', 'Mars', '', 'Venus', 'Moon', 'Asc', '', 'Jupiter', 'Saturn', 'Rahu', 'Ketu']) },
  'horo_chart/D12': { ok: true, data: chart(['Asc', '', 'Sun Moon', 'Mars', 'Mercury', '', 'Venus', 'Jupiter', '', 'Saturn', 'Rahu', 'Ketu']) },
  current_vdasha: { ok: true, data: {
    major: { planet: 'Jupiter', start: '31-5-2014', end: '31-5-2030' },
    minor: { planet: 'Moon', start: '30-9-2025', end: '30-1-2027' },
    sub_minor: { planet: 'Venus', start: '16-10-2026', end: '5-1-2027' }
  } },
  major_vdasha: { ok: true, data: majorPlanets.map((planet, index) => ({ planet, start: majorDates[index][0], end: majorDates[index][1] })) },
  shadbala: { ok: true, data: shadNames.map((name, index) => ({ name, total_shadbala_rupa: 5.8 + index * .22, strength_percent_of_minimum: 92 + index * 5, is_strong: index !== 4 })) },
  bhavabala: { ok: true, data: { summary: { strongest_house_id: 3, weakest_house_id: 10 }, houses: signNames.map((bhava_sign, index) => ({ id: index + 1, name: `House ${index + 1}`, bhava_sign, total_bhavabala_rupa: 2.1 + index * .11, strength_percent_of_baseline: 68 + index * 2.3 })) } },
  sarvashtak: { ok: true, data: { ashtak_points: Object.fromEntries(signNames.map((sign, index) => [sign.toLowerCase(), { total: 22 + (index * 3) % 18 }])) } },
  kp_planets: { ok: true, data: planets.slice(1).map(item => ({ name: item.name, sign: item.sign, star_lord: item.nakshatra, sub_lord: ['Moon', 'Mars', 'Rahu'][item.house % 3] })) },
  kp_house_cusps: { ok: true, data: signNames.map((sign, index) => ({ house_id: index + 1, sign, star_lord: ['Venus', 'Mars', 'Jupiter'][index % 3], sub_lord: ['Mercury', 'Moon', 'Saturn'][index % 3] })) },
  major_yogini_dasha: { ok: true, data: ['Mangala', 'Pingala', 'Dhanya', 'Bhramari', 'Bhadrika', 'Ulka', 'Siddha', 'Sankata'].map((name, index) => ({ dasha_name: name, start: `${1981 + index * 5}`, end: `${1986 + index * 5}` })) },
  simple_manglik: { ok: true, data: { is_manglik: false, status: 'No strong Manglik indication in the primary calculation.' } },
  kalsarpa_details: { ok: true, data: { present: false, status: 'No complete Kaal Sarp configuration returned.' } }
};

await mkdir(new URL('../output/pdf/', import.meta.url), { recursive: true });
const pdf = await buildKundliPdf({ name: 'vasanthkumar', birth, results });
await writeFile(new URL('../output/pdf/astrovaish-plain-language-sample-kundli.pdf', import.meta.url), pdf);
