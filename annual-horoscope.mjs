import { prokeralaConfigured } from './prokerala.mjs';
import { divineWealthConfigured } from './wealth-report.mjs';

export const annualReport = 'horoscope-2027';
export const annualYear = 2027;
export const annualUnavailable = 'The report is temporarily unavailable.';
export function annualHoroscopeEnabled(env=process.env) {
  return env.ASTROVAISH_ANNUAL_HOROSCOPE_ENABLED === 'true' && prokeralaConfigured(env) &&
    divineWealthConfigured(env) && Boolean(env.DIVINEAPI_COMPANY_MOBILE?.trim()) &&
    Boolean(env.DIVINEAPI_VEDIC_API_KEY?.trim() && env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim()) &&
    Boolean(env.CLAUDE_API_KEY?.trim() || env.ANTHROPIC_API_KEY?.trim());
}

// Title, house, planet, sign, phase, annual ascendant, Moon, and the three reading topics.
export const annualCopy = {
  en: ['Personalized Horoscope 2027','House','Planet','Sign','Annual chart','Annual Ascendant','Annual Moon',
    'Career and work','Money and savings','Relationships and home','Health and routines','Emotions and reflection'],
  ta: ['2027 தனிப்பட்ட ஜாதகப் பலன்','வீடு','கிரகம்','ராசி','வருட ஜாதகம்','வருட லக்னம்','வருட சந்திரன்',
    'தொழிலும் பணியும்','வருமானமும் சேமிப்பும்','உறவுகளும் குடும்பமும்','உடல்நலமும் அன்றாட வழக்கங்களும்','மனநிலையும் சுயசிந்தனையும்'],
  hi: ['2027 व्यक्तिगत वार्षिक राशिफल','भाव','ग्रह','राशि','वार्षिक कुंडली','वार्षिक लग्न','वार्षिक चंद्रमा',
    'करियर और काम','धन और बचत','रिश्ते और परिवार','स्वास्थ्य और दिनचर्या','भावनाएँ और आत्मचिंतन'],
  ml: ['2027 വ്യക്തിഗത ജാതകഫലം','ഭാവം','ഗ്രഹം','രാശി','വാർഷിക ജാതകം','വാർഷിക ലഗ്നം','വാർഷിക ചന്ദ്രൻ',
    'തൊഴിലും ജോലിയും','ധനവും സമ്പാദ്യവും','ബന്ധങ്ങളും കുടുംബവും','ആരോഗ്യവും ദിനചര്യയും','മനോഭാവവും ആത്മപരിശോധനയും'],
  te: ['2027 వ్యక్తిగత జాతక ఫలాలు','భావం','గ్రహం','రాశి','వార్షిక జాతకం','వార్షిక లగ్నం','వార్షిక చంద్రుడు',
    'వృత్తి మరియు పని','ధనం మరియు పొదుపు','సంబంధాలు మరియు కుటుంబం','ఆరోగ్యం, రోజువారీ అలవాట్లు','భావోద్వేగాలు, ఆత్మపరిశీలన'],
  kn: ['2027 ವೈಯಕ್ತಿಕ ಜಾತಕ ಫಲ','ಭಾವ','ಗ್ರಹ','ರಾಶಿ','ವಾರ್ಷಿಕ ಜಾತಕ','ವಾರ್ಷಿಕ ಲಗ್ನ','ವಾರ್ಷಿಕ ಚಂದ್ರ',
    'ವೃತ್ತಿ ಮತ್ತು ಕೆಲಸ','ಹಣ ಮತ್ತು ಉಳಿತಾಯ','ಸಂಬಂಧಗಳು ಮತ್ತು ಕುಟುಂಬ']
};

