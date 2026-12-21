import test from 'node:test';
import assert from 'node:assert/strict';
import { chartContext, cleanAiQuestion, createMeeraFollowups, createMeeraReply, createRishiReply, currentTransitBirth, forecastAntardashas, forecastHorizonYears, forecastTransitDates, loadAiHistory, loadAiProfile, meeraYearWindow, needsCurrentTransits, personalRelationshipReply, rahuKetuRequest, saveAiMessage, saveAiProfile } from './ai-chat.mjs';

test('Meera keeps standalone annual readings separate from earlier projects and includes wellbeing', async () => {
  const asOf = new Date('2026-12-15T10:00:00Z');
  const env = {CLAUDE_API_KEY:'test-key'};
  const history = [
    {role:'user',content:'When should I launch Astrovaish?'},
    {role:'assistant',content:'Start with a limited rollout for Astrovaish.'}
  ];
  const chart = chartContext([{name:'Ascendant',sign:'Aries'},{name:'Mars',sign:'Taurus'}],{
    minor:{planet:'Moon',start:'30-9-2025',end:'30-1-2027'}
  });
  chart.forecast_antardashas = [{planet:'Mars',start:'30-1-2027',end:'6-1-2028'}];
  const annualQuestions = [
    ['hows year 2027 for me astrologically','en','Review where your efforts are paying off.'],
    ['How is my business in 2027?','en','Look at work that earns repeat demand.'],
    ['2027 எனக்கு எப்படி இருக்கும்?','ta','உங்கள் முயற்சிகளில் எது பலன் தருகிறது என்று பாருங்கள்.'],
    ['2027 मेरे लिए कैसा रहेगा?','hi','देखें कि आपके किन प्रयासों का फल मिल रहा है।']
  ];
  for (const [question,language,draft] of annualQuestions) {
    const reply = await createMeeraReply({question,chart,history,asOf,language,yearWindow:meeraYearWindow(question,asOf)},env,async (_url,options) => {
      const {system,messages} = JSON.parse(options.body);
      assert.deepEqual(messages,[{role:'user',content:question}]);
      assert.match(system,/Work or Business, Money, Family & Relationships, Health, and Emotional Wellbeing/);
      assert.match(system,/When they name specific areas, cover those areas only/);
      assert.match(system,/without forecasting symptoms or conditions/);
      assert.match(system,/Mars Antardasha: 30-1-2027/);
      return Response.json({content:[{type:'text',text:draft}]});
    });
    assert.equal(reply,draft);
  }

  for (const question of ['Should I launch it in February?', 'How will that project do in 2027?']) {
    await createMeeraReply({question,chart,history,asOf},env,async (_url,options) => {
      const {messages} = JSON.parse(options.body);
      assert.deepEqual(messages,[...history,{role:'user',content:question}]);
      return Response.json({content:[{type:'text',text:'Treat it as a point to review the launch.'}]});
    });
  }

  const [question,language,reply] = annualQuestions[0];
  const suggestion = 'Does my chart favour growing my existing work or trying a new venture in 2027?';
  const suggestions = await createMeeraFollowups({question,reply,context:history,language,asOf},env,async (_url,options) => {
    const {messages} = JSON.parse(options.body);
    assert.deepEqual(JSON.parse(messages[0].content),{question,reply,context:[]});
    return Response.json({content:[{type:'text',text:JSON.stringify([suggestion])}]});
  });
  assert.deepEqual(suggestions,[suggestion]);
});

