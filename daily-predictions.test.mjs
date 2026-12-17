import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChartForecast } from './chart-forecast.mjs';
import { predictionDetails, predictionWindow, timingsOnLocalDate } from './daily-predictions.mjs';

const birth = {year:1985, month:6, day:18};
const natal = [{name:'Ascendant',sign:'Aries'}, {name:'Moon',sign:'Virgo',nakshatra:'Hasta'}];

function reading(date, transitPlanets, birthChart = natal) {
  const window = predictionWindow('Asia/Kolkata',new Date(date + 'T08:00:00Z'));
  const forecast = buildChartForecast({window,natal:birthChart,samples:[{day:window.start,planets:transitPlanets}]});
  return predictionDetails(birth,window,forecast,transitPlanets,birthChart);
}

test('successive dates keep a shared Moon house and use their own lunar details and practical guidance', () => {
  const first = reading('2026-12-17', [{name:'Moon',sign:'Pisces',fullDegree:332}, {name:'Sun',sign:'Sagittarius',fullDegree:241}]);
  const next = reading('2026-12-18', [{name:'Moon',sign:'Pisces',fullDegree:346}, {name:'Sun',sign:'Sagittarius',fullDegree:242}]);
  assert.equal(first.lunar.house, 12);
  assert.equal(next.lunar.house, 12);
  assert.equal(next.lunar.houseFromMoon, 7);
  assert.equal(first.lunar.nakshatra, 'Purva Bhadrapada');
  assert.equal(next.lunar.nakshatra, 'Uttara Bhadrapada');
  assert.equal(next.lunar.pada, 4);
  assert.equal(first.lunar.phase, 'Shukla Paksha · Tithi 8');
  assert.equal(next.lunar.phase, 'Shukla Paksha · Tithi 9');
  assert.notEqual(first.action, next.action);
  assert.notEqual(first.lunar.tara, next.lunar.tara);
});

test('sign-only transit responses omit unverified Nakshatra, pada and tithi', () => {
  const result = reading('2026-12-18', [{name:'Moon',sign:'Pisces',fullDegree:null}, {name:'Sun',sign:'Sagittarius'}]);
  assert.equal(result.lunar.sign, 'Pisces');
  assert.equal(result.lunar.nakshatra, undefined);
  assert.equal(result.lunar.pada, undefined);
  assert.equal(result.lunar.phase, null);
  assert.ok(result.topics.career);
});

test('different birth stars use their own guidance for the same transit and local day', () => {
  const planets = [{name:'Moon',sign:'Aquarius',fullDegree:313}, {name:'Sun',sign:'Sagittarius',fullDegree:241}];
  const hasta = reading('2026-12-17',planets,[{name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo',nakshatra:'Hast'}]);
  const ashlesha = reading('2026-12-17',planets,[{name:'Ascendant',sign:'Virgo'},{name:'Moon',sign:'Cancer',nakshatra:'Ashlesha'}]);
  assert.equal(hasta.lunar.nakshatra,ashlesha.lunar.nakshatra);
  for (const key of ['headline','action','luckyNumber']) assert.notEqual(hasta[key],ashlesha[key]);
  for (const key of ['career','love','emotion']) assert.notEqual(hasta.topics[key],ashlesha.topics[key]);
});

test('today uses the selected city date at rollover and keeps only timings inside that date', () => {
  const instant = new Date('2026-12-16T20:00:00Z');
  const india = predictionWindow('Asia/Kolkata',instant);
  assert.equal(india.start.toISOString().slice(0,10),'2026-12-17');
  assert.equal(predictionWindow('America/Toronto',instant).start.toISOString().slice(0,10),'2026-12-16');
  const yesterday = [{name:'Night',start:'2026-12-16T12:30:00Z',end:'2026-12-17T00:30:00Z'}];
  const today = [{name:'Day',start:'2026-12-17T00:30:00Z',end:'2026-12-17T12:30:00Z'},
    {name:'Night',start:'2026-12-17T12:30:00Z',end:'2026-12-18T00:30:00Z'}];
  const rows = timingsOnLocalDate(india,yesterday,today);
  assert.equal(rows.length,3);
  assert.equal(rows[0].start,'2026-12-16T18:30:00.000Z');
  assert.equal(rows.at(-1).end,'2026-12-17T18:30:00.000Z');
});