const planets = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'];
const signs = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const signLords = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const annualTopicHouses = [10,2,7,6,4];
const additionalGuidance = {
  ml:['ജോലിഭാരം ഉറക്കത്തെയും വിശ്രമത്തെയും ബാധിക്കുന്ന സമയങ്ങൾ ശ്രദ്ധിക്കുക. പതിവുകൾക്കും വിശ്രമത്തിനും സമയം മാറ്റിവയ്ക്കുക.',
    'എന്താണ് മനസ്സിന് സ്ഥിരത നൽകുന്നതെന്ന് ചിന്തിക്കുക. ആവർത്തിക്കുന്ന ആശങ്കകൾ വിശ്വസിക്കുന്ന ഒരാളുമായി പങ്കുവയ്ക്കുക.'],
  te:['పని ఒత్తిడి నిద్రను, విశ్రాంతిని ఎప్పుడు ప్రభావితం చేస్తోందో గమనించండి. క్రమమైన అలవాట్లకు, విశ్రాంతికి సమయం కేటాయించండి.',
    'ఏది మీ మనసుకు స్థిరత్వం ఇస్తుందో ఆలోచించండి. పదేపదే వచ్చే ఆందోళనలను నమ్మకమైన వారితో పంచుకోండి.'],
  en:['Notice when workload starts to interfere with sleep and recovery. Protect time for rest and regular routines.',
    'Make space to reflect on what gives you a sense of stability. Discuss recurring worries with someone you trust.'],
  ta:['வேலைப்பளு தூக்கத்தையும் ஓய்வையும் பாதிக்கத் தொடங்கும் நேரத்தைக் கவனியுங்கள். ஓய்வுக்கும் அன்றாட வழக்கங்களுக்கும் நேரம் ஒதுக்குங்கள்.',
    'எது உங்களுக்கு மனநிலைத்தன்மை தருகிறது என்று சிந்திக்க நேரம் ஒதுக்குங்கள். தொடர்ந்து கவலை தரும் விஷயங்களை நம்பிக்கையான ஒருவருடன் பகிருங்கள்.'],
  hi:['ध्यान दें कि काम का बोझ नींद और आराम को कब प्रभावित करने लगता है। नियमित दिनचर्या और आराम के लिए समय रखें।',
    'सोचें कि किन चीज़ों से आपको स्थिरता महसूस होती है। बार-बार आने वाली चिंताओं पर किसी भरोसेमंद व्यक्ति से बात करें।']
};
const names = {
  en:[planets,signs],
  ta:['சூரியன் சந்திரன் செவ்வாய் புதன் குரு சுக்கிரன் சனி ராகு கேது','மேஷம் ரிஷபம் மிதுனம் கடகம் சிம்மம் கன்னி துலாம் விருச்சிகம் தனுசு மகரம் கும்பம் மீனம்'],
  hi:['सूर्य चंद्रमा मंगल बुध गुरु शुक्र शनि राहु केतु','मेष वृषभ मिथुन कर्क सिंह कन्या तुला वृश्चिक धनु मकर कुंभ मीन'],
  ml:['സൂര്യൻ ചന്ദ്രൻ ചൊവ്വ ബുധൻ വ്യാഴം ശുക്രൻ ശനി രാഹു കേതു','മേടം ഇടവം മിഥുനം കർക്കടകം ചിങ്ങം കന്നി തുലാം വൃശ്ചികം ധനു മകരം കുംഭം മീനം'],
  te:['సూర్యుడు చంద్రుడు కుజుడు బుధుడు గురుడు శుక్రుడు శని రాహువు కేతువు','మేషం వృషభం మిథునం కర్కాటకం సింహం కన్య తుల వృశ్చికం ధనుస్సు మకరం కుంభం మీనం'],
  kn:['ಸೂರ್ಯ ಚಂದ್ರ ಮಂಗಳ ಬುಧ ಗುರು ಶುಕ್ರ ಶನಿ ರಾಹು ಕೇತು','ಮೇಷ ವೃಷಭ ಮಿಥುನ ಕರ್ಕಾಟಕ ಸಿಂಹ ಕನ್ಯಾ ತುಲಾ ವೃಶ್ಚಿಕ ಧನು ಮಕರ ಕುಂಭ ಮೀನ']
};

