import { poruthamOrder } from './divine-matching.mjs';
import { poruthamFactors } from './porutham-report-copy.mjs';
import { regionalBasicReportCopy } from './basic-report-regional-copy.mjs';

export const basicReportUpgrades = Object.freeze({'basic-horoscope':'vedic-life','basic-matching':'matching'});

export const basicReportCopy = {
  ...regionalBasicReportCopy,
  en:{
    opening:{
      slogan:'The moment you were born tells a story.',
      invocation:{
        title:'An invocation to Ganesha',
        verse:['Vakratunda Mahakaya Suryakoti Samaprabha','Nirvighnam Kuru Me Deva Sarvakaryeshu Sarvada'],
        meaning:'O Ganesha, radiant as ten million suns, may all my endeavours proceed without obstacles.'
      },
      birthDetails:'Your birth details',name:'Name',positions:'Planetary positions',
      columns:['Planet','Rasi','Degree in Rasi','Nakshatra','Pada']
    },
    horoscope:'What stands out in your chart',
    sections:{personality:'Your personality',work:'Work',money:'Money',family:'Family'},
    unlockLabels:{personality:'Unlock more about your personality',work:'Unlock your work outlook',money:'Unlock your money outlook',family:'Unlock your family outlook'},
    personalityBasis:(sign,lord,placement)=>`${sign} ascendant. Its ruler ${lord} sits in House ${placement}.`,
    chartLabel:'In your chart',
    basis:(house,lord,placement)=>`House ${house} ruler ${lord} sits in House ${placement}.`,
    horoscopeUpgrade:'See the Dasha and Bhukti dates alongside the detailed reading in your Full Horoscope.',
    horoscopeButton:'Buy Full Horoscope',
    currentPrice:'See checkout for the current price.',
    matchingOpening:{
      birthDetails:'Birth details of the couple',
      invocation:{
        title:'Vedic wedding mantra',
        verse:['Sam anjantu vishve devah','Sam apo hridayani nau','Sam Matarishva sam Dhata','Sam u Deshtri dadhatu nau'],
        meaning:'May all the gods and the waters bring our hearts together. May Matarishvan, Dhata and Deshtri unite us.',
        source:'Rig Veda · 10.85.47'
      }
    },
    matching:'Your 10 Poruthams',
    score:'Dashakoot compatibility score',
    high:title=>`${title} received full points.`,
    low:title=>`${title} is one result worth looking at more closely.`,
    matchingReading:'These scores are one part of traditional chart matching. It also considers how both charts work together.',
    matchingUpgrade:'How do the stronger and weaker scores fit together? Detailed Kundli Matching explains each Porutham and includes both birth charts and dosha checks.',
    matchingButton:'Buy Detailed Kundli Matching'
  },
  ta:{
    opening:{
      slogan:'பிறந்த நொடி சொல்லும் உங்கள் கதை',
      invocation:{
        title:'விநாயகர் துதி',
        verse:['வக்ரதுண்ட மஹாகாய சூர்யகோடி சமப்ரப','நிர்விக்னம் குரு மே தேவ சர்வகார்யேஷு சர்வதா'],
        meaning:'கோடி சூரியன்களின் ஒளியுடன் விளங்கும் விநாயகரே, என் முயற்சிகள் அனைத்தும் தடையின்றி நிறைவேற அருள்வாயாக.'
      },
      birthDetails:'உங்கள் பிறப்பு விவரங்கள்',name:'பெயர்',positions:'கிரக நிலைகள்',
      columns:['கிரகம்','ராசி','ராசியில் பாகை','நட்சத்திரம்','பாதம்']
    },
    horoscope:'ஜாதகக் குறிப்புகள்',
    sections:{personality:'உங்கள் குணம்',work:'தொழில்',money:'பணம்',family:'குடும்பம்'},
    unlockLabels:{personality:'உங்கள் குணத்தைப் பற்றி மேலும் அறியுங்கள்',work:'விரிவான தொழில் பலனைப் பாருங்கள்',money:'விரிவான பணப் பலனைப் பாருங்கள்',family:'விரிவான குடும்பப் பலனைப் பாருங்கள்'},
    personalityBasis:(sign,lord,placement)=>`${sign} லக்னம். அதன் அதிபதி ${lord} ${placement}-ஆம் பாவத்தில் இருக்கிறார்.`,
    chartLabel:'ஜாதகத்தில் இதன் காரணம்',
    basis:(house,lord,placement)=>`${house}-ஆம் பாவத்தின் அதிபதி ${lord}, ${placement}-ஆம் பாவத்தில் இருக்கிறார்.`,
    horoscopeUpgrade:'முழு ஜாதகத்தில் தசை, புத்திக் காலங்களையும் அதற்கான விரிவான பலன்களையும் பார்க்கலாம்.',
    horoscopeButton:'முழு ஜாதகத்தை வாங்குங்கள்',
    currentPrice:'தற்போதைய விலையைப் பணம் செலுத்தும் பக்கத்தில் பார்க்கலாம்.',
    matchingOpening:{
      birthDetails:'இருவரின் பிறப்பு விவரங்கள்',
      invocation:{
        title:'வேதத் திருமண மந்திரம்',
        verse:['ஸம் அஞ்ஜந்து விஶ்வே தேவாஃ','ஸம் ஆபோ ஹ்ருதயானி நௌ','ஸம் மாதரிஶ்வா ஸம் தாதா','ஸம் உ தேஷ்ட்ரீ ததாது நௌ'],
        meaning:'தேவர்களும் நீரும் எங்கள் இரு இதயங்களையும் இணைக்கட்டும். மாதரிஶ்வா, தாதா, தேஷ்ட்ரீ எங்களை ஒன்றிணைக்கட்டும்.',
        source:'ரிக் வேதம் · 10.85.47'
      }
    },
    matching:'உங்கள் 10 பொருத்தங்கள்',
    score:'தசகூடப் பொருத்த மதிப்பெண்',
    high:title=>`${title} முழு மதிப்பெண் பெற்றுள்ளது.`,
    low:title=>`${title} இன்னும் கொஞ்சம் விரிவாகப் பார்க்க வேண்டிய ஒன்று.`,
    matchingReading:'இந்த மதிப்பெண்கள் பாரம்பரியப் பொருத்தக் கணிப்பின் ஒரு பகுதி. இருவரின் முழு ஜாதகங்களையும் சேர்த்துப் பார்ப்பதும் முக்கியம்.',
    matchingUpgrade:'அதிகமும் குறைவுமான மதிப்பெண்களைச் சேர்த்துப் பார்த்தால் என்ன தெரியும்? விரிவான அறிக்கையில் ஒவ்வொரு பொருத்தத்தின் விளக்கம், இருவரின் ஜாதகக் கட்டங்கள், தோஷப் பரிசோதனை ஆகியவை உள்ளன.',
    matchingButton:'விரிவான ஜாதகப் பொருத்தத்தை வாங்குங்கள்'
  },
  hi:{
    opening:{
      slogan:'आपके जन्म का पल आपकी कहानी कहता है।',
      invocation:{
        title:'गणेश वंदना',
        verse:['वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।','निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥'],
        meaning:'करोड़ों सूर्यों के समान तेजस्वी हे गणेश, मेरे सभी कार्य निर्विघ्न पूर्ण हों।'
      },
      birthDetails:'आपके जन्म का विवरण',name:'नाम',positions:'ग्रहों की स्थिति',
      columns:['ग्रह','राशि','राशि में अंश','नक्षत्र','चरण']
    },
    horoscope:'आपकी कुंडली में खास क्या है?',
    sections:{personality:'आपका व्यक्तित्व',work:'काम',money:'धन',family:'परिवार'},
    unlockLabels:{personality:'अपने व्यक्तित्व के बारे में और जानें',work:'काम का विस्तृत फल देखें',money:'धन का विस्तृत फल देखें',family:'परिवार का विस्तृत फल देखें'},
    personalityBasis:(sign,lord,placement)=>`${sign} लग्न। इसके स्वामी ${lord} भाव ${placement} में हैं।`,
    chartLabel:'कुंडली का संकेत',
    basis:(house,lord,placement)=>`भाव ${house} के स्वामी ${lord} भाव ${placement} में हैं।`,
    horoscopeUpgrade:'पूरी कुंडली में दशा और अंतर्दशा की तारीखें और विस्तृत व्याख्या देखें।',
    horoscopeButton:'पूरी जन्म कुंडली खरीदें',
    currentPrice:'मौजूदा कीमत भुगतान पेज पर देखें।',
    matchingOpening:{
      birthDetails:'वर और वधू के जन्म विवरण',
      invocation:{
        title:'वैदिक विवाह मंत्र',
        verse:['समञ्जन्तु विश्वे देवाः','समापो हृदयानि नौ।','सं मातरिश्वा सं धाता','समु देष्ट्री दधातु नौ॥'],
        meaning:'सभी देवता और जल हमारे हृदयों को मिलाएँ। मातरिश्वा, धाता और देष्ट्री हम दोनों को जोड़ें।',
        source:'ऋग्वेद · 10.85.47'
      }
    },
    matching:'आपके 10 पोरुथम',
    score:'दशकूट मिलान अंक',
    high:title=>`${title} को पूरे अंक मिले हैं।`,
    low:title=>`${title} के परिणाम को थोड़ा और ध्यान से समझना उपयोगी होगा।`,
    matchingReading:'ये अंक पारंपरिक मिलान का एक हिस्सा हैं। दोनों की पूरी कुंडलियों को साथ में देखना भी अहम है।',
    matchingUpgrade:'ऊँचे और कम अंकों को साथ देखकर क्या समझ आता है? विस्तृत कुंडली मिलान में हर पोरुथम की व्याख्या, दोनों जन्म कुंडलियाँ और दोषों की जाँच है।',
    matchingButton:'विस्तृत कुंडली मिलान खरीदें'
  }
};

