const GEMS = {
  Sun:{ keys:['ruby'], says:['Ruby','மாணிக்கம்','माणिक्य'], planet:['Sun','சூரியன்','सूर्य'] },
  Moon:{ keys:['pearl'], says:['Pearl','முத்து','मोती'], planet:['Moon','சந்திரன்','चंद्र'] },
  Mars:{ keys:['red_coral','coral'], says:['Red coral','சிவப்புப் பவளம்','लाल मूंगा'], planet:['Mars','செவ்வாய்','मंगल'] },
  Mercury:{ keys:['emerald'], says:['Emerald','மரகதம்','पन्ना'], planet:['Mercury','புதன்','बुध'] },
  Jupiter:{ keys:['yellow_sapphire'], says:['Yellow sapphire','புஷ்பராகம் (Yellow Sapphire)','पुखराज'], planet:['Jupiter','குரு','गुरु'] },
  Venus:{ keys:['diamond'], says:['Diamond','வைரம்','हीरा'], planet:['Venus','சுக்கிரன்','शुक्र'] },
  Saturn:{ keys:['blue_sapphire'], says:['Blue sapphire','நீலம் (Blue Sapphire)','नीलम'], planet:['Saturn','சனி','शनि'] }
};

const CATEGORIES = [{ id:'life', house:1 },{ id:'benefic', house:5 },{ id:'lucky', house:9 }];
const LANGUAGES = { en:0, ta:1, hi:2 };

export function isGemstoneQuestion(question) {
  if (/\b(?:gemstones?|birthstones?|navaratnas?|pukhraj|neelam)\b|ர[த்]தினக்?\s*கல்|ரத்தினம்|நவரத்தின|ராசிக்?கல்|புஷ்பராகம்|रत्न|पुखराज|नीलम|രത്ന(?:ക്കല്ല്|ം)|ജന്മരത്ന|రత్నం|జన్మరత్న/iu.test(question)) return true;
  if (/\bwhich (?:stone|diamond|sapphire)\b|எந்தக்?\s*கல்|कौन-सा पत्थर/i.test(question)) return true;
  return /\b(?:stones?|diamonds?|sapphires?|coral|emeralds?|rubies|pearl)\b|கல்|வைரம்|பவளம்|पत्थर|हीरा|मूंगा/i.test(question)
    && /\b(?:wear|ring|horoscope|chart|astrolog\w*|lucky|remedy|suit)\b|அணிய|மோதிரம்|ஜாதகம்|पहन|अंगूठी|कुंडली/i.test(question);
}

export function verifiedGemstoneOptions(chart, suggestion) {
  const result = suggestion?.response ?? suggestion;
  const houses = chart?.derived_vedic_chart?.houses ?? [];
  return CATEGORIES.flatMap(({ id, house }) => {
    const entry = result?.[id.toUpperCase()];
    const lord = houses.find(item=>item.house===house);
    const gem = GEMS[lord?.lord];
    const key = String(entry?.gem_key || entry?.name || '').trim().toLowerCase().replace(/[\s-]+/g,'_');
    return gem?.keys.includes(key) ? [{ id, house, planet:lord.lord, planetHouse:lord.lord_house }] : [];
  });
}

export function rishiGemstoneChoice(options, question) {
  const match = /\b(?:luck|fortune|lucky)\b|அதிர்ஷ்டம்|भाग्य/i.test(question) ? 'lucky'
    : /\b(?:study|education|learning|creative)\b|படிப்பு|கல்வி|पढ़ाई|शिक्षा/i.test(question) ? 'benefic' : 'life';
  return options.find(({ id })=>id===match)?.id ?? null;
}

export function gemstoneChoicePrompt(options) {
  const evidence = options.map(({id,house,planet,planetHouse}) => `${id}: ${GEMS[planet].says[0]}; natal house ${house} lord ${planet}${planetHouse ? `, placed in natal house ${planetHouse}` : ''}`);
  return `Independently choose one optional traditional gemstone in response to the user. Use only the checked candidates below. The life option is based on the ascendant lord, benefic on the fifth-house lord, and lucky on the ninth-house lord. For an everyday ring, consider the ascendant option; if the user's purpose or chart calls for a different option, choose that or decline. A house placement alone does not measure strength. Do not use Dasha dates or imply that wearing a stone changes health, finances, or outcomes. Return exactly one JSON object with a single key named choice. Its value must be one candidate ID listed below, or null if the chart does not support a choice. Astrovaish will explain the verified basis in the user's selected language.\n\nChecked gemstone candidates:\n${evidence.join('\n')}`;
}

