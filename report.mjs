import {registerReportBodyFonts} from './report-body-fonts.mjs';
import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const COLORS = { ink: '#5b4336', muted: '#806f64', gold: '#b57b20', paleGold: '#f8ecd1', teal: '#347a73', paleTeal: '#eaf5f1', line: '#e3d5c2', paper: '#fffdf8', rose: '#f7e6df' };
const ganeshaBytes = readFileSync(fileURLToPath(new URL('./assets/report/ganesha-cover.png', import.meta.url)));
const suryaBytes = readFileSync(fileURLToPath(new URL('./assets/report/surya-medallion.png', import.meta.url)));
const GANESHA_ART = ganeshaBytes.buffer.slice(ganeshaBytes.byteOffset, ganeshaBytes.byteOffset + ganeshaBytes.byteLength);
const SURYA_ART = suryaBytes.buffer.slice(suryaBytes.byteOffset, suryaBytes.byteOffset + suryaBytes.byteLength);
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const CHART_CELLS = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1]];

function clean(value, fallback = '-') {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).replace(/[\u2010-\u2015]/g, '-');
}

function dateLabel(birth) {
  return `${String(birth.day).padStart(2, '0')}/${String(birth.month).padStart(2, '0')}/${birth.year}`;
}

function timeLabel(birth) {
  return `${String(birth.hour).padStart(2, '0')}:${String(birth.min).padStart(2, '0')}`;
}

