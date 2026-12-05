import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { dashaDate } from './ai-chat.mjs';

const PLANETS = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const dateFormat = new Intl.DateTimeFormat('en-IN', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' });

const HOUSE_THEMES = [
  null,
  { title:'Build around your own initiative', focus:'personal initiative, visibility and responsibility', watch:'taking on too much yourself', step:'Name one decision you can own and one responsibility you can delegate.' },
  { title:'Keep more of what you earn', focus:'household income, reserves and pricing', watch:'spending that rises whenever income improves', step:'Compare what came in with what actually stayed after bills and commitments.' },
  { title:'Turn a practical skill into work', focus:'communication, sales, craft and self-directed effort', watch:'scattering effort across too many offers', step:'Track which enquiries, referrals or skills lead to paid work.' },
  { title:'Give property and home costs attention', focus:'property, premises and household stability', watch:'overlooking repairs and recurring ownership costs', step:'Separate the cost of acquiring an asset from the cost of keeping it.' },
  { title:'Develop ideas carefully', focus:'creative work, learning and judgment', watch:'treating an untested idea as dependable income', step:'Set a small test with a clear cost and a way to judge demand.' },
  { title:'Improve the way the work gets done', focus:'day-to-day work, obligations and operating costs', watch:'working harder while overdue payments or running costs grow', step:'Review collections, recurring expenses and unfinished work together.' },
  { title:'Be selective about agreements', focus:'clients, contracts and partnerships', watch:'unclear responsibilities or payment terms', step:'Write down who pays, who delivers and what happens if either side exits.' },
  { title:'Review obligations you share', focus:'joint commitments, borrowing and irregular costs', watch:'depending on someone else’s payment or approval', step:'List obligations that continue even if expected income is delayed.' },
  { title:'Turn expertise into opportunity', focus:'training, professional guidance and wider markets', watch:'spending on expansion before there is demand', step:'Identify one qualification or market enquiry that supports your next move.' },
  { title:'Make progress visible at work', focus:'responsibility, leadership and reputation', watch:'accepting more responsibility with unclear rewards', step:'Record the work delivered and agree what the next role or contract is worth.' },
  { title:'Build on repeat demand', focus:'repeat income, referrals and professional networks', watch:'letting one customer or source account for too much income', step:'Separate recurring receipts from one-off gains.' },
  { title:'Put hidden costs in view', focus:'overheads, outgoings and work done behind the scenes', watch:'small recurrent costs that quietly reduce what you keep', step:'Identify which subscriptions, fees and obligations still earn their place.' }
];

function periods(rows) {
  return (Array.isArray(rows) ? rows : []).map(row => ({
    planet:row?.planet, start:dashaDate(row?.start), end:dashaDate(row?.end)
  })).filter(row => PLANETS.includes(row.planet) && row.start < row.end)
    .sort((a,b) => a.start - b.start);
}

export function wealthWindow(birth, now = new Date()) {
  const local = new Date(now.getTime() + birth.tzone * 60 * 60 * 1000);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const day = local.getUTCDate();
  const lastDay = new Date(Date.UTC(year+5,month+1,0)).getUTCDate();
  return { start:Date.UTC(year,month,day), end:Date.UTC(year+5,month,Math.min(day,lastDay)) };
}

export function wealthMajorPeriods(rows, window) {
  return periods(rows).filter(period => period.start < window.end && period.end > window.start);
}

function themeFor(placement) {
  return HOUSE_THEMES[placement?.house];
}

export function buildWealthReading({ chart, majors, subPeriods, window, work }) {
  const houses = chart.derived_vedic_chart?.houses ?? [];
  const placement = name => chart.natal_planets.find(row => row.planet === name);
  const source = (houseNumber, heading, intro, checkpoint) => {
    const house = houses.find(item => item.house === houseNumber);
    const theme = HOUSE_THEMES[house?.lord_house];
    if (!theme) throw new Error('Your birth chart is missing placements needed for the wealth report.');
    const factors = [`House ${houseNumber} in ${house.sign}, ruled by ${house.lord} in house ${house.lord_house} (${house.lord_sign})`];
    if (house.occupants.length) factors.push(`Natal occupants: ${house.occupants.join(', ')}`);
    return { heading, body:`${intro} In your chart, this area connects with ${theme.focus}.`,
      checkpoint, evidence:factors.join('. ') + '.' };
  };
  const careerIntro = {
    employment:'Look at what makes your pay and progression more dependable in an employed role.',
    business:'Read this as the dependable pay you can draw from a defined role in your own business.',
    both:'Treat salary and business drawings as distinct income streams, and look at what makes each dependable.',
    unspecified:'This covers income from a defined role, including salary or a regular draw from your own business.'
  }[work];
  const income = [
    source(10,'Salary or a steady draw',careerIntro,'Progress could mean receiving a more predictable amount month to month. Check whether new responsibilities come with a clear change in pay.'),
    source(7,'Clients, contracts and partnerships','Here the emphasis is on income earned through agreements with other people, including repeat client work.','A healthy agreement makes payment dates, responsibilities and exit terms clear before work begins.'),
    source(11,'Repeat income and referrals','Look for ways that customers, colleagues or professional contacts help work come back regularly.','Look at how many clients return and how much income would disappear if the largest one left.'),
    source(2,'Savings and what stays with you','Earnings and accumulated savings tell different stories. This section is about what remains available once commitments are covered.','A better month leaves more after obligations. Higher turnover alone can hide how little is left over.')
  ];
  const business = source(3,'Running or growing a business',work === 'employment'
    ? 'For someone in employment, this can describe skill-based side work or an idea worth testing on a limited scale.'
    : 'This covers the work you originate yourself, from finding customers to deciding whether a new offer deserves more time.',
  'Look for a paid repeatable offer. Compare what customers actually pay with the cost and time of delivering it before adding staff or premises.');
  const propertyHouse = houses.find(item => item.house === 4);
  const propertyConnection = {
    2:'The chart links property with your household resources. Look at whether the asset adds to steady income or ties up money you need elsewhere.',
    6:'The chart links property with borrowing and ongoing obligations. For a rental purchase, put the rent and recurring commitments side by side.',
    7:'The chart links property with agreements. If the plan relies on a tenant or co-owner, the arrangement deserves close attention.',
    10:'The chart links property with your work. Compare what you need from a business premises with what a rental tenant would need.',
    11:'The chart links property with recurring gains. Consider how the proposed rental would fit alongside income you already receive.',
    12:'The chart links property with outgoings. Bring maintenance, vacancy and other ongoing costs into view early.'
  }[propertyHouse?.lord_house];
  const property = source(4,'Property and rental income',propertyConnection
    || 'This part of the chart describes property and premises. When comparing rental options, distinguish the appeal of the property from the dependability of the income.',
  'Compare achievable rent with the ongoing cost of ownership. Check how the picture changes during a vacancy or a major repair.');
  const borrowing = source(6,'Borrowing and recurring commitments','When property or business growth involves borrowing, repayments continue even when rent or sales arrive late.',
    'Review whether regular income can cover existing obligations through a slower month. Check the terms before adding another fixed payment.');

  const timeline = majors.flatMap(major => periods(subPeriods.get(major.planet))
    .filter(period => period.start >= major.start && period.end <= major.end
      && period.start < window.end && period.end > window.start)
    .map(period => {
      const main = placement(major.planet);
      const sub = placement(period.planet);
      const theme = themeFor(sub);
      if (!theme) throw new Error('Your birth chart is missing a placement needed to interpret the timing.');
      const mainTheme = main?.house !== sub.house ? themeFor(main) : null;
      return { ...period, major:major.planet, ...theme,
        description:`Focus on ${theme.focus}.${mainTheme ? ` The longer ${major.planet} period also brings ${mainTheme.focus} into the picture.` : ''}`,
        evidence:`${period.planet} is in natal house ${sub.house} (${sub.sign}).` };
    }));
  const covered = timeline.length && timeline[0].start <= window.start && timeline.at(-1).end >= window.end
    && timeline.every((period,index) => index === 0 || period.start === timeline[index-1].end);
  if (!covered) throw new Error('The full five-year Dasha schedule is temporarily unavailable. Please try again.');
  return { window, income, business, property, borrowing, timeline };
}

export function buildWealthPdf({ name, reading }) {
  const doc = new PDFDocument({ size:'A4', margin:52, autoFirstPage:false, bufferPages:true,
    info:{ Title:'Astrovaish Wealth Report', Author:'Astrovaish' } });
  const chunks = [];
  doc.on('data',chunk => chunks.push(chunk));
  const pdf = new Promise((resolve,reject) => {
    doc.on('end',() => resolve(Buffer.concat(chunks)));
    doc.on('error',reject);
  });
  const pale = '#FAF8F3', ink = '#463629', muted = '#63584E', accent = '#26716A', line = '#E4D8C7';
  const margin = 52;
  const format = date => dateFormat.format(date);
  const text = (content, { size=11, color=ink, font='Helvetica', gap=3 } = {}) =>
    doc.font(font).fontSize(size).fillColor(color).text(content,{ lineGap:gap });
  const newPage = (section, title) => {
    doc.addPage();
    text(`ASTROVAISH   /   ${section.toUpperCase()}`, {size:9,color:accent,font:'Helvetica-Bold'});
    doc.moveDown(.8);
    text(title,{size:29,font:'Times-Bold'});
    doc.moveDown(.6);
  };
  const rule = () => {
    doc.strokeColor(line).lineWidth(.7).moveTo(margin,doc.y).lineTo(doc.page.width-margin,doc.y).stroke();
    doc.moveDown(.7);
  };
  const section = ({heading,body,checkpoint}) => {
    text(heading,{size:16,font:'Times-Bold'});
    doc.moveDown(.3);
    text(body);
    doc.moveDown(.25);
    text(checkpoint,{size:10,color:muted});
    doc.moveDown(.8);
  };
  const now = reading.timeline[0];
  newPage('Overview','Your Wealth Report');
  text(`Prepared for ${name}   |   ${format(reading.window.start)} to ${format(reading.window.end)}`,{size:10,color:muted});
  doc.moveDown(.8);
  text('Your focus right now',{size:17,font:'Times-Bold'});
  text(`${now.description} Watch for ${now.watch}. ${now.step}`);
  doc.moveDown(.3);
  text(`Current phase: ${now.major} / ${now.planet}, through ${format(now.end)}.`,{size:10,color:accent});
  doc.moveDown(.7);
  rule();
  text('Where income could come from',{size:22,font:'Times-Bold'});
  doc.moveDown(.45);
  reading.income.forEach(section);

  newPage('Decisions','Business, property and obligations');
  section(reading.business);
  section(reading.property);
  section(reading.borrowing);
  rule();
  text('If you are considering a rental property',{size:17,font:'Times-Bold'});
  text('It helps to separate three questions: can the property attract a tenant, what does it cost to own through a vacancy, and what commitments remain if rent is delayed? Compare the answers with the chart themes above when deciding what to investigate next.');
  doc.moveDown(.65);
  text('Astrological periods describe themes to reflect on. Base financial and property decisions on the actual numbers, documents and terms.',{size:10,color:muted});

  newPage('Timing','Your five-year timeline');
  text('Each entry gives the supplied Dasha dates and a practical focus. Dates at the edges may extend beyond the five-year reading window.',{size:10,color:muted});
  doc.moveDown(.65);
  for (const [index,phase] of reading.timeline.entries()) {
    const width = doc.page.width - margin * 2;
    const content = `${phase.description} Watch for ${phase.watch}. ${phase.step}`;
    const height = doc.font('Helvetica').fontSize(11).heightOfString(content,{width:width-26,lineGap:3}) + 65;
    if (doc.y + height > doc.page.height - margin - 18) newPage('Timing continued','Your five-year timeline');
    const top = doc.y;
    doc.roundedRect(margin,top,width,height,7).fill(pale);
    doc.x = margin + 13;
    doc.y = top+10;
    doc.font('Helvetica-Bold').fontSize(9).fillColor(accent)
      .text(`${index === 0 ? 'CURRENT  /  ' : ''}${format(phase.start)} - ${format(phase.end)}   |   ${phase.major} / ${phase.planet}`,{width:width-26});
    doc.moveDown(.3);
    doc.font('Times-Bold').fontSize(15).fillColor(ink).text(phase.title,{width:width-26});
    doc.font('Helvetica').fontSize(11).fillColor(ink).text(content,{width:width-26,lineGap:3});
    doc.x = margin;
    doc.y = top+height+9;
  }

  newPage('Chart reference','How the reading was prepared');
  text('This reading links the rulers of the relevant houses to their natal placements. Period themes use the natal placement of each active planet and the supplied Vimshottari dates.',{size:11,color:muted});
  doc.moveDown(.8);
  for (const item of [...reading.income,reading.business,reading.property,reading.borrowing]) {
    text(item.heading,{size:13,font:'Helvetica-Bold'});
    text(item.evidence,{size:10,color:muted});
    doc.moveDown(.75);
  }

  const { count } = doc.bufferedPageRange();
  for (let page=0;page<count;page++) {
    doc.switchToPage(page);
    doc.font('Helvetica').fontSize(8).fillColor(muted)
      .text(`ASTROVAISH   /   WEALTH REPORT                                       ${page+1} / ${count}`,
        margin,doc.page.height-34,{lineBreak:false});
  }
  doc.end();
  return pdf;
}
