import test from 'node:test';
import assert from 'node:assert/strict';
import { chartContext, cleanAiQuestion, createRishiReply, currentTransitBirth, forecastHorizonYears, loadAiHistory, loadAiProfile, needsCurrentTransits, saveAiMessage, saveAiProfile } from './ai-chat.mjs';

test('AI questions are bounded and chart context keeps verified astrology fields', () => {
  assert.equal(cleanAiQuestion('  What should I focus on now?  '), 'What should I focus on now?');
  assert.throws(() => cleanAiQuestion('Hi'), /complete question/);
  const context = chartContext([
    { name:'Ascendant', sign:'Aries', fullDegree:25.34 },
    { name:'Moon', sign:'Virgo', house:2, fullDegree:162.71, nakshatra:'Hasta', nakshatra_pad:1, ignored:'secret' },
    { name:'Ketu', sign:'Capricorn', house:1, fullDegree:280.4, nakshatra:'Shravana' }
  ], { major:{ planet:'Jupiter', start:'31-5-2014', end:'31-5-2030' } });
  assert.deepEqual(context.ascendant, { sign:'Aries', degree_in_sign:25.34 });
  assert.equal(context.natal_planets[0].house, 6);
  assert.equal(context.natal_planets[0].degree_in_sign, 12.71);
  assert.equal(context.natal_planets[1].house, 10);
  assert.equal(context.derived_vedic_chart.houses[6].lord, 'Venus');
  assert.equal(context.derived_vedic_chart.houses[6].lord_house, null);
  assert.deepEqual(context.derived_vedic_chart.houses[9].occupants, ['Ketu']);
  assert.deepEqual(context.current_vimshottari_dasha_levels, [{ level:'Mahadasha (major period)', planet:'Jupiter', start:'31-5-2014', end:'31-5-2030' }]);
});

test('current questions request transits and use the birth-place timezone', () => {
  assert.equal(needsCurrentTransits('How is my love life at the current time?'), true);
  assert.equal(needsCurrentTransits('How is my business for the next 2 years?'), true);
  assert.equal(needsCurrentTransits('Is there any possiblity for second marriage?'), true);
  assert.equal(needsCurrentTransits('Explain my Moon sign'), false);
  assert.equal(forecastHorizonYears('How is my business for the next 2 years?'), 2);
  assert.equal(forecastHorizonYears('Is there a possibility of second marriage?'), 2);
  const transit = currentTransitBirth({ tzone:5.5, lat:9, lon:78 }, new Date('2026-12-02T20:45:00Z'));
  assert.deepEqual({ day:transit.day, month:transit.month, year:transit.year, hour:transit.hour, min:transit.min }, { day:3, month:12, year:2026, hour:2, min:15 });
});

test('Rishi Dev uses the Sarvam conversational model and verified facts', async () => {
  let request;
  const reply = await createRishiReply({
    question:'What should I focus on?',
    chart:{ natal_planets:[{ name:'Moon', sign:'Virgo' }], current_vimshottari_dasha:{ major:'Saturn' } },
    history:[]
  }, { SARVAM_API_KEY:'test-key' }, async (url, options) => {
    request = { url, options, body:JSON.parse(options.body) };
    return { ok:true, async json() { return { choices:[{ message:{ content:'**Focus** on steady routines.' } }] }; } };
  });
  assert.equal(reply, 'Focus on steady routines.');
  assert.equal(request.url, 'https://api.sarvam.ai/v1/chat/completions');
  assert.equal(request.options.headers['api-subscription-key'], 'test-key');
  assert.equal(request.body.model, 'sarvam-105b-conversations');
  assert.match(request.body.messages[0].content, /VERIFIED CHART FACTS/);
  assert.match(request.body.messages[0].content, /Virgo/);
  assert.match(request.body.messages[0].content, /NATAL PLANETS/);
  assert.match(request.body.messages[0].content, /"none" is neutral/i);
  assert.match(request.body.messages[0].content, /plain text only/i);
  assert.match(request.body.messages[0].content, /An empty house is not a reason to refuse a reading/i);
});

test('AI chat history is retained for the signed-in user', async () => {
  const userId = `user-${Date.now()}`;
  await saveAiMessage(userId, 'user', 'What is my Moon sign?');
  await saveAiMessage(userId, 'assistant', 'Your verified chart shows the Moon in Virgo.');
  assert.deepEqual(await loadAiHistory(userId), [
    { role:'user', content:'What is my Moon sign?' },
    { role:'assistant', content:'Your verified chart shows the Moon in Virgo.' }
  ]);
});

test('the natal chart profile is reused for the same user and birth details', async () => {
  const userId = `profile-${Date.now()}`;
  const birth = { day:11, month:6, year:1981, hour:3, min:52, lat:9.37, lon:78.83, tzone:5.5 };
  const planets = [{ name:'Ascendant', sign:'Aries' }, { name:'Moon', sign:'Virgo' }];
  assert.equal(await loadAiProfile(userId, birth), null);
  await saveAiProfile(userId, birth, planets);
  assert.deepEqual(await loadAiProfile(userId, birth), planets);
  assert.equal(await loadAiProfile(userId, { ...birth, hour:4 }), null);
});