function matchPoints(entry) {
  function score(value) {
    if (typeof value==='number') return value;
    if (typeof value==='string' && value.trim()) return Number(value);
    return NaN;
  }
  const obtained = score(entry?.received_points), maximum = score(entry?.total_points);
  if (!Number.isFinite(obtained) || !Number.isFinite(maximum) || maximum<=0 || obtained<0 || obtained>maximum) {
    throw new Error('The matching service returned incomplete compatibility points. Please try again.');
  }
  return {obtained,maximum};
}

export function basicMatchingReading(data,language) {
  const text = basicReportCopy[language];
  const points = data?.total ? data : data?.data;
  const factorPoints = {...points,gana:points?.gana ?? points?.gan,streedargha:points?.streeDeergha ?? points?.streedargha};
  const factors = poruthamOrder.map(id=>{
    return {title:text.factors?.[id] ?? poruthamFactors[id][language][0],...matchPoints(factorPoints[id])};
  });
  const full = factors.find(factor=>factor.obtained===factor.maximum);
  const lower = factors.reduce((lowest,factor)=>factor.obtained/factor.maximum < lowest.obtained/lowest.maximum ? factor : lowest);
  const notes = [full && text.high(full.title),lower!==full && text.low(lower.title),text.matchingReading].filter(Boolean);
  return {factors,overall:matchPoints(points?.total),notes};
}
