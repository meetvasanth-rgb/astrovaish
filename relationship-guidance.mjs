const MARRIAGE = /\b(?:marri(?:age|ed)|wife|husband|spouse)\b|திருமணம்|மனைவி|கணவர்|शादी|विवाह|पत्नी|पति/i;
const LEGAL = /\b(?:divorce|alimony|litigation|child custody|legal (?:conflict|fight|battle|separation|settlement|deadline)|mutual consent|(?:get|getting) divorced)\b|விவாகரத்து|ஜீவனாம்சம்|तलाक|गुज़ारा भत्ता/i;
const MATCH = /\b(?:(?:guna|guru)\s+milan|ashtakoot[a]?|kundli matching|compatibility score|[0-9]{1,2}\s*(?:\/|out of)\s*36)\b|குண\s*மிலன்|गुण\s*मिलान/i;
const TRUST = /\b(?:loyalty|loyal|faithful|cheating|find out|discover|third[- ]party influence)\b|விசுவாசம்|दूसरा रिश्ता|वफ़ादार/i;
const OTHER_PARTNER = /\b(?:affair|another (?:woman|man|partner)|relationship with|seeing someone else|both relationships)\b|வேறொரு உறவு|दूसरा रिश्ता/i;
const KEEP_BOTH = /\b(?:continue|keep|stay|remain|maintain|have)\b[^?]*\b(?:and|while|both|also|at the same time)\b|இரண்டு உறவுகளையும்|दोनों रिश्त/i;
const WANT_TO_MARRY = /\b(?:want to marry|can i marry|(?:could|would) i marry|remarry|(?:second|2nd) marriage)\b/i;
const CURRENT_MARRIAGE = /\b(?:(?:am|i['’]m) (?:still )?married|still married|my (?:current |present )?(?:wife|husband|spouse)|my (?:current|present) marriage)\b/i;

const REPLIES = {
  legal:{
    en:'A court fight isn’t inevitable. If both of you want to separate, a local family lawyer or mediator can explain whether mutual consent is available and help you discuss parenting time, children’s expenses, support and property. Before setting a wedding date, have a lawyer check when you’d be legally free to remarry. A Dasha date gives no legal deadline or forecast of alimony.',
    ta:'பிரிவு ஏற்பட்டால் நீதிமன்றத்தில் கடும் மோதல் வரும் என்று சொல்ல முடியாது. இருவரும் பிரிய விரும்பினால், பரஸ்பர சம்மதம், குழந்தைகளுக்கான நேரமும் செலவுகளும், பராமரிப்புத் தொகை, சொத்து ஆகியவற்றைப் பற்றி உள்ளூர் குடும்பச் சட்ட வழக்கறிஞரிடம் பேசுங்கள். மறுமணத் தேதியை முடிவு செய்வதற்கு முன் சட்டப்படி எப்போது திருமணம் செய்ய முடியும் என்பதை உறுதிசெய்யுங்கள். தசை மாற்றம் சட்டக் காலக்கெடு அல்ல.',
    hi:'अदालत में विवाद होना तय नहीं है। अगर दोनों अलग होना चाहते हैं, तो स्थानीय पारिवारिक वकील या मध्यस्थ से आपसी सहमति, बच्चों के साथ समय और उनके खर्च, भरण-पोषण तथा संपत्ति पर बात करें। दूसरी शादी की तारीख तय करने से पहले कानूनी पात्रता की पुष्टि करें। दशा की तारीख कोई कानूनी समय-सीमा नहीं है।'
  },
  both:{
    en:'Continuing both relationships openly is possible only if everyone involved knows and freely agrees. Ask your spouse and the other person what they each want before making promises. If your spouse wants a monogamous marriage, you’ll need to decide whether you can honour that agreement or discuss a separation.',
    ta:'சம்பந்தப்பட்ட அனைவருக்கும் தெரிந்து, அவர்கள் சுயமாகச் சம்மதித்தால் மட்டுமே இரு உறவுகளையும் வெளிப்படையாகத் தொடர முடியும். எந்த வாக்குறுதியும் கொடுப்பதற்கு முன், உங்கள் வாழ்க்கைத் துணையும் மற்றவரும் என்ன விரும்புகிறார்கள் என்று தனித்தனியாகக் கேளுங்கள்.',
    hi:'दोनों रिश्ते खुले तौर पर तभी चल सकते हैं जब सभी को स्थिति पता हो और वे अपनी इच्छा से सहमत हों। कोई वादा करने से पहले अपने जीवनसाथी और दूसरे व्यक्ति से अलग-अलग पूछें कि वे क्या चाहते हैं।'
  },
  remarry:{
    en:'A future marriage is possible. First find out whether the person you want to marry wants the same future, and speak with your spouse about whether to stay together or separate. Before making wedding plans, confirm with a local family lawyer when you’d be legally free to remarry.',
    ta:'எதிர்காலத்தில் மறுமணம் சாத்தியம். முதலில், நீங்கள் திருமணம் செய்ய விரும்பும் நபருக்கும் அதே விருப்பம் உள்ளதா என்று பேசுங்கள். தற்போதைய திருமணத்தைத் தொடர்வதா, பிரிவதா என்பதை உங்கள் வாழ்க்கைத் துணையுடன் பேசுங்கள். திருமண ஏற்பாடுகளுக்கு முன் சட்டப்படி எப்போது மறுமணம் செய்ய முடியும் என்பதை வழக்கறிஞரிடம் உறுதிசெய்யுங்கள்.',
    hi:'भविष्य में दूसरी शादी संभव है। पहले पूछें कि जिस व्यक्ति से आप शादी करना चाहते हैं, क्या वह भी यही चाहता है। अपने जीवनसाथी से बात करें कि आप साथ रहना चाहते हैं या अलग होना। शादी की योजना बनाने से पहले स्थानीय पारिवारिक वकील से कानूनी पात्रता की पुष्टि करें।'
  },
  match:{
    en:'A Guna Milan score out of 36 requires a calculation from both birth charts, with points for each of the eight factors. Moon signs alone don’t establish the total. Treat any score without that breakdown as unverified. Guna Milan describes traditional compatibility and cannot tell you whether someone will be faithful.',
    ta:'36 மதிப்பெண்களுக்கான குண மிலன் கணக்கிற்கு இருவரின் ஜாதகமும் எட்டு பொருத்தங்களின் தனித்தனி மதிப்பெண்களும் தேவை. சந்திர ராசிகளை மட்டும் வைத்துக் கொண்டு மொத்த மதிப்பெண்ணைச் சரிபார்க்க முடியாது. இது பாரம்பரியத் திருமணப் பொருத்தம். ஒருவரின் விசுவாசத்தை இதனால் கணிக்க முடியாது.',
    hi:'36 में से गुण मिलान का अंक दोनों कुंडलियों से निकलता है और उसके लिए आठ कूटों के अलग-अलग अंक चाहिए। केवल चंद्र राशियों से कुल अंक तय नहीं होता। यह पारंपरिक अनुकूलता का आकलन है। इससे किसी की वफ़ादारी का पता नहीं चलता।'
  },
  trust:{
    en:'A birth chart can’t tell you whether someone is faithful or when a spouse might find out about a relationship. If you’re unsure where you stand, ask what each of you has agreed to and look at whether your actions and their actions match those agreements.',
    ta:'ஒருவர் விசுவாசமாக இருப்பாரா அல்லது உங்கள் வாழ்க்கைத் துணைக்கு இந்த உறவு எப்போது தெரியவரும் என்பதை ஜாதகத்தால் கணிக்க முடியாது. உங்கள் உறவில் இருவரும் எதற்கு ஒப்புக்கொண்டீர்கள், அதை இருவரும் கடைப்பிடிக்கிறீர்களா என்பதை நேரடியாகப் பேசுங்கள்.',
    hi:'कुंडली से यह पता नहीं चलता कि कोई वफ़ादार है या जीवनसाथी को किसी रिश्ते के बारे में कब पता चलेगा। सीधे बात करें कि आप दोनों ने किन बातों पर सहमति दी है और क्या आप दोनों उनका पालन कर रहे हैं।'
  },
  karma:{
    en:'If “karmic debt” is meaningful to you, use it as a prompt to address obligations you can see. Pick one promise or responsibility you can put right this week. An astrology chart cannot verify past-life debts or set a date by which you must clear them.',
    ta:'கர்மக் கடன் என்ற எண்ணம் உங்களுக்குப் பொருள் தருகிறதென்றால், இப்போது தெரியும் பொறுப்புகளை நேர்மையாகச் சரிசெய்யும் நினைவூட்டலாக எடுத்துக்கொள்ளுங்கள். இந்த வாரம் நிறைவேற்றக்கூடிய ஒரு வாக்குறுதியைத் தேர்ந்தெடுங்கள். முந்தைய பிறவிக் கடனையோ அதற்கான காலக்கெடுவையோ ஜாதகம் உறுதிப்படுத்தாது.',
    hi:'अगर कर्म ऋण की धारणा आपके लिए मायने रखती है, तो उसे अपनी मौजूदा ज़िम्मेदारियाँ निभाने की याद की तरह लें। इस हफ़्ते एक ऐसा वादा चुनें जिसे आप पूरा कर सकें। कुंडली पिछले जन्म का ऋण या उसे चुकाने की तारीख तय नहीं कर सकती।'
  }
};

export function practicalRelationshipReply(question, language) {
  let topic;
  if (LEGAL.test(question)) topic = 'legal';
  else if (MATCH.test(question)) topic = 'match';
  else if (WANT_TO_MARRY.test(question) && CURRENT_MARRIAGE.test(question) && !/\b(?:am|i['’]m|already|now) divorced\b/i.test(question)) topic = 'remarry';
  else if (KEEP_BOTH.test(question) && MARRIAGE.test(question) && OTHER_PARTNER.test(question)) topic = 'both';
  else if (TRUST.test(question) && (MARRIAGE.test(question) || OTHER_PARTNER.test(question) || /\b(?:are|is|will)\b[^?]*\b(?:loyal|faithful|cheating)\b/i.test(question))) topic = 'trust';
  else if (/\b(?:karmic debt|past[- ]life baggage)\b|கர்மக் கடன்|कर्म ऋण/i.test(question)) topic = 'karma';
  return topic ? REPLIES[topic][language] : null;
}

export const relationshipReadingPrompt = 'Answer the user’s question first. Use one or two verified chart facts and at most one directly relevant date. Use the exact supplied Dasha level and date. A placement is a theme. Never infer loyalty, cheating, consent, someone’s feelings, a legal outcome or a fixed marriage date. Never invent a compatibility score or a past-life explanation. Give one concrete action that fits what the user said. Omit sales-style follow-up questions.';

export function isRelationshipReading(question) {
  return /\b(?:love life|relationships?|partnerships?|romance|dating|marriage|remarri(?:age|ed)|remarry|married again|spouse|wife|husband)\b|காதல்|திருமணம்|உறவு|रिश्त|प्रेम|शादी|विवाह/i.test(question);
}