const houseThemes = {
  en:['personal priorities','income and family resources','communication and skills','home and stability','learning and creative work','daily responsibilities','partnerships and agreements','shared obligations','mentors and longer-term plans','career and visibility','networks and gains','expenses and rest'],
  ta:['தனிப்பட்ட முன்னுரிமைகள்','வருமானமும் குடும்ப வளங்களும்','தகவல் தொடர்பும் திறன்களும்','வீடும் நிலைத்தன்மையும்','கற்றலும் படைப்பாற்றலும்','அன்றாடப் பொறுப்புகள்','கூட்டாண்மையும் ஒப்பந்தங்களும்','பகிர்ந்த பொறுப்புகள்','வழிகாட்டுதலும் நீண்டகாலத் திட்டங்களும்','தொழிலும் அங்கீகாரமும்','தொடர்புகளும் ஆதாயமும்','செலவுகளும் ஓய்வும்'],
  hi:['व्यक्तिगत प्राथमिकताएँ','आय और पारिवारिक संसाधन','संवाद और कौशल','घर और स्थिरता','सीखना और रचनात्मक काम','दैनिक ज़िम्मेदारियाँ','साझेदारी और समझौते','साझा दायित्व','मार्गदर्शन और दीर्घकालीन योजनाएँ','करियर और पहचान','संपर्क और लाभ','खर्च और आराम'],
  ml:['വ്യക്തിപരമായ മുൻഗണനകൾ','വരുമാനവും കുടുംബത്തിന്റെ വിഭവങ്ങളും','ആശയവിനിമയവും കഴിവുകളും','വീടും സ്ഥിരതയും','പഠനവും സർഗാത്മക ജോലിയും','ദൈനംദിന ഉത്തരവാദിത്തങ്ങൾ','പങ്കാളിത്തവും കരാറുകളും','പങ്കിട്ട ബാധ്യതകൾ','മാർഗനിർദേശവും ദീർഘകാല പദ്ധതികളും','തൊഴിലും അംഗീകാരവും','ബന്ധങ്ങളും നേട്ടങ്ങളും','ചെലവും വിശ്രമവും'],
  te:['వ్యక్తిగత ప్రాధాన్యాలు','ఆదాయం మరియు కుటుంబ వనరులు','సంభాషణ మరియు నైపుణ్యాలు','ఇల్లు మరియు స్థిరత్వం','అభ్యాసం మరియు సృజనాత్మక పని','రోజువారీ బాధ్యతలు','భాగస్వామ్యం మరియు ఒప్పందాలు','ఉమ్మడి బాధ్యతలు','మార్గదర్శనం మరియు దీర్ఘకాల ప్రణాళికలు','వృత్తి మరియు గుర్తింపు','పరిచయాలు మరియు లాభాలు','ఖర్చులు మరియు విశ్రాంతి'],
  kn:['ವೈಯಕ್ತಿಕ ಆದ್ಯತೆಗಳು','ಆದಾಯ ಮತ್ತು ಕುಟುಂಬದ ಸಂಪನ್ಮೂಲಗಳು','ಸಂವಹನ ಮತ್ತು ಕೌಶಲ್ಯಗಳು','ಮನೆ ಮತ್ತು ಸ್ಥಿರತೆ','ಕಲಿಕೆ ಮತ್ತು ಸೃಜನಶೀಲ ಕೆಲಸ','ದೈನಂದಿನ ಜವಾಬ್ದಾರಿಗಳು','ಪಾಲುದಾರಿಕೆ ಮತ್ತು ಒಪ್ಪಂದಗಳು','ಹಂಚಿಕೊಂಡ ಹೊಣೆಗಳು','ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ದೀರ್ಘಕಾಲದ ಯೋಜನೆಗಳು','ವೃತ್ತಿ ಮತ್ತು ಮನ್ನಣೆ','ಸಂಪರ್ಕಗಳು ಮತ್ತು ಲಾಭಗಳು','ವೆಚ್ಚ ಮತ್ತು ವಿಶ್ರಾಂತಿ']
};

const reading = {
  en:(topic, area) => `This annual chart connects ${topic} with ${area}. Give this connection particular attention when reviewing your plans for this period.`,
  ta:(topic, area) => `இந்த வருடக் கட்டத்தில் ${topic} தொடர்பான முடிவுகளை எடுக்கும்போது, ${area} ஆகியவற்றையும் கவனத்தில் கொள்ளுங்கள்.`,
  hi:(topic, area) => `इस वार्षिक कुंडली में ${topic} का संबंध ${area} से है। इस अवधि की योजनाओं की समीक्षा करते समय इस संबंध पर ध्यान दें।`,
  ml:(topic, area) => `ഈ വാർഷിക ജാതകത്തിൽ ${topic} എന്ന വിഷയത്തിന് ${area} എന്ന മേഖലയുമായി ബന്ധമുണ്ട്. ഈ കാലയളവിലെ പദ്ധതികൾ വിലയിരുത്തുമ്പോൾ ഇത് പരിഗണിക്കുക.`,
  te:(topic, area) => `ఈ వార్షిక జాతకంలో ${topic} అనే అంశానికి ${area} అనే రంగంతో సంబంధం ఉంది. ఈ కాలపు ప్రణాళికలను సమీక్షించేటప్పుడు ఈ సంబంధాన్ని గమనించండి.`,
  kn:(topic, area) => `ಈ ವಾರ್ಷಿಕ ಜಾತಕದಲ್ಲಿ ${topic} ಎಂಬ ವಿಷಯಕ್ಕೆ ${area} ಎಂಬ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಸಂಬಂಧವಿದೆ. ಈ ಅವಧಿಯ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸುವಾಗ ಇದನ್ನು ಗಮನಿಸಿ.`
};