test('Meera keeps yearly text sections and preserves the verified family timing', async () => {
  const asOf = new Date('2026-12-15T10:00:00Z');
  const question = 'How does 2027 look for my business, finances and family over the next year?';
  const chart = chartContext([], {
    minor:{planet:'Moon',start:'30-9-2025',end:'30-1-2027'}
  });
  chart.forecast_antardashas = [{planet:'Mars',start:'30-1-2027',end:'6-1-2028'}];
  const input = {question,chart,asOf,yearWindow:meeraYearWindow(question,asOf)};
  const draft = 'Start with the operations you can improve. Mars Antardasha begins on 2 February 2027.\n\n## **Business**\nReview repeat demand before expanding.\n\n### Money\n\nTrack collections and recurring costs.\n\n## Family & Relationships\n\nAgree on how much time the business can take each week.';
  const reply = await createMeeraReply(input,{CLAUDE_API_KEY:'test-key'},async (_url,options) => {
    const {system} = JSON.parse(options.body);
    assert.match(system,/Answer for the calendar year 2027/);
    assert.match(system,/give each area its own section/);
    assert.match(system,/Skip headings for focused questions and short follow-ups/);
    return Response.json({content:[{type:'text',text:draft}]});
  });
  assert.equal(reply,[
    'Start with the operations you can improve.',
    'Moon Antardasha ends on 30 January 2027 and Mars Antardasha begins.',
    '## Business\n\nReview repeat demand before expanding.',
    '## Money\n\nTrack collections and recurring costs.',
    '## Family & Relationships\n\nAgree on how much time the business can take each week.'
  ].join('\n\n'));

  const voiceQuestion = 'How is 2027 for my work?';
  const spoken = await createMeeraReply({...input,question:voiceQuestion,voice:true},{CLAUDE_API_KEY:'test-key'},async (_url,options) => {
    const {system} = JSON.parse(options.body);
    assert.match(system,/Avoid headings, lists and abbreviations/);
    assert.match(system,/not an announcer, lecturer, report reader or motivational speaker/);
    assert.match(system,/calm and gently reassuring/);
    assert.match(system,/Do not add giggles, laughter, sighs or dramatic reactions/);
    assert.match(system,/Give one idea at a time/);
    assert.match(system,/no more than two and vary them across turns/);
    assert.doesNotMatch(system,/give each area its own section/);
    return Response.json({content:[{type:'text',text:'Focus on one change at work.'}]});
  });
  assert.equal(spoken,'Focus on one change at work.');

  const tamilSpoken = await createMeeraReply({...input,question:'வேலை மாறலாமா?',voice:true,language:'ta'},
    {CLAUDE_API_KEY:'test-key'},async (_url,options) => {
      const {system} = JSON.parse(options.body);
      assert.match(system,/respectful “நீங்க” and “உங்க”/);
      assert.match(system,/“இருக்கீங்க”, “சொல்லுங்க”, “பாத்துட்டு”, “ஆனா”/);
      assert.match(system,/“job”, “career” or “plan”/);
      assert.match(system,/Never use “டா”, “டி”, “மச்சான்”/);
      assert.match(system,/silently check whether someone would naturally say it aloud/);
      assert.match(system,/Preserve the verified chart calculations and interpretation/);
      return Response.json({content:[{type:'text',text:'சரி, கொஞ்சம் பாத்துட்டு பேசலாம்.'}]});
    });
  assert.equal(tamilSpoken,'சரி, கொஞ்சம் பாத்துட்டு பேசலாம்.');
});

test('voice rapport uses the caller name once when the server schedules it', async () => {
  const question = 'What should I focus on at work?';
  const reply = await createMeeraReply({question,voice:true,callerName:'Vasanth'},
    {CLAUDE_API_KEY:'test-key'},async () => Response.json({content:[{type:'text',text:'Focus on one practical priority this week.'}]}));
  assert.equal(reply,'Vasanth, Focus on one practical priority this week.');
});

test('general guidance hides planetary explanations while voice keeps a next-question hook', async () => {
  const question = 'When should I review my work plan?';
  const reply = await createMeeraReply({question,voice:true,mode:'general'},
    {CLAUDE_API_KEY:'test-key'},async (_url,options) => {
      const {system} = JSON.parse(options.body);
      assert.match(system,/GENERAL GUIDANCE MODE/);
      assert.match(system,/do not name or identify any planet/);
      assert.match(system,/End with one short, natural question/);
      return Response.json({content:[{type:'text',text:'Review it on 30 January 2027. What decision would you like to examine next?'}]});
    });
  assert.equal(reply,'Review it on 30 January 2027. What decision would you like to examine next?');
});

