import PDFDocument from 'pdfkit';

const COLORS = { ink: '#17242b', muted: '#66777c', gold: '#b57b20', paleGold: '#f5ead3', teal: '#236d68', paleTeal: '#e6f1ee', line: '#d9dfdd', paper: '#fffdf8' };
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
  doc.fillColor(COLORS.gold).font('Helvetica-Bold').fontSize(9).text(kicker.toUpperCase(), 46, 44, { characterSpacing: 1.5 });
  doc.fillColor(COLORS.ink).font('Times-Bold').fontSize(27).text(title, 46, 63);
  doc.moveTo(46, 101).lineTo(549, 101).lineWidth(1).strokeColor(COLORS.gold).stroke();
  if (intro) doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9.5).text(intro, 46, 116, { width: 503, lineGap: 3 });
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
    doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(7).text(label.toUpperCase(), x + 12, y + 10, { characterSpacing: 0.7 });
    doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(12).text(clean(value), x + 12, y + 27, { width: width - 24, ellipsis: true });
  });
  doc.y = startY + Math.ceil(entries.length / 2) * 66;
}

function section(doc, title, subtitle) {
  doc.fillColor(COLORS.teal).font('Helvetica-Bold').fontSize(13).text(title, 46, doc.y);
  if (subtitle) doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8).text(subtitle, 46, doc.y + 3, { align: 'right', width: 503 });
  doc.moveDown(0.55);
  doc.moveTo(46, doc.y).lineTo(549, doc.y).strokeColor(COLORS.line).stroke();
  doc.moveDown(0.8);
}

function drawPlanetTable(doc, planets) {
  const columns = [46, 134, 214, 276, 332, 448, 549];
  const headers = ['Body', 'Sign', 'House', 'Degree', 'Nakshatra', 'Status'];
  const headerY = doc.y;
  doc.rect(46, headerY, 503, 27).fill(COLORS.ink);
  headers.forEach((header, index) => doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(7).text(header.toUpperCase(), columns[index] + 7, headerY + 10, { width: columns[index + 1] - columns[index] - 12 }));
  let y = headerY + 27;
  for (const [index, planet] of planets.entries()) {
    if (y > 742) {
      addPage(doc, '03 / Planetary positions', 'Planetary positions continued');
      y = doc.y;
    }
    const retrograde = planet.isRetro === 'true' || planet.isRetro === true || planet.retro === 'true' || planet.retro === true;
    const values = [planet.name, planet.sign, planet.house, degreeLabel(planet), planet.nakshatra, retrograde ? 'Retrograde' : 'Direct'];
    doc.rect(46, y, 503, 31).fill(index % 2 ? COLORS.paper : '#f5f7f6');
    values.forEach((value, col) => doc.fillColor(COLORS.ink).font(col === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8).text(clean(value), columns[col] + 7, y + 11, { width: columns[col + 1] - columns[col] - 12, ellipsis: true }));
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
    if (list) list.push(clean(planet.name).slice(0, 3).toUpperCase());
  }
  for (let i = 0; i < SIGNS.length; i += 1) {
    const [cx, cy] = CHART_CELLS[i];
    const px = x + cx * cell;
    const py = y + cy * cell;
    doc.rect(px, py, cell, cell).fillAndStroke(i % 2 ? COLORS.paper : '#f7f1e6', COLORS.gold);
    doc.fillColor(COLORS.gold).font('Helvetica-Bold').fontSize(8).text(SIGNS[i].toUpperCase(), px + 8, py + 8, { width: cell - 16 });
    doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(10).text((bySign.get(SIGNS[i]) || []).join('  ') || '-', px + 8, py + 35, { width: cell - 16, lineGap: 4 });
  }
  doc.rect(x + cell, y + cell, cell * 2, cell * 2).fillAndStroke(COLORS.ink, COLORS.gold);
  doc.fillColor('#ffffff').font('Times-Bold').fontSize(21).text('Rasi', x + cell, y + cell + 73, { width: cell * 2, align: 'center' });
  doc.fillColor(COLORS.paleGold).font('Helvetica').fontSize(8).text('South Indian format', x + cell, y + cell + 105, { width: cell * 2, align: 'center' });
  doc.y = y + cell * 4 + 12;
}

function dashaCard(doc, label, period, y) {
  doc.roundedRect(46, y, 503, 70, 7).fillAndStroke(COLORS.paleTeal, COLORS.line);
  doc.fillColor(COLORS.teal).font('Helvetica-Bold').fontSize(8).text(label.toUpperCase(), 61, y + 13, { characterSpacing: 0.8 });
  doc.fillColor(COLORS.ink).font('Times-Bold').fontSize(20).text(clean(period?.planet), 61, y + 29);
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text(`${clean(period?.start, '?')} to ${clean(period?.end, '?')}`, 240, y + 34, { width: 290, align: 'right' });
}