const guidance = {
  en:['The reading changes at the 2027 solar return, when the Sun reaches its birth-chart position again. Each period has its own annual ascendant and Moon sign.',
    'Choose one result you want to be known for. Agree on the scope, due date and way you will show the result before taking on new responsibilities.',
    'Compare regular income with fixed bills and irregular expenses. Keep a separate buffer for shared or one-off costs before increasing recurring commitments.',
    'Set aside time for a conversation about what each person needs. Agree on who will take care of one shared responsibility and when you will check in again.'],
  ta:['2027-ல் சூரியன் பிறப்புக் கட்டத்தின் நிலைக்குத் திரும்பும் நேரத்தில் வருடக் கட்டம் மாறுகிறது. ஒவ்வொரு காலத்துக்கும் அதன் சொந்த வருட லக்னமும் சந்திர ராசியும் காட்டப்பட்டுள்ளன.',
    'உங்கள் திறமையை வெளிப்படுத்தும் ஒரு வேலை முடிவைத் தேர்ந்தெடுங்கள். புதிய பொறுப்பை ஏற்பதற்கு முன், செய்ய வேண்டிய வேலை, முடிக்கும் தேதி, அதன் பலனை எப்படிக் காட்டுவது ஆகியவற்றைத் தெளிவுபடுத்துங்கள்.',
    'வழக்கமான வருமானத்தை நிலையான கட்டணங்களோடும் அவ்வப்போது வரும் செலவுகளோடும் ஒப்பிடுங்கள். மாதச் செலவை அதிகரிக்கும் முன், கூட்டுச் செலவுகளுக்கும் ஒருமுறை வரும் செலவுகளுக்கும் தனியாகப் பணம் ஒதுக்குங்கள்.',
    'ஒருவருக்கொருவர் என்ன தேவை என்பதைப் பேச நேரம் ஒதுக்குங்கள். பகிர்ந்துகொள்ளும் ஒரு பொறுப்பை யார் கவனிப்பது, அதைப் பற்றி மீண்டும் எப்போது பேசுவது என்பதை முடிவு செய்யுங்கள்.'],
  hi:['2027 में सूर्य के जन्म कुंडली वाले स्थान पर लौटने के समय वार्षिक कुंडली बदलती है। हर अवधि का अपना वार्षिक लग्न और चंद्र राशि है।',
    'काम में एक ऐसा परिणाम चुनें जिससे आपकी क्षमता दिखे। नई ज़िम्मेदारी लेने से पहले काम का दायरा, समय-सीमा और सफलता का माप तय करें।',
    'नियमित आय की तुलना तय बिलों और कभी-कभार होने वाले खर्चों से करें। मासिक खर्च बढ़ाने से पहले साझा और एकमुश्त खर्चों के लिए रकम अलग रखें।',
    'एक-दूसरे की ज़रूरतें समझने के लिए समय निकालें। तय करें कि एक साझा ज़िम्मेदारी कौन संभालेगा और उस पर दोबारा कब बात होगी।'],
  ml:['2027-ൽ സൂര്യൻ ജനനജാതകത്തിലെ സ്ഥാനത്തേക്ക് മടങ്ങുന്ന സമയത്ത് വാർഷിക ജാതകം മാറുന്നു. ഓരോ കാലയളവിനും സ്വന്തം വാർഷിക ലഗ്നവും ചന്ദ്രരാശിയുമുണ്ട്.',
    'നിങ്ങളുടെ കഴിവ് പ്രകടമാക്കുന്ന ഒരു ജോലി ഫലം തിരഞ്ഞെടുക്കുക. പുതിയ ചുമതല ഏറ്റെടുക്കും മുമ്പ് ജോലിയുടെ പരിധി, സമയപരിധി, ഫലം വിലയിരുത്തുന്ന രീതി എന്നിവ വ്യക്തമാക്കുക.',
    'സ്ഥിരവരുമാനം പതിവ് ബില്ലുകളുമായും ഇടയ്ക്കുള്ള ചെലവുകളുമായും താരതമ്യം ചെയ്യുക. മാസച്ചെലവ് കൂട്ടും മുമ്പ് പങ്കിടുന്ന ചെലവുകൾക്കും ഒറ്റത്തവണ ചെലവുകൾക്കും തുക മാറ്റിവയ്ക്കുക.',
    'ഓരോരുത്തരുടെയും ആവശ്യങ്ങളെക്കുറിച്ച് സംസാരിക്കാൻ സമയം കണ്ടെത്തുക. പങ്കിടുന്ന ഒരു ചുമതല ആര് ഏറ്റെടുക്കുമെന്നും അതിനെക്കുറിച്ച് വീണ്ടും എപ്പോൾ സംസാരിക്കുമെന്നും തീരുമാനിക്കുക.'],
  te:['2027లో సూర్యుడు జన్మజాతకంలోని స్థానానికి తిరిగి వచ్చినప్పుడు వార్షిక జాతకం మారుతుంది. ప్రతి కాలానికి దాని వార్షిక లగ్నం, చంద్ర రాశి ఉంటాయి.',
    'మీ సామర్థ్యాన్ని చూపే ఒక పని ఫలితాన్ని ఎంచుకోండి. కొత్త బాధ్యత తీసుకునే ముందు పని పరిధి, గడువు, ఫలితాన్ని ఎలా కొలవాలో నిర్ణయించుకోండి.',
    'క్రమమైన ఆదాయాన్ని స్థిర బిల్లులు, అప్పుడప్పుడు వచ్చే ఖర్చులతో పోల్చండి. నెలవారీ ఖర్చు పెంచే ముందు ఉమ్మడి, ఒకేసారి వచ్చే ఖర్చుల కోసం కొంత సొమ్ము పక్కన పెట్టండి.',
    'ఒకరికొకరు ఏం అవసరమో మాట్లాడేందుకు సమయం కేటాయించండి. ఒక ఉమ్మడి బాధ్యతను ఎవరు చూసుకుంటారో, దాని గురించి మళ్లీ ఎప్పుడు మాట్లాడాలో నిర్ణయించుకోండి.'],
  kn:['2027ರಲ್ಲಿ ಸೂರ್ಯನು ಜನ್ಮ ಜಾತಕದ ಸ್ಥಾನಕ್ಕೆ ಮರಳುವ ಸಮಯದಲ್ಲಿ ವಾರ್ಷಿಕ ಜಾತಕ ಬದಲಾಗುತ್ತದೆ. ಪ್ರತಿ ಅವಧಿಗೂ ತನ್ನದೇ ವಾರ್ಷಿಕ ಲಗ್ನ ಮತ್ತು ಚಂದ್ರ ರಾಶಿ ಇರುತ್ತದೆ.',
    'ನಿಮ್ಮ ಸಾಮರ್ಥ್ಯ ತೋರಿಸುವ ಒಂದು ಕೆಲಸದ ಫಲಿತಾಂಶವನ್ನು ಆರಿಸಿ. ಹೊಸ ಹೊಣೆಗಾರಿಕೆಗೆ ಒಪ್ಪುವ ಮೊದಲು ಕೆಲಸದ ವ್ಯಾಪ್ತಿ, ಗಡುವು ಮತ್ತು ಫಲಿತಾಂಶವನ್ನು ಅಳೆಯುವ ವಿಧಾನವನ್ನು ನಿರ್ಧರಿಸಿ.',
    'ನಿಯಮಿತ ಆದಾಯವನ್ನು ನಿಗದಿತ ಬಿಲ್‌ಗಳು ಮತ್ತು ಸಾಂದರ್ಭಿಕ ವೆಚ್ಚಗಳೊಂದಿಗೆ ಹೋಲಿಸಿ. ಮಾಸಿಕ ಖರ್ಚು ಹೆಚ್ಚಿಸುವ ಮೊದಲು ಹಂಚಿಕೊಂಡ ಮತ್ತು ಒಮ್ಮೆಗಷ್ಟೇ ಬರುವ ವೆಚ್ಚಗಳಿಗೆ ಹಣ ಮೀಸಲಿಡಿ.',
    'ಒಬ್ಬರಿಗೊಬ್ಬರು ಏನು ಬೇಕು ಎಂಬುದನ್ನು ಮಾತಾಡಲು ಸಮಯ ಮೀಸಲಿಡಿ. ಹಂಚಿಕೊಂಡ ಒಂದು ಹೊಣೆಯನ್ನು ಯಾರು ನೋಡಿಕೊಳ್ಳುತ್ತಾರೆ ಮತ್ತು ಅದನ್ನು ಮತ್ತೆ ಯಾವಾಗ ಚರ್ಚಿಸುತ್ತೀರಿ ಎಂಬುದನ್ನು ನಿರ್ಧರಿಸಿ.']
};

