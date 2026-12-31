import { regionalDivisionalCopy } from './basic-horoscope-regional-chart-copy.mjs';

// Read D2 through the rising Hora and D9 through Venus's house from the D9 Lagna.
const copy = {
  ...regionalDivisionalCopy,
  en:{
    title:'Money and relationships',
    money:'Money',
    relationships:'Relationships',
    ascendant:sign=>`D2 ascendant in ${sign}.`,
    venus:(sign,house)=>`D9 Venus in ${sign}, House ${house} from the D9 ascendant.`,
    hora:{
      Leo:'Your Hora emphasizes taking an active role in how you use and build your resources. It highlights independence in money decisions.',
      Cancer:'Your Hora emphasizes security. Resources carry more meaning for you when they provide a dependable base for yourself and those close to you.'
    },
    navamsa:[
      'Being yourself is central to feeling close. Open affection is easier when you have room to express your own preferences.',
      'Words and everyday values set the tone for closeness. You pay attention to whether what someone says matches what they value in practice.',
      'Small, regular conversations carry weight for you. An ordinary check-in can make a bond feel more alive.',
      'A sense of emotional safety matters to you. You open up more readily where the atmosphere feels calm and familiar.',
      'Playfulness and shared interests bring out your warmth. It matters that closeness leaves room for enjoyment.',
      'You notice how care shows up in ordinary responsibilities. Small acts of help tell you a great deal about a bond.',
      'You put weight on mutual effort. You feel most at ease when both people have an equal voice in what they agree to.',
      'Trust you build gradually carries weight. You pay attention to how someone handles a private or vulnerable conversation.',
      'A shared outlook can deepen a bond for you. You notice whether someone gives your beliefs and interests room to grow.',
      'Closeness feels steadier when actions match promises. You pay attention to how someone follows through with others watching or relying on them.',
      'Friendship matters inside close relationships. Shared interests and feeling included can make affection easier to express.',
      'Quiet and privacy matter to you. You value people who can respect your space while staying emotionally present.'
    ]
  },
  ta:{
    title:'பணமும் உறவுகளும்',
    money:'பணம்',
    relationships:'உறவுகள்',
    ascendant:sign=>`ஹோரா லக்னம் ${sign}.`,
    venus:(sign,house)=>`நவாம்ச லக்னத்திலிருந்து ${house}-ஆம் பாவமான ${sign} ராசியில் சுக்கிரன் இருக்கிறார்.`,
    hora:{
      Leo:'உங்கள் வளங்களை எப்படிப் பயன்படுத்துவது, எப்படி வளர்ப்பது என்பதில் நீங்களே முடிவெடுப்பதற்கு ஹோரா முக்கியத்துவம் தருகிறது.',
      Cancer:'பாதுகாப்பே உங்கள் ஹோராவின் மையம். உங்களுக்கும் நெருக்கமானவர்களுக்கும் நிலையான ஆதாரம் தரும்போது பணத்தின் மதிப்பை அதிகம் உணர்வீர்கள்.'
    },
    navamsa:[
      'உங்கள் விருப்பங்களை இயல்பாகப் பகிர முடியும் உறவில் மனம் திறப்பீர்கள். நெருக்கத்திலும் உங்கள் தனித்தன்மைக்கு இடம் தேவை.',
      'இயல்பான பேச்சும் வாழ்க்கையில் எதற்கு மதிப்பளிக்கிறோம் என்பதும் நெருக்கத்தைத் தீர்மானிக்கும். ஒருவர் சொல்வதும் செய்வதும் பொருந்துகிறதா என்று கவனிப்பீர்கள்.',
      'அடிக்கடி பேசும் சிறு உரையாடல்களே உங்களுக்கு முக்கியம். சாதாரணமாக நலம் விசாரிப்பதிலும் நெருக்கத்தை உணர்வீர்கள்.',
      'மனதுக்குப் பாதுகாப்பு தரும் சூழல் உங்களுக்கு முக்கியம். அமைதியான, பழகிய சூழலில் எளிதாக மனம் திறப்பீர்கள்.',
      'சேர்ந்து சிரிப்பதும் பொதுவான விருப்பங்களைப் பகிர்வதும் உங்கள் அன்பை வெளிக்கொண்டு வரும். நெருக்கத்தில் மகிழ்ச்சிக்கும் இடமிருக்க வேண்டும் என்று நினைப்பீர்கள்.',
      'அன்றாடப் பொறுப்புகளில் அக்கறை எப்படித் தெரிகிறது என்று கவனிப்பீர்கள். ஒருவர் செய்யும் சிறு உதவியிலும் உறவின் அர்த்தம் உங்களுக்குத் தெரியும்.',
      'இருவரும் உறவுக்காகச் சமமாக முயல்வதை மதிப்பீர்கள். முடிவுகளில் இருவரின் கருத்துக்கும் இடம் இருந்தால் உங்களுக்கு நிம்மதி.',
      'மெதுவாக உருவாகும் நம்பிக்கையை மதிப்பீர்கள். தனிப்பட்ட விஷயத்தை ஒருவர் எப்படிக் கையாள்கிறார் என்பதைக் கவனிப்பீர்கள்.',
      'வாழ்க்கையைப் பார்க்கும் விதத்தில் ஒற்றுமை இருந்தால் நெருக்கம் அதிகரிக்கும். உங்கள் நம்பிக்கைகளுக்கும் ஆர்வங்களுக்கும் மதிப்பளிக்கிறார்களா என்று கவனிப்பீர்கள்.',
      'வார்த்தைக்கு ஏற்ற செயல் இருந்தால் உறவில் நிலைத்தன்மையை உணர்வீர்கள். ஒருவர் ஏற்ற பொறுப்பை எவ்வாறு நிறைவேற்றுகிறார் என்பது உங்களுக்கு முக்கியம்.',
      'நெருங்கிய உறவிலும் நட்பை மதிப்பீர்கள். பொதுவான விருப்பங்களைப் பகிர்வதும் சேர்த்துக்கொள்ளப்படுவதாக உணர்வதும் அன்பை வெளிப்படுத்த உதவும்.',
      'அமைதியும் தனி நேரமும் உங்களுக்கு முக்கியம். உங்களுக்கான இடத்தை மதித்தபடியே அக்கறையுடன் இருப்பவர்களை மதிப்பீர்கள்.'
    ]
  },
  hi:{
    title:'धन और रिश्ते',
    money:'धन',
    relationships:'रिश्ते',
    ascendant:sign=>`होरा लग्न ${sign} है।`,
    venus:(sign,house)=>`नवांश लग्न से शुक्र भाव ${house}, ${sign} राशि में हैं।`,
    hora:{
      Leo:'होरा में अपने संसाधनों को इस्तेमाल करने और बढ़ाने में आपकी पहल उभरती है। पैसों के फैसलों में अपनी भूमिका आपके लिए अहम है।',
      Cancer:'आपकी होरा में सुरक्षा अहम है। पैसे का महत्व आपको तब अधिक महसूस होता है जब उससे अपने और करीबियों के लिए भरोसेमंद आधार बनता है।'
    },
    navamsa:[
      'रिश्ते में अपने स्वभाव के साथ सहज रहना अहम है। अपनी पसंद खुलकर बता सकें तो अपनापन ज़ाहिर करना आसान होता है।',
      'बातचीत और जीवन के मूल्य आपके लिए नज़दीकी तय करते हैं। आप देखते हैं कि किसी की बात और उसके काम में कितना मेल है।',
      'छोटी, नियमित बातचीत आपके लिए अहम है। साधारण हालचाल पूछना भी आपको करीब होने का एहसास देता है।',
      'मन की सुरक्षा आपके लिए अहम है। शांत और परिचित माहौल में आप आसानी से खुलते हैं।',
      'साथ हँसना और पसंद की चीज़ें बाँटना आपके अपनापे को सामने लाता है। रिश्ते में आनंद के लिए जगह आपके लिए अहम है।',
      'आप देखते हैं कि रोज़ की ज़िम्मेदारियों में परवाह कैसे दिखती है। छोटी मदद भी आपको रिश्ते के बारे में बहुत कुछ बताती है।',
      'दोनों की बराबर कोशिश आपके लिए मायने रखती है। फैसले में दोनों की बात सुनी जाए तो आपको सुकून मिलता है।',
      'धीरे-धीरे बना भरोसा आपके लिए मायने रखता है। आप देखते हैं कि कोई निजी बात को कैसी संवेदनशीलता से सँभालता है।',
      'जीवन को देखने का साझा नज़रिया आपके लिए रिश्ता गहरा करता है। आप देखते हैं कि दूसरे आपके विश्वास और रुचियों को जगह देते हैं या नहीं।',
      'वादे और काम में मेल हो तो रिश्ता आपको स्थिर लगता है। कोई अपनी ज़िम्मेदारी कैसे निभाता है, यह आप ध्यान से देखते हैं।',
      'करीबी रिश्ते में भी दोस्ती आपके लिए अहम है। साझा रुचियाँ और साथ होने का एहसास आपको अपनापन ज़ाहिर करने में मदद देते हैं।',
      'आपके लिए शांत और निजी समय अहम है। आप उन लोगों को महत्व देते हैं जो आपकी जगह का सम्मान करते हुए साथ रहते हैं।'
    ]
  }
};

export function basicKundliDivisionalReadings([hora,navamsa], language, zodiac, localSign) {
  const text = copy[language];
  const venus = navamsa.rows.find(row=>row.name==='Venus');
  const venusHouse = (zodiac.indexOf(venus.sign)-zodiac.indexOf(navamsa.ascendant)+12)%12+1;
  return {
    title:text.title,
    panels:[
      {chart:hora,label:text.money,basis:text.ascendant(localSign(hora.ascendant)),insight:text.hora[hora.ascendant]},
      {chart:navamsa,label:text.relationships,basis:text.venus(localSign(venus.sign),venusHouse),insight:text.navamsa[venusHouse-1]}
    ]
  };
}