function degreeLabel(planet) {
  const value = planet?.local_degree ?? planet?.normDegree ?? planet?.fullDegree ?? planet?.degree;
  if (value === undefined || value === null || value === '') return '-';
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toFixed(2)} deg` : clean(value);
}

function addPage(doc, kicker, title, intro) {
  doc.addPage();
  doc.fillColor(COLORS.gold).font('ReportLatinBold').fontSize(9).text(kicker.toUpperCase(), 46, 44, { characterSpacing: 1.5, width: 503, lineBreak: false });
  doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(27).text(title, 46, 63, { width: 503, lineBreak: false });
  doc.moveTo(46, 101).lineTo(549, 101).lineWidth(1).strokeColor(COLORS.gold).stroke();
  if (intro) doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(9.5).text(intro, 46, 116, { width: 503, lineGap: 3 });
  doc.y = intro ? 157 : 119;
}

function infoGrid(doc, entries, startY = doc.y) {
  const width = 244;
  const height = 54;
  entries.forEach(([label, value], index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = 46 + col * 259;
    const y = startY + row * 66;
    doc.roundedRect(x, y, width, height, 6).fillAndStroke(index % 3 === 0 ? COLORS.paleGold : COLORS.paper, COLORS.line);
    doc.fillColor(COLORS.muted).font('ReportLatinBold').fontSize(7).text(label.toUpperCase(), x + 12, y + 10, { characterSpacing: 0.7 });
    doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(12).text(clean(value), x + 12, y + 27, { width: width - 24, ellipsis: true });
  });
  doc.y = startY + Math.ceil(entries.length / 2) * 66;
}

function section(doc, title, subtitle) {
  doc.fillColor(COLORS.teal).font('ReportLatinBold').fontSize(13).text(title, 46, doc.y);
  if (subtitle) doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(8).text(subtitle, 46, doc.y + 3, { align: 'right', width: 503 });
  doc.moveDown(0.55);
  doc.moveTo(46, doc.y).lineTo(549, doc.y).strokeColor(COLORS.line).stroke();
  doc.moveDown(0.8);
}

function drawPlanetTable(doc, planets) {
  const columns = [46, 134, 214, 276, 332, 448, 549];
  const headers = ['Body', 'Sign', 'House', 'Degree', 'Nakshatra', 'Status'];
  const headerY = doc.y;
  doc.rect(46, headerY, 503, 27).fillAndStroke(COLORS.paleGold, COLORS.gold);
  headers.forEach((header, index) => doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(7).text(header.toUpperCase(), columns[index] + 7, headerY + 10, { width: columns[index + 1] - columns[index] - 12 }));
  let y = headerY + 27;
  for (const [index, planet] of planets.entries()) {
    if (y > 742) {
      addPage(doc, '03 / Planetary positions', 'Planetary positions continued');
      y = doc.y;
    }
    const retrograde = planet.isRetro === 'true' || planet.isRetro === true || planet.retro === 'true' || planet.retro === true;
    const values = [planet.name, planet.sign, planet.house, degreeLabel(planet), planet.nakshatra, retrograde ? 'Retrograde' : 'Direct'];
    doc.rect(46, y, 503, 31).fill(index % 2 ? COLORS.paper : '#f5f7f6');
    values.forEach((value, col) => doc.fillColor(COLORS.ink).font(col === 0 ? 'ReportLatinBold' : 'ReportLatin').fontSize(8).text(clean(value), columns[col] + 7, y + 11, { width: columns[col + 1] - columns[col] - 12, ellipsis: true }));
    doc.moveTo(46, y + 31).lineTo(549, y + 31).strokeColor(COLORS.line).stroke();
    y += 31;
  }
  doc.y = y + 10;
}

function drawSouthIndianChart(doc, planets) {
  const x = 83;
  const y = doc.y;
  const cell = 107;
  const bySign = new Map(SIGNS.map(sign => [sign, []]));
  for (const planet of planets) {
    const list = bySign.get(clean(planet.sign));
    if (list) list.push(clean(planet.chartLabel ?? planet.name).slice(0, 18).toUpperCase());
  }
  for (let i = 0; i < SIGNS.length; i += 1) {
    const [cx, cy] = CHART_CELLS[i];
    const px = x + cx * cell;
    const py = y + cy * cell;
    doc.rect(px, py, cell, cell).fillAndStroke(i % 2 ? COLORS.paper : '#f7f1e6', COLORS.gold);
    doc.fillColor(COLORS.gold).font('ReportLatinBold').fontSize(8).text(SIGNS[i].toUpperCase(), px + 8, py + 8, { width: cell - 16 });
    doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(10).text((bySign.get(SIGNS[i]) || []).join('  ') || '-', px + 8, py + 35, { width: cell - 16, lineGap: 4 });
  }
  doc.rect(x + cell, y + cell, cell * 2, cell * 2).fillAndStroke(COLORS.paleTeal, COLORS.gold);
  doc.fillColor(COLORS.teal).font('ReportLatinBold').fontSize(21).text('Rasi', x + cell, y + cell + 73, { width: cell * 2, align: 'center' });
  doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(8).text('South Indian format', x + cell, y + cell + 105, { width: cell * 2, align: 'center' });
  doc.y = y + cell * 4 + 12;
}

function dashaCard(doc, label, period, y) {
  doc.roundedRect(46, y, 503, 70, 7).fillAndStroke(COLORS.paleTeal, COLORS.line);
  doc.fillColor(COLORS.teal).font('ReportLatinBold').fontSize(8).text(label.toUpperCase(), 61, y + 13, { characterSpacing: 0.8 });
  doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(20).text(clean(period?.planet), 61, y + 29);
  doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(9).text(`${clean(period?.start, '?')} to ${clean(period?.end, '?')}`, 240, y + 34, { width: 290, align: 'right' });
}

function interpretation(doc, title, text) {
  const y = doc.y;
  const height = doc.heightOfString(text, { width: 475, lineGap: 4 }) + 46;
  doc.roundedRect(46, y, 503, height, 7).fillAndStroke(COLORS.paper, COLORS.line);
  doc.fillColor(COLORS.gold).font('ReportLatinBold').fontSize(10).text(title, 60, y + 13);
  doc.fillColor(COLORS.ink).font('ReportLatin').fontSize(9.5).text(text, 60, y + 31, { width: 475, lineGap: 4 });
  doc.y = y + height + 12;
}

function dataOf(results, key) {
  return results[key]?.ok ? results[key].data : null;
}

function valueOf(object, keys, fallback = '-') {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null && object?.[key] !== '') return object[key];
  }
  return fallback;
}

function tablePage(doc, kicker, title, intro, headers, rows, widths) {
  addPage(doc, kicker, title, intro);
  const x = 46;
  const totalWidth = 503;
  const resolved = widths || headers.map(() => totalWidth / headers.length);
  let y = doc.y;
  doc.rect(x, y, totalWidth, 28).fillAndStroke(COLORS.paleGold, COLORS.gold);
  let cursor = x;
  headers.forEach((header, index) => {
    doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(7).text(clean(header).toUpperCase(), cursor + 7, y + 10, { width: resolved[index] - 12, ellipsis: true });
    cursor += resolved[index];
  });
  y += 28;
  const visibleRows = rows.length ? rows.slice(0, 16) : [['No calculation data returned for this section.']];
  visibleRows.forEach((row, rowIndex) => {
    const values = Array.isArray(row) ? row : [row];
    doc.rect(x, y, totalWidth, 31).fill(rowIndex % 2 ? COLORS.paper : '#f5f7f6');
    let cellX = x;
    headers.forEach((_, index) => {
      doc.fillColor(COLORS.ink).font(index === 0 ? 'ReportLatinBold' : 'ReportLatin').fontSize(8).text(clean(values[index]), cellX + 7, y + 10, { width: resolved[index] - 12, ellipsis: true });
      cellX += resolved[index];
    });
    doc.moveTo(x, y + 31).lineTo(x + totalWidth, y + 31).strokeColor(COLORS.line).stroke();
    y += 31;
  });
  doc.y = y + 10;
}

function chartPlanets(data) {
  if (!Array.isArray(data)) return [];
  const output = [];
  data.forEach((entry, index) => {
    const rawSign = valueOf(entry, ['sign_name', 'signName', 'rashi', 'sign'], index + 1);
    const number = Number(rawSign);
    const sign = Number.isFinite(number) ? SIGNS[(Math.max(1, number) - 1) % 12] : clean(rawSign);
    const label = valueOf(entry, ['planet_small', 'planet', 'planets', 'planet_names', 'name'], '-');
    const chartLabel = Array.isArray(label) ? label.join(' ') : clean(label);
    if (chartLabel !== '-') output.push({ name: chartLabel, chartLabel, sign });
  });
  return output;
}

function objectSummary(value) {
  if (!value) return 'No data returned.';
  if (typeof value === 'string') return clean(value);
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const entries = Object.entries(value).filter(([, item]) => ['string', 'number', 'boolean'].includes(typeof item)).slice(0, 8);
  return entries.length ? entries.map(([key, item]) => `${key.replaceAll('_', ' ')}: ${clean(item)}`).join(' | ') : 'Detailed calculation returned; see the raw response in the web interface.';
}

const PLANET_GUIDANCE = {
  Ascendant: ['Identity and approach', 'The ascendant describes the visible style of meeting life and establishes the house sequence.', 'Read its sign together with the condition of its ruling planet.'],
  Sun: ['Purpose and vitality', 'The Sun describes identity, confidence, authority and the wish to contribute.', 'Its house shows where clarity and responsible leadership are developed.'],
  Moon: ['Mind and emotional rhythm', 'The Moon reflects habits, responsiveness, memory and the way security is cultivated.', 'Its nakshatra and dasha sequence add timing and nuance.'],
  Mars: ['Drive and decisive action', 'Mars describes courage, assertion, competition and the handling of friction.', 'Constructive expression requires direction rather than impulsiveness.'],
  Mercury: ['Learning and communication', 'Mercury describes analysis, speech, trade, adaptability and practical intelligence.', 'Its sign and house show the preferred style and field of problem-solving.'],
  Jupiter: ['Growth and judgment', 'Jupiter describes meaning, counsel, ethics, expansion and the ability to see a wider pattern.', 'Strength and house rulership determine where opportunity is best supported.'],
  Venus: ['Values and relationship', 'Venus describes attraction, harmony, aesthetics, agreement and the use of resources.', 'Its condition helps frame relationship style without guaranteeing outcomes.'],
  Saturn: ['Structure and maturity', 'Saturn describes duty, endurance, boundaries, delay and the rewards of sustained effort.', 'Its placement often develops through patience and repeated practice.'],
  Rahu: ['Amplification and appetite', 'Rahu highlights experimentation, ambition and unfamiliar territory that can become absorbing.', 'Balance comes from testing desire against long-term values.'],
  Ketu: ['Release and refinement', 'Ketu highlights detachment, inherited skill and areas that may feel complete yet require integration.', 'Its axis with Rahu is read as one developmental pattern.']
};

const HOUSE_GUIDANCE = [
  ['Self and direction', 'Identity, physical presence, initiative and the overall orientation of the chart.'],
  ['Resources and speech', 'Family resources, accumulated wealth, food, values and the use of voice.'],
  ['Effort and communication', 'Skills, courage, writing, short journeys, siblings and self-directed effort.'],
  ['Home and inner foundation', 'Home, property, mother figures, education and emotional rootedness.'],
  ['Creativity and discernment', 'Study, children, creativity, intelligence, romance and meaningful expression.'],
  ['Work and problem-solving', 'Daily service, health routines, competition, obstacles and practical improvement.'],
  ['Partnership and exchange', 'Marriage, business alliances, contracts, negotiation and one-to-one relationships.'],
  ['Change and shared matters', 'Transformation, longevity, research, vulnerability, inheritance and shared resources.'],
  ['Meaning and higher learning', 'Belief, teachers, ethics, long journeys, philosophy and accumulated merit.'],
  ['Career and responsibility', 'Public role, vocation, authority, achievement and visible contribution.'],
  ['Networks and gains', 'Friends, communities, ambitions, income from work and long-range objectives.'],
  ['Rest and release', 'Solitude, sleep, expenses, foreign settings, contemplation and completion.']
];

export async function buildKundliPdf({ name = 'Astrovaish Client', birth, results }) {
  const detail = results.astro_details?.data || {};
  const planets = Array.isArray(results.planets?.data) ? results.planets.data : [];
  const periods = results.current_vdasha?.data || {};
  const moon = planets.find(planet => clean(planet.name).toLowerCase() === 'moon') || {};
  const asc = planets.find(planet => clean(planet.name).toLowerCase() === 'ascendant') || {};
  const doc = new PDFDocument({ size: 'A4', margin: 46, bufferPages: true, info: { Title: `${name} - Kundli Report`, Author: 'Astrovaish', Subject: 'Vedic astrology calculation report' } });
  registerReportBodyFonts(doc);
  const chunks = [];
  doc.on('data', chunk => chunks.push(chunk));
  const complete = new Promise((resolve, reject) => { doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject); });

  doc.rect(0, 0, 595.28, 841.89).fill(COLORS.paper);
  doc.roundedRect(26, 25, 543, 792, 14).lineWidth(1).strokeColor(COLORS.gold).stroke();
  doc.circle(78, 72, 115).fill(COLORS.paleGold);
  doc.circle(535, 770, 125).fill(COLORS.paleTeal);
  doc.fillColor(COLORS.gold).font('ReportLatinBold').fontSize(12).text('ASTROVAISH', 46, 52, { characterSpacing: 3 });
  doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(45).text('Vedic Kundli', 46, 158);
  doc.fillColor(COLORS.gold).font('ReportLatinItalic').fontSize(28).text('Calculation Report', 46, 210);
  doc.image(GANESHA_ART, 272, 82, { fit: [270, 420], align: 'center', valign: 'center' });
  doc.moveTo(46, 286).lineTo(256, 286).lineWidth(1).strokeColor(COLORS.gold).stroke();
  doc.fillColor(COLORS.ink).font('ReportLatinBold').fontSize(18).text(clean(name), 46, 312, { width: 220 });
  doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(11).text(`${dateLabel(birth)}  |  ${timeLabel(birth)}  |  UTC${birth.tzone >= 0 ? '+' : ''}${birth.tzone}`, 46, 345, { width: 220 });
  doc.fillColor(COLORS.muted).fontSize(9).text(`Latitude ${birth.lat}  |  Longitude ${birth.lon}`, 46, 372, { width: 220 });
  doc.fillColor(COLORS.gold).font('ReportLatinBold').fontSize(9).text('SIDEREAL  /  VEDIC  /  EXPERIMENTAL REPORT', 46, 726, { characterSpacing: 1.3 });
  doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(8).text('Calculated with AstrologyAPI. Interpretive text is educational and should not replace professional, medical, legal or financial advice.', 46, 754, { width: 430, lineGap: 3 });

  addPage(doc, 'Report guide', 'Contents and calculation map', 'This expanded edition separates calculation tables from interpretive guidance so every conclusion can be traced back to a chart factor.');
  doc.image(SURYA_ART, 440, 635, { fit: [92, 92], align: 'center', valign: 'center' });
  infoGrid(doc, [
    ['01', 'Birth foundation'], ['02', 'Panchang'], ['03', 'Rasi and divisional charts'], ['04', 'Planetary positions'],
    ['05', 'Strength and Ashtakavarga'], ['06', 'KP planets and cusps'], ['07', 'Vimshottari and Yogini dashas'], ['08', 'Dosha checks'],
    ['09', 'Planet guidance'], ['10', 'Twelve-house guide'], ['11', 'Calculation notes'], ['Cache', '24 hours in server memory']
  ]);

  addPage(doc, '01 / Foundation', 'Birth details and chart signature', 'The calculation inputs and headline placements used throughout this report. Small changes to time, timezone or coordinates can change sensitive chart factors.');
  infoGrid(doc, [
    ['Name', name], ['Date of birth', dateLabel(birth)], ['Time of birth', `${timeLabel(birth)} (UTC${birth.tzone >= 0 ? '+' : ''}${birth.tzone})`], ['Coordinates', `${birth.lat}, ${birth.lon}`],
    ['Ascendant', detail.ascendant ?? asc.sign], ['Moon sign', detail.sign ?? moon.sign], ['Nakshatra', detail.Naksahtra ?? moon.nakshatra], ['Pada / Charan', detail.Charan ?? '-']
  ]);
  doc.moveDown(0.5);
  section(doc, 'Chart signature');
  interpretation(doc, 'Aries ascendant', 'An Aries ascendant places Mars at the helm of the natal chart. The chart is read through initiative, direct action and the way personal drive is expressed across the houses.');
  interpretation(doc, 'Virgo Moon', 'A Virgo Moon describes an observant emotional style that processes experience through analysis, service and practical improvement. The full meaning depends on aspects, dignity and dasha timing.');
  interpretation(doc, `${clean(detail.Naksahtra ?? moon.nakshatra)} nakshatra`, `The Moon's nakshatra refines temperament and supplies the starting point for Vimshottari dasha. This report records Pada ${clean(detail.Charan)} from the calculation response.`);

  addPage(doc, '02 / Rasi chart', 'Planetary map', 'A South Indian sign-fixed view. Planet abbreviations are placed in their calculated signs; houses begin from the ascendant sign.');
  drawSouthIndianChart(doc, planets);
  doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(8).text('ASC = Ascendant. RAH and KET are the lunar nodes. This diagram is a sign map; the following table is the authoritative numeric listing.', 83, doc.y, { width: 428, align: 'center', lineGap: 3 });

  addPage(doc, '03 / Graha', 'Planetary positions', 'Sidereal sign, house, degree and nakshatra values returned for this birth input.');
  drawPlanetTable(doc, planets);

  addPage(doc, '04 / Dasha', 'Current Vimshottari periods', 'Vimshottari dasha organizes life into nested planetary periods. Dates below are provider-returned values for the calculation date.');
  let dashaY = doc.y;
  dashaCard(doc, 'Mahadasha', periods.major, dashaY);
  dashaY += 84;
  dashaCard(doc, 'Antardasha', periods.minor, dashaY);
  dashaY += 84;
  dashaCard(doc, 'Pratyantardasha', periods.sub_minor, dashaY);
  doc.y = dashaY + 97;
  section(doc, 'How to read the sequence');
  interpretation(doc, 'Major period', 'The Mahadasha is the broad background cycle. Its results are judged through the ruling planet, its house ownership, placement, dignity, aspects and supporting divisional charts.');
  interpretation(doc, 'Nested periods', 'Antardasha and Pratyantardasha narrow the timing. A useful interpretation considers all active rulers together rather than treating any single label as a guaranteed event.');

  const panchang = dataOf(results, 'basic_panchang') || {};
  addPage(doc, '05 / Panchang', 'Panchang and birth-day qualities', 'The Panchang describes the lunar day, constellation and supporting calendar factors at birth. Field names are preserved from the provider response where available.');
  infoGrid(doc, [
    ['Tithi', valueOf(panchang, ['tithi', 'tithi_name'], valueOf(detail, ['Tithi']))],
    ['Nakshatra', valueOf(panchang, ['nakshatra', 'nakshatra_name'], valueOf(detail, ['Naksahtra']))],
    ['Yoga', valueOf(panchang, ['yog', 'yoga', 'yoga_name'], valueOf(detail, ['Yog']))],
    ['Karana', valueOf(panchang, ['karan', 'karana', 'karana_name'], valueOf(detail, ['Karan']))],
    ['Sunrise', valueOf(panchang, ['sunrise'])], ['Sunset', valueOf(panchang, ['sunset'])],
    ['Vaar', valueOf(panchang, ['day', 'day_name', 'vaar'])], ['Paksha', valueOf(panchang, ['paksha'])],
    ['Moon sign', valueOf(detail, ['sign'])], ['Sign lord', valueOf(detail, ['SignLord', 'sign_lord'])],
    ['Ascendant', valueOf(detail, ['ascendant'])], ['Ascendant lord', valueOf(detail, ['AscendantLord', 'ascendant_lord'])]
  ]);
  doc.moveDown(0.5);
  interpretation(doc, 'Using Panchang responsibly', 'Panchang factors refine the atmosphere of the birth moment. They are interpreted alongside the complete chart rather than used as isolated labels.');

  const chartSpecs = [
    ['D9', 'Navamsa', 'Marriage, dharma and the maturation of planetary promise'],
    ['D2', 'Hora', 'Resources, wealth patterns and material stewardship'],
    ['D7', 'Saptamsa', 'Children, continuity and creative responsibility'],
    ['D10', 'Dasamsa', 'Career, contribution and professional development'],
    ['D12', 'Dwadasamsa', 'Parents, ancestry and inherited patterns']
  ];
  chartSpecs.forEach(([id, title, intro], index) => {
    addPage(doc, `06.${index + 1} / Divisional chart`, `${title} (${id})`, intro);
    const chartData = chartPlanets(dataOf(results, `horo_chart/${id}`));
    drawSouthIndianChart(doc, chartData);
    doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(8).text(chartData.length ? 'Calculated divisional placements returned by AstrologyAPI.' : 'This chart was not returned. The report remains usable with the sections that succeeded.', 83, doc.y, { width: 428, align: 'center' });
  });

  const majorDasha = dataOf(results, 'major_vdasha');
  tablePage(doc, '07 / Vimshottari', 'Complete Mahadasha sequence', 'The nine major planetary periods provide the long-range timing backbone of Vimshottari dasha.', ['Planet', 'Start', 'End'], Array.isArray(majorDasha) ? majorDasha.map(item => [item.planet, item.start, item.end]) : [], [120, 190, 193]);

  const shadbala = dataOf(results, 'shadbala');
  tablePage(doc, '08.1 / Strength', 'Shadbala - planetary strength', 'Six-fold strength measures the capacity of the seven classical planets. It is a weighting tool, not a good-or-bad score.', ['Planet', 'Rupas', '% minimum', 'Strong'], Array.isArray(shadbala) ? shadbala.map(item => [item.name ?? item.id, Number(item.total_shadbala_rupa ?? 0).toFixed(2), Number(item.strength_percent_of_minimum ?? 0).toFixed(1), item.is_strong ? 'Yes' : 'No']) : [], [150, 110, 130, 113]);

  const bhavabala = dataOf(results, 'bhavabala');
  const bhavaRows = Array.isArray(bhavabala?.houses) ? bhavabala.houses.map(item => [item.id, item.name ?? `House ${item.id}`, item.bhava_sign, Number(item.total_bhavabala_rupa ?? 0).toFixed(2), Number(item.strength_percent_of_baseline ?? 0).toFixed(1)]) : [];
  tablePage(doc, '08.2 / Strength', 'Bhavabala - house strength', `Strongest house: ${clean(bhavabala?.summary?.strongest_house_id)}. Weakest house: ${clean(bhavabala?.summary?.weakest_house_id)}.`, ['#', 'House', 'Sign', 'Rupas', '% base'], bhavaRows, [45, 130, 105, 105, 118]);

  const sarva = dataOf(results, 'sarvashtak');
  let sarvaRows = [];
  if (Array.isArray(sarva)) sarvaRows = sarva.map((item, index) => [item.sign_name ?? item.sign ?? SIGNS[index], item.total ?? item.ashtak_points?.total ?? objectSummary(item.ashtak_points)]);
  else if (sarva?.ashtak_points && typeof sarva.ashtak_points === 'object') sarvaRows = Object.entries(sarva.ashtak_points).map(([sign, points]) => [sign, points?.total ?? objectSummary(points)]);
  tablePage(doc, '09 / Ashtakavarga', 'Sarvashtakvarga', 'Combined bindu totals help compare the relative support available across the twelve signs.', ['Sign', 'Total bindus'], sarvaRows, [250, 253]);

  const kpPlanets = dataOf(results, 'kp_planets');
  tablePage(doc, '10.1 / KP', 'Krishnamurti Paddhati planets', 'KP adds star lords and sub-lords to the planetary positions for fine-grained event analysis.', ['Planet', 'Sign', 'Star lord', 'Sub lord'], Array.isArray(kpPlanets) ? kpPlanets.map(item => [item.name ?? item.planet, item.sign, item.star_lord, item.sub_lord]) : [], [110, 120, 136, 137]);
  const kpCusps = dataOf(results, 'kp_house_cusps');
  tablePage(doc, '10.2 / KP', 'KP house cusps', 'House cusps provide the sign, nakshatra lord and sub-lord for each area of life.', ['Cusp', 'Sign', 'Star lord', 'Sub lord'], Array.isArray(kpCusps) ? kpCusps.map(item => [item.house_id ?? item.cusp ?? item.house, item.sign, item.star_lord, item.sub_lord]) : [], [90, 130, 142, 141]);

  const yogini = dataOf(results, 'major_yogini_dasha');
  tablePage(doc, '11 / Yogini dasha', 'Major Yogini dasha', 'Yogini dasha is a complementary eight-part timing system used alongside the natal chart and Vimshottari sequence.', ['Yogini', 'Start', 'End'], Array.isArray(yogini) ? yogini.map(item => [item.dasha_name ?? item.name ?? item.planet, item.start ?? item.start_date, item.end ?? item.end_date]) : [], [140, 180, 183]);

  const manglik = dataOf(results, 'simple_manglik');
  const kaalSarp = dataOf(results, 'kalsarpa_details');
  addPage(doc, '12 / Dosha checks', 'Dosha screening', 'These provider calculations are screening signals. A complete judgment considers exceptions, cancellation conditions, divisional charts and the broader horoscope.');
  interpretation(doc, 'Manglik calculation', objectSummary(manglik));
  interpretation(doc, 'Kaal Sarp calculation', objectSummary(kaalSarp));
  interpretation(doc, 'Interpretation boundary', 'A dosha label is not a diagnosis or a guaranteed event. It should be reviewed with the full chart, strength measures and timing periods before any remedy is considered.');

  const planetLookup = new Map(planets.map(planet => [clean(planet.name), planet]));
  Object.entries(PLANET_GUIDANCE).forEach(([nameKey, guidance], index) => {
    const planet = planetLookup.get(nameKey) || {};
    addPage(doc, `13.${index + 1} / Planet guidance`, `${nameKey} in ${clean(planet.sign)}`, `${clean(planet.nakshatra)} nakshatra · House ${clean(planet.house)} · ${degreeLabel(planet)}`);
    interpretation(doc, guidance[0], guidance[1]);
    interpretation(doc, 'Placement focus', `${nameKey} is calculated in ${clean(planet.sign)} and House ${clean(planet.house)}. This combines the planet's natural themes with the sign's style and the house's field of experience.`);
    interpretation(doc, 'Reflective guidance', guidance[2]);
  });

  HOUSE_GUIDANCE.forEach(([title, description], index) => {
    const occupants = planets.filter(planet => Number(planet.house) === index + 1).map(planet => clean(planet.name));
    const bhava = Array.isArray(bhavabala?.houses) ? bhavabala.houses.find(item => Number(item.id) === index + 1) : null;
    addPage(doc, `14.${index + 1} / House guide`, `House ${index + 1} - ${title}`, description);
    interpretation(doc, 'Chart occupants', occupants.length ? `${occupants.join(', ')} ${occupants.length === 1 ? 'is' : 'are'} placed in this house in the Rasi chart.` : 'No planet is placed directly in this house. The house remains active through its sign, lord, aspects and timing periods.');
    interpretation(doc, 'Strength context', bhava ? `Bhavabala: ${Number(bhava.total_bhavabala_rupa ?? 0).toFixed(2)} rupas and ${Number(bhava.strength_percent_of_baseline ?? 0).toFixed(1)}% of baseline.` : 'Bhavabala was not returned for this house, so no numerical strength claim is made.');
    interpretation(doc, 'How to use this page', 'Read this house together with its ruling planet, relevant divisional chart and the active dasha. Avoid treating a single placement as a fixed prediction.');
  });

  addPage(doc, '15 / Reference', 'Calculation notes', 'What this expanded Astrovaish report includes, how it controls API usage and where to extend the analysis.');
  section(doc, 'Included in this edition');
  const bullets = ['Validated birth inputs, Panchang and headline chart factors', 'Rasi plus D2, D7, D9, D10 and D12 divisional charts', 'Planetary positions, Shadbala, Bhavabala and Sarvashtakvarga', 'KP planets and cusps, Vimshottari and Yogini dashas', 'Manglik and Kaal Sarp screening', 'Original Astrovaish planet and twelve-house guidance'];
  bullets.forEach(item => {
    doc.fillColor(COLORS.gold).font('ReportLatinBold').fontSize(11).text('•', 52, doc.y);
    doc.fillColor(COLORS.ink).font('ReportLatin').fontSize(10).text(item, 70, doc.y - 12, { width: 460 });
    doc.moveDown(0.75);
  });
  doc.moveDown(0.5);
  section(doc, 'Responsible use');
  interpretation(doc, 'Calculation versus interpretation', 'Astronomical and astrological calculations are deterministic for a chosen system, but interpretations are contextual and tradition-dependent. Use the raw placements as the stable reference and treat narrative guidance as reflective rather than certain.');
  interpretation(doc, 'Privacy and cost control', 'Astrovaish generates this PDF from the chart result already held by the server. Downloading it does not call the astrology provider again. Birth data should be retained only with the user\'s permission.');

  const range = doc.bufferedPageRange();
  for (let page = range.start; page < range.start + range.count; page += 1) {
    doc.switchToPage(page);
    if (page === 0) continue;
    doc.moveTo(46, 758).lineTo(549, 758).strokeColor(COLORS.line).stroke();
    doc.fillColor(COLORS.muted).font('ReportLatin').fontSize(7.5).text('ASTROVAISH  |  VEDIC KUNDLI REPORT', 46, 768, { lineBreak: false });
    doc.text(`${page + 1} / ${range.count}`, 479, 768, { width: 60, align: 'center', lineBreak: false });
  }
  doc.end();
  return complete;
}