export const annualOverview = language => guidance[language][0];

export function annualChartReading(chart,language) {
  const copy=annualCopy[language];
  const [planetNames,signNames]=names[language].map(list=>typeof list==='string'?list.split(' '):list);
  const sign = row => signNames[Number(row.sign_no)-1];
  const annualAscendant = chart.planets.find(row=>row.name==='Ascendant');
  const moon = chart.planets.find(row=>row.name==='Moon');
  const positions = planets.map(name=>chart.planets.find(row=>row.name===name));
  if (!sign(annualAscendant ?? {}) || positions.some(row=>!row || !sign(row) ||
    !Number.isInteger(Number(row.house)) || row.house<1 || row.house>12)) {
    throw new Error('The report service returned an incomplete annual chart. Please try again.');
  }
  const sections=annualTopicHouses.slice(0,copy.length-7).map((house,index)=>{
    const lord=signLords[(Number(annualAscendant.sign_no)+house-2)%12];
    const row=positions[planets.indexOf(lord)];
    return {
      heading:copy[7+index],
      evidence:`${copy[1]} ${house}  /  ${planetNames[planets.indexOf(lord)]}  /  ${copy[1]} ${row.house}`,
      text:reading[language](copy[7+index],houseThemes[language][Number(row.house)-1]),
      action:guidance[language][index+1] ?? additionalGuidance[language]?.[index-3]
    };
  });
  return {
    ascendant:sign(annualAscendant),moon:sign(moon),sections,
    rows:[annualAscendant,...positions].map(row=>({name:row.name,sign:signs[Number(row.sign_no)-1]}))
  };
}

