import { chartContext, dashaDate, forecastAntardashas } from './ai-chat.mjs';

const DAY = 86_400_000;
const DEFAULT_ZONE = 'Asia/Kolkata';
const PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];
const CHECKPOINT_PLANETS = {
  daily:['Moon'], weekly:['Moon'], monthly:['Mars', 'Venus'], yearly:['Jupiter', 'Saturn']
};

const HOUSE_GUIDANCE = [null,
  ['personal direction', 'Choose one priority you can act on yourself.'],
  ['money and commitments', 'Review a recurring expense or clarify the cost of one commitment.'],
  ['skills and communication', 'Put one idea into writing or follow up on a conversation you have been putting off.'],
  ['home and family', 'Make time for a home routine or settle one shared responsibility.'],
  ['creative work and learning', 'Try a small version of an idea and review how it goes.'],
  ['work routines and responsibilities', 'Finish one outstanding task or simplify a routine that takes too much time.'],
  ['partnerships and agreements', 'Ask what the other person needs and confirm what each of you will do.'],
  ['shared commitments', 'Check what is agreed, what is still uncertain, and who is responsible.'],
  ['learning and longer-term plans', 'Ask a trusted adviser for one concrete example before changing direction.'],
  ['career and public responsibilities', 'Pick one result you can deliver and agree on what good work looks like.'],
  ['friends, networks and long-term goals', 'Follow up with one useful contact or clarify a shared goal.'],
  ['rest and work behind the scenes', 'Leave a gap in your schedule and finish one quiet task before taking on more.']
];

function addMonths(day, count) {
  const target = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + count, 1));
  const monthEnd = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day.getUTCDate(), monthEnd));
  return target;
}

function dayKey(date) {
  return date.toISOString().slice(0,10);
}

export function forecastWindow(period, requestedZone, now = new Date()) {
  if (!PERIODS.includes(period)) throw new Error('Choose a daily, weekly, monthly or yearly forecast.');
  const zone = requestedZone ?? DEFAULT_ZONE;
  if (typeof zone !== 'string' || zone.length > 80) throw new Error('Choose a valid forecast time zone.');
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit' });
  } catch {
    throw new Error('Choose a valid forecast time zone.');
  }
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  const start = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  const end = {
    daily:start,
    weekly:new Date(start.getTime() + 6 * DAY),
    monthly:new Date(addMonths(start, 1).getTime() - DAY),
    yearly:new Date(addMonths(start, 12).getTime() - DAY)
  }[period];
  let checkpoints = [start];
  if (period === 'weekly' || period === 'monthly') {
    checkpoints = [start, new Date(start.getTime() + Math.floor((end - start) / (2 * DAY)) * DAY), end];
  } else if (period === 'yearly') {
    checkpoints = [start, ...[3, 6, 9].map(month => addMonths(start, month)), end];
  }
  return { period, timeZone:formatter.resolvedOptions().timeZone, start, end, checkpoints };
}

export function forecastTransitInput(day, timeZone) {
  const noon = day.getTime() + DAY / 2;
  const offsets = new Intl.DateTimeFormat('en', { timeZone, timeZoneName:'longOffset' });
  const offsetAt = instant => {
    const label = offsets.formatToParts(instant).find(({ type }) => type === 'timeZoneName').value;
    const match = label.match(/([+-])(\d{2}):(\d{2})/);
    return match ? (Number(match[2]) + Number(match[3]) / 60) * (match[1] === '-' ? -1 : 1) : 0;
  };
  const tzone = offsetAt(noon - offsetAt(noon) * 3_600_000);
  return { year:day.getUTCFullYear(), month:day.getUTCMonth() + 1, day:day.getUTCDate(), hour:12, min:0, lat:0, lon:0, tzone };
}

function timingFor(chart, schedule, { start, end }) {
  const periods = forecastAntardashas(schedule, start, end);
  if (!periods.length) {
    const active = chart.current_vimshottari_dasha_levels.find(({ level }) => level.startsWith('Antardasha'));
    if (active && dashaDate(active.start) <= end.getTime() && dashaDate(active.end) >= start.getTime()) periods.push(active);
  }
  return periods.map(({ planet, start:from, end:to }) => {
    const placement = chart.natal_planets.find(item => item.planet.toLowerCase() === planet.toLowerCase());
    return {
      planet, start:dayKey(new Date(dashaDate(from))), end:dayKey(new Date(dashaDate(to))),
      theme:HOUSE_GUIDANCE[placement?.house]?.[0] ?? null
    };
  });
}