test('family timing uses a contiguous verified Dasha and preserves the earlier question for both astrologers', async () => {
  const chart = chartContext([
    { name:'Ascendant', sign:'Aries' }, { name:'Rahu', sign:'Cancer' }, { name:'Mars', sign:'Taurus' }
  ], {
    minor:{ planet:'Moon', start:'30-9-2025', end:'30-1-2027' },
    sub_minor:{ planet:'Venus', start:'16-10-2026', end:'5-1-2027' }
  });
  chart.forecast_antardashas = [
    { planet:'Mars', start:'30-1-2027', end:'6-1-2028' }
  ];
  const earlier = 'Are there any family conflicts I should watch out for?';
  const question = 'would my famil relationship increase harmony after jan 2027';
  const history = [{ role:'user', content:earlier }, { role:'assistant', content:'Check the Mars and Rahu sub-periods in December.' }];
  const input = { question, history, chart, asOf:new Date('2026-12-05T12:00:00Z') };
  const draft = 'Family conversations may become more direct. After that date, the Dasha shifts to Venus from 5 January 2027. Pick one recurring disagreement to talk through when everyone is calm.';
  const boundary = /VERIFIED CURRENT BOUNDARY: Moon Antardasha ends on 30 January 2027 and Mars Antardasha begins/;
  const expected = 'Family conversations may become more direct.\n\nMoon Antardasha ends on 30 January 2027 and Mars Antardasha begins.\n\nPick one recurring disagreement to talk through when everyone is calm.';
  const meera = await createMeeraReply(input, { CLAUDE_API_KEY:'test-key' }, async (_url, options) => {
    const { system, messages } = JSON.parse(options.body);
    assert.match(system, boundary);
    assert.doesNotMatch(system, /16-10-2026/);
    assert.deepEqual(messages, [...history, { role:'user', content:question }]);
    return Response.json({ content:[{ type:'text', text:draft }] });
  });
  const rishiRequests = [];
  assert.equal(meera, expected);
  const rishi = await createRishiReply(input, { SARVAM_API_KEY:'test-key' }, async (_url, options) => {
    const { messages } = JSON.parse(options.body);
    assert.match(messages[0].content, boundary);
    assert.doesNotMatch(messages[0].content, /16-10-2026/);
    rishiRequests.push(messages);
    return Response.json({ choices:[{ message:{ content:draft } }] });
  });
  assert.equal(rishi, expected);
  assert.deepEqual(rishiRequests[0].slice(1), [...history, { role:'user', content:question }]);
  assert.ok(rishiRequests[1][0].content.includes(earlier));
  assert.ok(!rishiRequests[1][0].content.includes(history[1].content));
});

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
  assert.equal(forecastHorizonYears('Will I get married again?'), 2);
  assert.equal(forecastHorizonYears('எனக்கு மறுமணம் நடக்குமா?'), 2);
  const transit = currentTransitBirth({ tzone:5.5, lat:9, lon:78 }, new Date('2026-12-02T20:45:00Z'));
  assert.deepEqual({ day:transit.day, month:transit.month, year:transit.year, hour:transit.hour, min:transit.min }, { day:3, month:12, year:2026, hour:2, min:15 });
});

test('written-out annual horizons request midpoint and endpoint checkpoints', () => {
  const now = new Date('2026-12-02T10:00:00Z');
  const dates = forecastTransitDates('How is my horoscope for the next one year?', now);
  assert.deepEqual(dates.map(date => date.toISOString().slice(0,10)), ['2026-12-02','2027-06-02','2027-12-02']);
  assert.deepEqual(forecastTransitDates('Over the next year, should I start a paid pilot?', now), dates);
  assert.deepEqual(forecastAntardashas([
    { planet:'Sun', start:'1-1-2025', end:'1-10-2025' },
    { planet:'Moon', start:'30-9-2025  7:00', end:'30-1-2027  7:00' },
    { planet:'Mars', start:'30-1-2027  7:00', end:'2-1-2028  4:00' }
  ], now, dates.at(-1)).map(period => period.planet), ['Moon','Mars']);
});