export async function annualHoroscopeCharts({name,gender,birth}, {signal,env=process.env,fetchImpl=fetch}={}) {
  if(birth.year>=annualYear) throw new Error('The report requires birth details from before 2027.');
  if (!env.DIVINEAPI_VEDIC_API_KEY?.trim() || !env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim()) throw new Error(annualUnavailable);
  const url='https://astroapi-3.divineapi.com/indian-api/v1/varshphal/planetary-positions';
  const charts=await Promise.all([annualYear-1,annualYear].map(async year=>{
    const {day,month,year:birthYear,hour,min,sec=0,place,lat,lon,tzone}=birth;
    const input={api_key:env.DIVINEAPI_VEDIC_API_KEY?.trim(),full_name:name,gender,day,month,year:birthYear,
      hour,min,sec,place,lat,lon,tzone,varshphal_year:year,lan:'en'};
    const body=new FormData();
    for(const [key,value] of Object.entries(input)) body.set(key,String(value));
    const response=await fetchImpl(url,{method:'POST',redirect:'error',body,
      headers:{Authorization:`Bearer ${env.DIVINEAPI_VEDIC_ACCESS_TOKEN?.trim()}`},
      signal:AbortSignal.any([signal,AbortSignal.timeout(20_000)].filter(Boolean))});
    if(!response.ok) throw new Error(annualUnavailable);
    const {success,data}=await response.json();
    if(Number(success)!==1) throw new Error(annualUnavailable);
    const stamp=`${data?.date}T${data?.time}`;
    const stampDate = new Date(stamp+'Z');
    if(Number(stamp.slice(0,4))!==year || !Number.isFinite(stampDate.getTime()) ||
      stampDate.toISOString().slice(0,19)!==stamp || !Array.isArray(data.planets)) {
      throw new Error('The report service did not return a verified solar-return time.');
    }
    return {returnAt:stamp,planets:data.planets};
  }));
  const boundary=charts[1].returnAt;
  // Times in this report use the birthplace offset supplied to the calculation.
  return [
    {...charts[0],start:`${annualYear}-01-01T00:00:00`,end:boundary},
    {...charts[1],start:boundary,end:`${annualYear+1}-01-01T00:00:00`}
  ].filter(phase=>phase.start<phase.end);
}