function horizonSummary(window, checkpoints, antardashas, natalGuidance) {
  const monthly = window.period === 'monthly';
  const [first, second] = CHECKPOINT_PLANETS[window.period].map(planet => checkpoints.flatMap(({ date, placements }) => {
    const placement = placements.find(item => item.planet === planet);
    return placement ? [{ ...placement, date }] : [];
  }));
  const [lead, balance] = [first[0], second[0]];
  const format = new Intl.DateTimeFormat('en-IN',{ day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
  const later = [first, second].flatMap(([initial, ...remaining]) => {
    const change = remaining.find(item => item.house !== initial.house);
    return change ? [`The ${format.format(new Date(change.date))} checkpoint puts ${change.planet} in the part of your chart associated with ${change.theme}.`] : [];
  });
  const nextPeriod = antardashas.find(item => item.start > dayKey(window.start) && item.start <= dayKey(window.end));
  const changeOfPeriod = nextPeriod ? `${nextPeriod.planet} Antardasha begins on ${format.format(new Date(nextPeriod.start))}.${nextPeriod.theme ? ` That period brings ${nextPeriod.theme} into the reading.` : ''}` : '';
  const theme = lead?.theme ?? balance?.theme ?? natalGuidance?.[0];
  const secondTheme = balance && balance.theme !== theme ? balance.theme : null;
  const attention = monthly
    ? (theme ? `This month, focus on ${theme}${secondTheme ? ` while making room for ${secondTheme}` : ''}.` : 'This month, choose an immediate priority you can review in a few weeks.')
    : (theme ? `Over the next year, consider how to develop ${theme}${secondTheme ? ` while building steadier habits around ${secondTheme}` : ''}.` : 'Over the next year, pick one area you want to strengthen and set quarterly review points.');
  const action = monthly
    ? `${(HOUSE_GUIDANCE[lead?.house ?? balance?.house] ?? natalGuidance)?.[1] ?? 'Choose one small change you can try this month.'} Check what improved before the month ends.`
    : (theme ? `Set one measurable goal connected to ${theme}. Review it every three months and adjust as your circumstances change.`
      : 'Set one measurable goal for the year and review your progress every three months.');
  const horizonNotes = (monthly ? [...later, changeOfPeriod] : [changeOfPeriod, ...later]).filter(Boolean);
  return { attention, action, horizonNotes };
}

export function buildChartForecast({ window, natal, dasha, schedule, samples }) {
  const { period, start, end, timeZone } = window;
  const available = samples.filter(sample => sample?.planets?.length);
  const chart = chartContext(natal, dasha, available.map(({ planets }) => planets), available.map(({ day }) => dayKey(day)));
  if (!chart.ascendant?.sign || !chart.derived_vedic_chart?.houses?.length) throw new Error('Your saved details did not return a usable birth chart.');

  const moon = chart.natal_planets.find(({ planet }) => planet === 'Moon');
  const career = chart.derived_vedic_chart.houses.find(({ house }) => house === 10);
  const planets = CHECKPOINT_PLANETS[period];
  const checkpoints = (chart.transit_snapshots ?? []).flatMap(snapshot => {
    const placements = planets.flatMap(name => {
      const position = snapshot.planets.find(({ planet }) => planet === name);
      const theme = HOUSE_GUIDANCE[position?.house]?.[0];
      return theme ? [{ planet:name, sign:position.sign, house:position.house, theme }] : [];
    });
    return placements.length ? [{ date:snapshot.as_of, placements }] : [];
  });
  const firstTransit = checkpoints[0]?.placements[0];
  const laterTransit = checkpoints.slice(1).flatMap(item => item.placements)
    .find(item => item.planet === firstTransit?.planet && item.house !== firstTransit.house);
  const natalHouse = period === 'yearly' ? career?.lord_house : moon?.house;
  const natalGuidance = HOUSE_GUIDANCE[natalHouse];
  const transitGuidance = HOUSE_GUIDANCE[firstTransit?.house];
  const attention = transitGuidance
    ? `One focus ${period === 'daily' ? 'today' : 'early in this period'} is ${transitGuidance[0]}.${laterTransit ? ` A later ${laterTransit.planet} checkpoint brings ${laterTransit.theme} into focus.` : ''}`
    : natalGuidance ? `A theme in your birth chart is ${natalGuidance[0]}.` : 'Choose one area of life to review during this period.';
  const natalContext = natalGuidance && (period === 'yearly'
    ? `Your career lord ${career.lord} is in house ${natalHouse}, which links work with ${natalGuidance[0]} in a Vedic reading.`
    : `Your birth Moon is in ${moon.sign}, house ${natalHouse} from your ascendant, which brings ${natalGuidance[0]} into the reading.`);
  const antardashas = timingFor(chart, schedule, window);
  const outlook = period === 'monthly' || period === 'yearly'
    ? horizonSummary(window, checkpoints, antardashas, natalGuidance) : null;
  return {
    period, start:dayKey(start), end:dayKey(end), timeZone,
    ascendant:chart.ascendant.sign, moonSign:moon?.sign ?? null, birthNakshatra:moon?.nakshatra ?? null,
    attention, natalContext:natalContext || '', action:(transitGuidance || natalGuidance)?.[1] ?? 'Choose one small step and review its result before changing direction.',
    ...outlook,
    checkpoints, plannedCheckpoints:window.checkpoints.length, antardashas
  };
}

export function forecastInterpretationPrompt(forecast) {
  const monthly = forecast.period === 'monthly';
  const guidance = monthly
    ? 'Focus on the next month. Connect the Mars and Venus checkpoints to practical priorities for the coming weeks.'
    : 'Focus on the next twelve months. Connect Jupiter and Saturn to longer-term opportunities and responsibilities. Explain any dated Dasha change within the window if one is supplied.';
  const { period, start, end, ascendant, moonSign, natalContext, checkpoints, antardashas } = forecast;
  return `${guidance}
Write two short plain-English paragraphs, under 110 words. Start with what matters most in this specific forecast window. Use only the chart facts below and stay within the date range. A transit checkpoint establishes a placement on that date. Use early, middle or later for checkpoints and leave exact dates to the timeline shown in the app. Only name Antardashas listed below. Skip claims about planetary strength or any other Dasha level. Do not predict specific events or give medical, legal or investment advice. Skip greetings, headings, remedies and follow-up questions. The app shows the technical details and one practical step separately.
${JSON.stringify({ period, start, end, ascendant, moonSign, natalContext, checkpoints, antardashas })}`;
}

export function checkedForecastSummary(raw, forecast) {
  const periods = new Set(forecast.antardashas.map(({ planet }) => planet.toLowerCase()));
  const segmenter = new Intl.Segmenter('en', { granularity:'sentence' });
  return raw.split(/\n\s*\n/).map(paragraph => [...segmenter.segment(paragraph)].map(({ segment }) => segment.trim())
    .filter(sentence => {
      if (/^(?:hello|hi|namaste)[!.]?$/i.test(sentence) || /\b(?:mahadasha|pratyantardasha|very strong|very weak)\b/i.test(sentence)) return false;
      const references = sentence.matchAll(/\b(sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)(?:['’]s)?\s+(?:antardasha|sub[- ]period|period)\b/gi);
      return [...references].every(([, planet]) => periods.has(planet.toLowerCase()));
    }).join(' ')).filter(Boolean).join('\n\n');
}

export function numerologySummary(data) {
  const number = value => {
    const text = typeof value === 'number' || typeof value === 'string' ? String(value).trim() : '';
    const parsed = Number(text);
    return /^\d+$/.test(text) && Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  };
  const list = value => [...new Set((Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [value])
    .map(number).filter(item => item !== null))];
  const summary = {
    birthNumber:number(data?.radical_number ?? data?.radical_num),
    destinyNumber:number(data?.destiny_number),
    nameNumber:number(data?.name_number),
    preferred:list(data?.friendly_num),
    neutral:list(data?.neutral_num),
    lessFavourable:list(data?.evil_num)
  };
  if (summary.birthNumber === null || !(summary.preferred.length || summary.lessFavourable.length)) {
    throw new Error('Numerology is temporarily unavailable for this profile. Please try again.');
  }
  return summary;
}