test('both astrologers use the dedicated December Rahu–Ketu calculation', async () => {
  const now = new Date('2026-12-02T10:00:00Z');
  const question = 'How is my Rahu Ketu peyarchi on Dec 6 2026?';
  for (const query of [question,'How is my Rahu Ketu peyarchi in December 2026?',
    '6 டிசம்பர் 2026 அன்று ராகு கேது பெயர்ச்சி எப்படி இருக்கும்?', '6 दिसंबर 2026 का राहु केतु गोचर मेरे लिए कैसा होगा?']) {
    const window = rahuKetuRequest(query, now);
    assert.equal(window.referenceDate.toISOString(), '2026-12-01T12:00:00.000Z');
    assert.equal(window.upcomingDays, 31);
  }
  assert.equal(rahuKetuRequest('Where is my natal Rahu?', now), null);
  const chart = { rahu_ketu_cycle:{
    start:'2026-12-06', end:'2028-06-24',
    rahu:{ sign:'Capricorn', moonHouse:5, ascendantHouse:10 },
    ketu:{ sign:'Cancer', moonHouse:11, ascendantHouse:4 }
  } };
  const rishi = await createRishiReply({ question, chart }, {}, () => assert.fail('Rishi uses the cycle directly'));
  assert.match(rishi, /Around 6 December 2026.*Capricorn.*Cancer/);
  assert.match(rishi, /group projects/);
  const meera = await createMeeraReply({ question, chart }, {CLAUDE_API_KEY:'test-only'}, async (_url, options) => {
    const { system } = JSON.parse(options.body);
    assert.match(system, /RAHU–KETU SIDEREAL CYCLE/);
    assert.match(system, /Capricorn, House 5 from birth Moon/);
    assert.match(system, /around 2026-12-06/);
    return { ok:true, async json(){ return { content:[{ type:'text', text:'Review your creative and group commitments.' }] }; } };
  });
  assert.match(meera, /creative and group/);
});

test('Rishi Dev uses the Sarvam conversational model and verified facts', async () => {
  const requests=[];
  const reply = await createRishiReply({
    question:'What does my current Dasha suggest I should focus on?',
    chart:chartContext([{ name:'Ascendant', sign:'Aries' }, { name:'Moon', sign:'Virgo' }], {
      major:{ planet:'Jupiter', start:'31-5-2014', end:'31-5-2030' },
      minor:{ planet:'Moon', start:'30-9-2025', end:'30-1-2027' }
    }),
    history:[]
  }, { SARVAM_API_KEY:'test-key' }, async (url, options) => {
    requests.push({ url, options, body:JSON.parse(options.body) });
    return { ok:true, async json() { return { choices:[{ message:{ content:'**Focus** on steady routines. This reading is limited by the absence of later transit snapshots beyond December 2026.' } }] }; } };
  });
  const request=requests[0];
  assert.equal(reply, 'Focus on steady routines.');
  assert.equal(requests.length,2);
  assert.equal(request.url, 'https://api.sarvam.ai/v1/chat/completions');
  assert.equal(request.options.headers['api-subscription-key'], 'test-key');
  assert.equal(request.body.model, 'sarvam-105b-conversations');
  assert.match(request.body.messages[0].content, /VERIFIED CHART FACTS/);
  assert.match(request.body.messages[0].content, /Virgo/);
  assert.match(request.body.messages[0].content, /NATAL PLANETS/);
  assert.match(request.body.messages[0].content, /"none" is neutral/i);
  assert.match(request.body.messages[0].content, /plain text only/i);
  assert.match(request.body.messages[0].content, /An empty house is not a reason to refuse a reading/i);
  assert.match(request.body.messages[0].content, /Future transit dates are unnecessary for a reading about what to focus on now/);
  assert.match(requests[1].body.messages[0].content, /final factual editor/i);
  assert.match(requests[1].body.messages[0].content, /A dated transit snapshot proves only that date/i);
  assert.match(requests[1].body.messages[0].content, /Remove boilerplate about missing future transit snapshots/);
});

test('a current Dosha question is distinguished from Dasha without inventing an affliction', async () => {
  let called=false;
  const reply=await createRishiReply({question:'How is my current dosha?',chart:{current_vimshottari_dasha_levels:[{level:'Mahadasha (major period)',planet:'Jupiter',start:'2014',end:'2030'}]}},{SARVAM_API_KEY:'test-key'},async()=>{called=true;});
  assert.equal(called,false);
  assert.match(reply,/mean your current Dasha, not Dosha/i);
  assert.match(reply,/Jupiter/);
  assert.match(reply,/will not invent/i);
  assert.doesNotMatch(reply,/Kaal Sarp-type/i);
});

