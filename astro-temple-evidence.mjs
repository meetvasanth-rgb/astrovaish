const DEITIES = {
  shiva:['Shiva','சிவன்','शिव'],
  dakshinamurthy:['Dakshinamurthy','தட்சிணாமூர்த்தி','दक्षिणामूर्ति'],
  gauri:['Gauri (Parvati)','கௌரி (பார்வதி அம்மன்)','गौरी (पार्वती)'],
  amman:['Amman','அம்மன்','अम्मन'],
  murugan:['Murugan (Skanda)','முருகன்','मुरुगन (स्कंद)'],
  ganesha:['Ganesha','விநாயகர்','गणेश'],
  hanuman:['Hanuman','அனுமன்','हनुमान'],
  durga:['Durga','துர்க்கை','दुर्गा'],
  vishnu:['Perumal (Vishnu)','பெருமாள் (விஷ்ணு)','विष्णु'],
  lakshmi:['Lakshmi','லட்சுமி','लक्ष्मी'],
  saraswati:['Saraswati','சரஸ்வதி','सरस्वती'],
  surya:['Surya','சூரிய பகவான்','सूर्य देव'],
  bhairava:['Bhairava','பைரவர்','भैरव'],
  ayyappa:['Ayyappa','ஐயப்பன்','अय्यप्पा']
};
const WEEKDAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const LANGUAGES = ['en','ta','hi'];
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const PLANETS = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const DASHA = ['Mahadasha','Antardasha','Pratyantardasha'];
const WORDS = {
  en:{ signs:SIGNS, planets:PLANETS, dasha:DASHA },
  ta:{ signs:['மேஷம்','ரிஷபம்','மிதுனம்','கடகம்','சிம்மம்','கன்னி','துலாம்','விருச்சிகம்','தனுசு','மகரம்','கும்பம்','மீனம்'],
    planets:['சூரியன்','சந்திரன்','செவ்வாய்','புதன்','குரு','சுக்கிரன்','சனி','ராகு','கேது'], dasha:['மகாதசை','அந்தரதசை','பிரத்யந்தர தசை'] },
  hi:{ signs:['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुंभ','मीन'],
    planets:['सूर्य','चंद्र','मंगल','बुध','गुरु','शुक्र','शनि','राहु','केतु'], dasha:['महादशा','अंतर्दशा','प्रत्यंतर दशा'] }
};

export function astroTempleEvidence(chart) {
  const facts = new Map();
  for (const { planet, sign, house } of chart?.natal_planets ?? []) {
    if (PLANETS.includes(planet) && SIGNS.includes(sign) && Number.isInteger(house) && house >= 1 && house <= 12) {
      facts.set(`natal_${planet.toLowerCase()}`, { planet, sign, house });
    }
  }
  for (const { level, planet, start, end } of chart?.current_vimshottari_dasha_levels ?? []) {
    const kind = level.split(' ')[0];
    if (DASHA.includes(kind) && PLANETS.includes(planet) && start && end) {
      facts.set(kind.toLowerCase(), { kind, planet });
    }
  }
  return facts;
}

function factText(fact, language) {
  const words = WORDS[language];
  const planet = words.planets[PLANETS.indexOf(fact.planet)];
  if (fact.kind) return `${planet} ${words.dasha[DASHA.indexOf(fact.kind)]}`;
  const sign = words.signs[SIGNS.indexOf(fact.sign)];
  if (language === 'ta') return `${planet} · ${sign} · ${fact.house}-ஆம் வீடு`;
  if (language === 'hi') return `${planet} · ${sign} · भाव ${fact.house}`;
  return `Natal ${planet} · ${sign} · house ${fact.house}`;
}