export function readGemstoneChoice(raw, options) {
  try {
    const value = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
    if (value && Object.keys(value).length === 1 && (value.choice === null || options.some(({id})=>id===value.choice))) return value.choice;
  } catch { /* Reject responses that cannot be checked against the calculated candidates. */ }
  return undefined;
}

export function checkedGemstoneReply(raw, options, language) {
  const choice = readGemstoneChoice(raw,options);
  if (choice === undefined) {
    const error = {
      en:'I could not verify this gemstone selection against your chart. Please try again.',
      ta:'இந்தக் கல் பரிந்துரையை உங்கள் ஜாதகத்துடன் சரிபார்க்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
      hi:'इस रत्न के सुझाव को आपकी कुंडली से सत्यापित नहीं किया जा सका। कृपया फिर से कोशिश करें।'
    };
    throw new Error(error[language]);
  }
  return gemstoneReply(choice,options,language);
}

export function gemstoneReply(choice, options, language) {
  const option = options.find(({id})=>id===choice);
  if (!option) {
    const none = {
      en:'I don’t see a clear chart-based reason to choose one gemstone for this purpose. You can wear a ring you like as jewellery without assigning it an astrological effect.',
      ta:'இந்த நோக்கத்திற்காக ஒரு குறிப்பிட்ட கல்லைத் தேர்ந்தெடுக்க உங்கள் ஜாதகத்தில் தெளிவான காரணம் தெரியவில்லை. உங்களுக்குப் பிடித்த மோதிரத்தை அணிகலனாக அணியலாம்.',
      hi:'इस उद्देश्य के लिए आपकी कुंडली में किसी एक रत्न को चुनने का स्पष्ट आधार नहीं दिखता। आप अपनी पसंद की अंगूठी आभूषण के रूप में पहन सकते हैं।'
    };
    return none[language];
  }
  const index = LANGUAGES[language];
  const { house, planet, planetHouse } = option;
  const gem = GEMS[planet].says[index];
  const planetName = GEMS[planet].planet[index];
  const englishHouse = house === 1 ? 'your ascendant' : house === 5 ? 'your 5th house' : 'your 9th house';
  const copy = {
    en:`I’d consider ${gem} as your traditional chart-based option.\n\n${planetName} rules ${englishHouse}${planetHouse ? ` and sits in house ${planetHouse} in your birth chart` : ''}. ${gem} is the stone traditionally associated with ${planetName}.\n\nTreat it as an optional choice for jewellery and choose within your budget.`,
    ta:`உங்கள் ஜாதகத்தின் அடிப்படையில் மோதிரத்திற்கு ${gem} ஒரு தேர்வு.\n\n${planetName} உங்கள் ${house === 1 ? 'லக்னத்தின்' : `${house}-ஆம் பாவத்தின்`} அதிபதி.${planetHouse ? ` பிறப்பு ஜாதகத்தில் ${planetHouse}-ஆம் பாவத்தில் இருக்கிறார்.` : ''} ஜோதிட மரபில் ${gem}, ${planetName} தொடர்புடைய கல்.\n\nஉங்களுக்குப் பிடித்திருந்தால் மோதிரமாக அணியலாம். உங்கள் செலவுத் திட்டத்திற்குள் தேர்ந்தெடுங்கள்.`,
    hi:`कुंडली के आधार पर पारंपरिक विकल्प के रूप में ${gem} पर विचार कर सकते हैं।\n\n${planetName} आपके ${house === 1 ? 'लग्न' : `${house}वें भाव`} के स्वामी हैं${planetHouse ? ` और जन्म कुंडली के ${planetHouse}वें भाव में हैं` : ''}। परंपरा में ${gem} को ${planetName} से जोड़ा जाता है।\n\nपसंद हो तो इसे अंगूठी के रूप में पहन सकते हैं। महंगा रत्न खरीदना ज़रूरी नहीं है।`
  };
  return copy[language];
}