test('temple questions suggest one weekly visit in English and Tamil', async () => {
  const natal = [
    {name:'Sun',sign:'Taurus',fullDegree:56.33},{name:'Moon',sign:'Virgo',fullDegree:162.71},
    {name:'Mars',sign:'Taurus',fullDegree:40.47},{name:'Mercury',sign:'Gemini',fullDegree:71.54},
    {name:'Jupiter',sign:'Virgo',fullDegree:157.15},{name:'Venus',sign:'Gemini',fullDegree:73.33},
    {name:'Saturn',sign:'Virgo',fullDegree:159.43},{name:'Rahu',sign:'Cancer',fullDegree:100.4},
    {name:'Ketu',sign:'Capricorn',fullDegree:280.4}
  ];
  const chart = chartContext(natal, { major: { planet: 'Jupiter' } });
  const failIfCalled = () => assert.fail('Temple suggestions should not call the language model');
  const ask = chart => createRishiReply({ question: 'Which temple should I visit?', chart }, {}, failIfCalled);
  const english = await ask(chart);
  assert.match(english, /Every Friday.*Gauri/);
  assert.match(english, /Atmakaraka is Sun.*Leo.*Cancer.*ruling planet, Moon/);
  assert.equal(await ask(chartContext(natal, { major: { planet: 'Saturn' } })), english);
  const differentChart = natal.map(row => row.name === 'Mars' ? {...row, fullDegree:51.5} : row);
  assert.match(await ask(chartContext(differentChart)), /Every Tuesday.*Murugan/);
  const tamil = await createRishiReply({ question: 'எந்த கோயிலுக்குச் செல்லலாம்?', chart }, {}, failIfCalled);
  assert.match(tamil, /கௌரி.*வெள்ளிக்கிழமை/);
  assert.match(await ask(chartContext(natal.slice(0,-1))), /family temple/);
});

test('second marriage and software questions use deterministic chart logic without an LLM call', async () => {
  const planets=[
    {name:'Ascendant',sign:'Aries',normDegree:25.34},{name:'Sun',sign:'Taurus',normDegree:26.33},{name:'Mars',sign:'Taurus',normDegree:10.47},
    {name:'Mercury',sign:'Gemini',normDegree:11.54},{name:'Venus',sign:'Gemini',normDegree:13.33},{name:'Moon',sign:'Virgo',normDegree:12.71},
    {name:'Jupiter',sign:'Virgo',normDegree:7.15},{name:'Saturn',sign:'Virgo',normDegree:9.43},{name:'Rahu',sign:'Cancer',normDegree:10.4},{name:'Ketu',sign:'Capricorn',normDegree:10.4}
  ];
  const dasha={major:{planet:'Jupiter',start:'31-5-2014',end:'31-5-2030'},minor:{planet:'Moon',start:'30-9-2025',end:'30-1-2027'},sub_minor:{planet:'Venus',start:'16-10-2026',end:'5-1-2027'}};
  const transit=[[{name:'Jupiter',sign:'Leo'},{name:'Saturn',sign:'Pisces'},{name:'Rahu',sign:'Aquarius'}]];
  const chart=chartContext(planets,dasha,transit,['2026-12-02T00:00:00.000Z']);
  chart.forecast_antardashas = [{ planet:'Mars', start:'30-1-2027', end:'2-1-2028' }];
  let called=false;
  const marriage=await createRishiReply({question:'Is there a possibility for second marriage?',chart},{},async()=>{called=true;});
  const business=await createRishiReply({question:'I want to develop software and expand in the next year. Is that fine?',chart,asOf:new Date('2026-12-03T06:00:00Z')},{},async()=>{called=true;});
  const question='Hows my business and financial situation for next 1 year?';
  const asOf=new Date('2026-12-03T06:00:00Z');
  const outlook=await createRishiReply({question,chart,asOf},{},async()=>{called=true;});
  const noNextPeriod=await createRishiReply({question,chart:{...chart,forecast_antardashas:[]},asOf},{},async()=>{called=true;});
  assert.equal(called,false);
  assert.match(marriage,/^Yes, a second marriage is possible/);
  assert.match(marriage,/Venus rules partnerships.*3rd house/i);
  assert.doesNotMatch(marriage,/empty|unoccupied|Kaal Sarp/i);
  assert.match(business,/start with a paid pilot/i);
  assert.match(business,/Moon Antardasha ends on 30 January 2027 and Mars Antardasha begins/);
  assert.match(business,/planning checkpoint to review paid demand/i);
  assert.doesNotMatch(business,/2026-12-02|5 January|ideal|2nd house/i);
  assert.match(outlook,/^The chart puts the early focus on day-to-day workload and running costs/);
  assert.match(outlook,/Until 30 January 2027, Moon Antardasha.*overdue invoices/);
  assert.match(outlook,/From 30 January 2027, Mars Antardasha.*cash reserves.*Check the margins/);
  assert.doesNotMatch(outlook,/February|February 2027|windfall|paid pilot|5 January/i);
  assert.doesNotMatch(noNextPeriod,/Mars Antardasha|From 30 January 2027/);
});