export function astroTemplePrompt(facts, language) {
  const factList = [...facts].map(([id,fact]) => `${id} = ${factText(fact,'en')}`).join('\n');
  return `Independently choose an optional temple recommendation for this user using only the checked chart facts below. You decide which facts, if any, matter to your recommendation. Return exactly one JSON object and no prose, with these keys: deity (one of ${Object.keys(DEITIES).join(', ')} or null), weekday (one of ${WEEKDAYS.join(', ')} or null), evidence (up to two fact IDs, or their exact full lines, copied from the list below). Use null for deity if you have no recommendation. Use an empty evidence array if the suggestion is general rather than chart-based. A weekday is optional and does not have to come from the chart. Use the checked facts over any conflicting chart calculations. Astrovaish will display the chosen deity, weekday and evidence in the user's language (${language}). Do not add fields or write any chart facts in your own words.\n\nChecked chart facts:\n${factList || 'No checked chart placements or periods are available.'}`;
}

export function renderAstroTempleReply(reply, facts, language) {
  let selection;
  try {
    const json = reply.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
    selection = JSON.parse(json);
  } catch { return null; }
  if (!selection || Object.keys(selection).some(key => !['deity','weekday','evidence'].includes(key))) return null;
  const { deity, weekday, evidence } = selection;
  if ((deity !== null && (typeof deity !== 'string' || !Object.hasOwn(DEITIES,deity))) || (weekday !== null && !WEEKDAYS.includes(weekday))
    || !Array.isArray(evidence) || evidence.length > 2) return null;
  const exactLines = new Map([...facts].map(([id,fact]) => [`${id} = ${factText(fact,'en')}`,id]));
  const evidenceIds = evidence.map(value => typeof value === 'string' && (facts.has(value) ? value : exactLines.get(value)));
  if (evidenceIds.some(id => !id)) return null;

  const name = deity === null ? null : DEITIES[deity][LANGUAGES.indexOf(language)];
  const citedFacts = [...new Set(evidenceIds)].map(id => factText(facts.get(id),language));
  const day = weekday && new Intl.DateTimeFormat(`${language}-IN`,{weekday:'long',timeZone:'UTC'})
    .format(new Date(Date.UTC(2026,0,5 + WEEKDAYS.indexOf(weekday))));
  const copy = {
    en:{ title:name ? `Consider a temple with a ${name} shrine.` : 'Astro Chat had no specific temple recommendation.',
      evidence:'Chart facts Astro Chat cited', general:'Astro Chat gave this as a general devotional suggestion.',
      weekday:`${day} is an optional day for a weekly visit.` },
    ta:{ title:name ? `${name} சன்னதி உள்ள கோயிலுக்குச் செல்லலாம்.` : 'ஆஸ்ட்ரோ சாட் ஒரு குறிப்பிட்ட கோயிலைப் பரிந்துரைக்கவில்லை.',
      evidence:'இந்தப் பரிந்துரைக்கு ஆஸ்ட்ரோ சாட் எடுத்துக்கொண்ட ஜாதக விவரங்கள்', general:'இது ஆஸ்ட்ரோ சாட்டின் பொதுவான வழிபாட்டுப் பரிந்துரை.',
      weekday:`வாரந்தோறும் தரிசனம் செய்ய ${day} ஒரு விருப்பமான நாள்.` },
    hi:{ title:name ? `${name} के मंदिर या सन्निधि में दर्शन कर सकते हैं।` : 'एस्ट्रो चैट ने किसी विशेष मंदिर का सुझाव नहीं दिया।',
      evidence:'एस्ट्रो चैट ने कुंडली के ये तथ्य चुने', general:'यह एस्ट्रो चैट का सामान्य भक्ति सुझाव है।',
      weekday:`साप्ताहिक दर्शन के लिए ${day} एक वैकल्पिक दिन है।` }
  }[language];
  const rationale = name && (citedFacts.length ? `${copy.evidence}\n${citedFacts.map(fact => `• ${fact}`).join('\n')}` : copy.general);
  return [copy.title, rationale, name && day && copy.weekday].filter(Boolean).join('\n\n');
}