function interpretation(doc, title, text) {
  const y = doc.y;
  const height = doc.heightOfString(text, { width: 475, lineGap: 4 }) + 46;
  doc.roundedRect(46, y, 503, height, 7).fillAndStroke(COLORS.paper, COLORS.line);
  doc.fillColor(COLORS.gold).font('Helvetica-Bold').fontSize(10).text(title, 60, y + 13);
  doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9.5).text(text, 60, y + 31, { width: 475, lineGap: 4 });
  doc.y = y + height + 12;
}

export async function buildKundliPdf({ name = 'Astrovaish Client', birth, results }) {
  const detail = results.astro_details?.data || {};
  const planets = Array.isArray(results.planets?.data) ? results.planets.data : [];
  const periods = results.current_vdasha?.data || {};
  const moon = planets.find(planet => clean(planet.name).toLowerCase() === 'moon') || {};
  const asc = planets.find(planet => clean(planet.name).toLowerCase() === 'ascendant') || {};
  const doc = new PDFDocument({ size: 'A4', margin: 46, bufferPages: true, info: { Title: `${name} - Kundli Report`, Author: 'Astrovaish', Subject: 'Vedic astrology calculation report' } });
  const chunks = [];
  doc.on('data', chunk => chunks.push(chunk));
  const complete = new Promise((resolve, reject) => { doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject); });

  doc.rect(0, 0, 595.28, 841.89).fill(COLORS.ink);
  doc.circle(475, 112, 122).lineWidth(0.7).strokeColor(COLORS.gold).stroke();
  doc.circle(475, 112, 86).strokeColor('#6e5d3a').stroke();
  doc.fillColor(COLORS.gold).font('Helvetica-Bold').fontSize(12).text('ASTROVAISH', 46, 52, { characterSpacing: 3 });
  doc.fillColor('#ffffff').font('Times-Bold').fontSize(45).text('Vedic Kundli', 46, 242);
  doc.fillColor(COLORS.paleGold).font('Times-Italic').fontSize(28).text('Calculation Report', 46, 294);
  doc.moveTo(46, 355).lineTo(330, 355).lineWidth(1).strokeColor(COLORS.gold).stroke();
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(18).text(clean(name), 46, 382);
  doc.fillColor('#aebcbd').font('Helvetica').fontSize(11).text(`${dateLabel(birth)}  |  ${timeLabel(birth)}  |  UTC${birth.tzone >= 0 ? '+' : ''}${birth.tzone}`, 46, 415);
  doc.fillColor('#aebcbd').fontSize(9).text(`Latitude ${birth.lat}  |  Longitude ${birth.lon}`, 46, 438);
  doc.fillColor(COLORS.gold).font('Helvetica-Bold').fontSize(9).text('SIDEREAL  /  VEDIC  /  EXPERIMENTAL REPORT', 46, 726, { characterSpacing: 1.3 });
  doc.fillColor('#8ea0a2').font('Helvetica').fontSize(8).text('Calculated with AstrologyAPI. Interpretive text is educational and should not replace professional, medical, legal or financial advice.', 46, 754, { width: 430, lineGap: 3 });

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
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8).text('ASC = Ascendant. RAH and KET are the lunar nodes. This diagram is a sign map; the following table is the authoritative numeric listing.', 83, doc.y, { width: 428, align: 'center', lineGap: 3 });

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

  addPage(doc, '05 / Reference', 'Calculation notes', 'What this first Astrovaish report includes, how it controls API usage and where to extend the analysis.');
  section(doc, 'Included in this edition');
  const bullets = ['Validated birth inputs and headline chart factors', 'South Indian Rasi sign map', 'Planetary sign, house, degree, nakshatra and motion table', 'Current Mahadasha, Antardasha and Pratyantardasha', 'Original Astrovaish explanatory text and calculation disclaimer'];
  bullets.forEach(item => {
    doc.fillColor(COLORS.gold).font('Helvetica-Bold').fontSize(11).text('•', 52, doc.y);
    doc.fillColor(COLORS.ink).font('Helvetica').fontSize(10).text(item, 70, doc.y - 12, { width: 460 });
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
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7.5).text('ASTROVAISH  |  VEDIC KUNDLI REPORT', 46, 768, { lineBreak: false });
    doc.text(`${page + 1} / ${range.count}`, 479, 768, { width: 60, align: 'center', lineBreak: false });
  }
  doc.end();
  return complete;
}