test('Rishi gives a chart-based reading for remarriage with an eighth-house lord and a verified partnership period', async () => {
  const chart = chartContext([
    { name:'Ascendant', sign:'Scorpio' },
    { name:'Venus', sign:'Gemini' },
    { name:'Saturn', sign:'Scorpio' }
  ], { minor:{ planet:'Ketu', start:'2-1-2026', end:'9-1-2027' } });
  chart.forecast_antardashas = [
    { planet:'Ketu', start:'2-1-2026', end:'9-1-2027' },
    { planet:'Venus', start:'9-1-2027', end:'10-9-2029' }
  ];
  const question = "How's my love life? Do I have any possibility of second marriage as am divorced?";
  const asOf = new Date('2026-12-03T12:00:00Z');
  const ask = input => createRishiReply({ question, chart:input, asOf }, {}, () => assert.fail('No model call needed'));
  const reply = await ask(chart);
  assert.match(reply, /^Yes, a second marriage is possible/);
  assert.match(reply, /Venus rules partnerships.*8th house.*build trust gradually/);
  assert.match(reply, /Saturn’s aspect on your partnership house/);
  assert.match(reply, /Venus’s Antardasha begins on 9 January 2027/);
  assert.doesNotMatch(reply, /Jupiter|transit|you will marry/i);
  assert.doesNotMatch(await ask({ ...chart, forecast_antardashas:[] }), /9 January 2027|Venus’s Antardasha/);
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

test('Meera uses Claude with the verified chart and her own conversation only', async () => {
  const userId = 'specialist-history-test';
  await saveAiMessage(userId, 'user', 'Rishi-only context');
  await saveAiMessage(userId, 'user', 'Meera-only context', 'meera');
  const history = await loadAiHistory(userId, 10, 'meera');
  const reply = await createMeeraReply({
    question:'What should I focus on?', history,
    chart:chartContext([{ name:'Ascendant', sign:'Virgo' }, { name:'Venus', sign:'Capricorn' }])
  }, { CLAUDE_API_KEY:'test-only' }, async (url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(options.headers['x-api-key'], 'test-only');
    assert.equal(body.model, 'claude-sonnet-5-5');
    assert.match(body.system, /VERIFIED CHART FACTS/);
    assert.match(body.system, /Virgo/);
    assert.deepEqual(body.messages.map(message => message.content), ['Meera-only context', 'What should I focus on?']);
    return {
      ok:true,
      async json() { return { content:[{ type:'thinking', thinking:'Private reasoning' }, { type:'text', text:'Make time for a shared activity.' }] }; }
    };
  });
  assert.equal(reply, 'Make time for a shared activity.');
  assert.deepEqual(await loadAiHistory(userId), [{ role:'user', content:'Rishi-only context' }]);
});

test('Meera leads with practical Tamil guidance and removes the stock prediction disclaimer', async () => {
  const lead = 'வேலையில் முன்னேற, முக்கியமான இரண்டு பணிகளைத் தேர்ந்தெடுத்து அவற்றை முதலில் முடித்துவிடுங்கள்.';
  const caution = 'புதிய பொறுப்பை ஏற்கும் முன், அதற்கு நேரம் இருக்கிறதா என்று பாருங்கள்.';
  const chart = chartContext([{ name:'Ascendant', sign:'Aries' }, { name:'Mercury', sign:'Gemini' }]);
  const reply = await createMeeraReply({
    question:'வேலையில் எப்படி முன்னேறலாம்?', chart, language:'ta'
  }, { CLAUDE_API_KEY:'test-only' }, async (_url, options) => {
    const { system } = JSON.parse(options.body);
    assert.match(system, /Start by answering the user's question with your clearest chart-based judgment/);
    assert.match(system, /Write the entire reply in Tamil/);
    return {
      ok:true,
      async json() {
        return { content:[{ type:'text', text:lead + ' இது ஒரு கவனப் பகுதி மட்டுமே, முடிவுகளின் கணிப்பு அல்ல.\n\n' + caution }] };
      }
    };
  });
  assert.equal(reply, lead + '\n\n' + caution);
});

test('the earlier Perumal recommendation is labeled as superseded', async () => {
  const userId = 'old-temple-advice-test';
  const oldAdvice = 'Every Thursday: a nearby Perumal (Vishnu) temple\n\nThis is an optional devotional practice for the Jupiter Mahadasha shown in your chart.';
  await saveAiMessage(userId, 'assistant', oldAdvice);
  await saveAiMessage(userId, 'assistant', 'Every Friday: a nearby Gauri (Parvati or Amman) temple');
  const [old, current] = await loadAiHistory(userId);
  assert.ok(old.content.startsWith('Earlier advice (superseded).'));
  assert.ok(old.content.endsWith(oldAdvice));
  assert.match(current.content, /^Every Friday/);
});

test('love-life timing uses confirmed Dasha boundaries without prescribing dates from Venus snapshots', async () => {
  const chart = chartContext(
    [{ name:'Ascendant', sign:'Aries' }, { name:'Venus', sign:'Gemini' }],
    { major:{ planet:'Jupiter' }, minor:{ planet:'Moon', start:'30-9-2025', end:'30-1-2027' }, sub_sub_sub_minor:{ planet:'Venus' } },
    ['Libra', 'Sagittarius', 'Libra'].map(sign => [{ name:'Venus', sign }]),
    [2026, 2027, 2028].map(year => `${year}-12-02T15:00:00Z`)
  );
  const reply = await createRishiReply({ question:'hows my love life for next 2 years', chart, asOf:new Date('2026-12-03T06:00:00Z') }, {},
    () => assert.fail('Relationship replies should use the chart directly'));
  assert.match(reply, /connection.*regular conversations/);
  assert.match(reply, /Moon Antardasha ends on 30 January 2027.*planning checkpoint/);
  assert.doesNotMatch(reply, /2 December|occupants|Prana Dasha|UTC|House [0-9]/i);
  const themesQuestion = 'Based on my horoscope, what relationship themes and timing should I pay attention to over the next six months? I’m married.';
  const themesReply = await createRishiReply({ question:themesQuestion, chart, asOf:new Date('2026-12-03T06:00:00Z') }, {},
    () => assert.fail('Relationship-themes wording should use the same chart logic'));
  assert.equal(themesReply, reply);
});

test('a personal marriage disclosure gets a direct reply without astrology or a model call', async () => {
  const reply = await createRishiReply({
    question:"I'm married but unhappy, and now I'm seeing someone else.",
    history:[{ role:'user', content:'hows my love life for next 2 years' }]
  }, {}, () => assert.fail('A personal disclosure should not require a model'));
  assert.match(reply, /^It sounds like you’re unhappy in your marriage/);
  assert.match(reply, /what you and your spouse agreed to/);
  assert.match(reply, /When it’s safe to talk/);
  assert.doesNotMatch(reply, /houses?|dasha|transit|second marriage/i);
});

test('marriage follow-ups use the new detail and ask only one useful question', async () => {
  const question = 'Will my marriage last?';
  const noModel = () => assert.fail('This conversation should not require an astrology or AI lookup');
  const opening = await createRishiReply({ question }, {}, noModel);
  assert.match(opening, /what’s happening between you and what each of you wants/);
  const history = [{ role:'user', content:question }, { role:'assistant', content:opening }];
  const followUp = await createRishiReply({
    question:'We live in the same house and still talk every day.', history
  }, {}, noModel);
  assert.match(followUp, /^You’re still living together and talking/);
  assert.match(followUp, /day-to-day things.*how you both feel/);
  assert.equal(followUp.match(/\?/g)?.length, 1);
  assert.doesNotMatch(followUp, /are you still talking|houses?|dasha|transit/i);
  const wording = await createRishiReply({
    question:'We still live together, but our conversations are only about bills and our child. What should I say first?', history
  }, {}, noModel);
  assert.match(wording, /^“I’d like us to talk about something other than the day-to-day things/);
  assert.doesNotMatch(wording, /\b(?:he|she|wife|husband|chart|dasha)\b/i);
  const hypothetical = personalRelationshipReply('Should we live together again? Will my marriage recover?', history);
  assert.doesNotMatch(hypothetical, /You’re still living together/);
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
