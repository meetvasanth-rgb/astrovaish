// Titles and interpretations are ordered English, Tamil, Hindi.
const MAJOR = [
  ['✦', ['The Fool', 'புதிய பயணி', 'नया यात्री'], ['Take a small first step and leave room to learn.', 'ஒரு சிறிய முதல் அடியை எடுத்து, கற்றுக்கொள்ள இடமளியுங்கள்.', 'एक छोटा पहला कदम लें और सीखने की गुंजाइश रखें।']],
  ['⚝', ['The Magician', 'மந்திரவாதி', 'जादूगर'], ['Use a skill or resource you already have to make an idea concrete.', 'உங்களிடம் ஏற்கெனவே உள்ள திறனைக் கொண்டு ஓர் எண்ணத்தைச் செயலாக்குங்கள்.', 'अपने किसी मौजूदा हुनर या साधन से एक विचार को आकार दें।']],
  ['☽', ['The High Priestess', 'ஞானப் பெண்', 'महापुरोहिता'], ['Slow down and distinguish a quiet intuition from an urgent reaction.', 'நிதானித்து, அமைதியான உள்ளுணர்வையும் அவசர எதிர்வினையையும் வேறுபடுத்திப் பாருங்கள்.', 'ठहरकर अपनी शांत अंतर्दृष्टि और जल्दबाज़ी की प्रतिक्रिया में अंतर देखें।']],
  ['❋', ['The Empress', 'பேரரசி', 'साम्राज्ञी'], ['Give time and care to something you want to see grow.', 'வளர வேண்டும் என்று நினைக்கும் ஒன்றுக்கு நேரமும் அக்கறையும் கொடுங்கள்.', 'जिस चीज़ को बढ़ते देखना चाहते हैं, उसे समय और देखभाल दें।']],
  ['♜', ['The Emperor', 'பேரரசர்', 'सम्राट'], ['Decide where a clear boundary or plan would make life simpler.', 'தெளிவான வரம்போ திட்டமோ எங்கு உதவும் என்று பாருங்கள்.', 'देखें कि स्पष्ट सीमा या योजना कहाँ जीवन आसान बनाएगी।']],
  ['◇', ['The Hierophant', 'ஆன்மிக ஆசான்', 'धर्मगुरु'], ['Look to a trusted teacher or tradition and decide what fits your values.', 'நம்பகமான ஆசான் அல்லது மரபிலிருந்து உங்கள் மதிப்புகளுக்குப் பொருந்துவதைக் கண்டறியுங்கள்.', 'विश्वसनीय गुरु या परंपरा में वह खोजें जो आपके मूल्यों से मेल खाए।']],
  ['♡', ['The Lovers', 'காதலர்கள்', 'प्रेमी'], ['Make space for an honest choice about what matters to both people.', 'இருவருக்கும் முக்கியமானது என்ன என்பதைப் பற்றி நேர்மையாகப் பேசுங்கள்.', 'दोनों के लिए क्या मायने रखता है, इस पर ईमानदारी से बात करें।']],
  ['↗', ['The Chariot', 'தேர்', 'रथ'], ['Choose one direction and put your energy behind it.', 'ஒரு திசையைத் தேர்ந்தெடுத்து, உங்கள் முயற்சியை அதில் செலுத்துங்கள்.', 'एक दिशा चुनें और अपनी ऊर्जा उसी में लगाएँ।']],
  ['∞', ['Strength', 'வலிமை', 'शक्ति'], ['Look for a calm, steady response when you feel pulled to react.', 'உடனே எதிர்வினையாற்றத் தோன்றும்போது, அமைதியான பதிலைத் தேடுங்கள்.', 'तुरंत प्रतिक्रिया देने का मन हो तो शांत और स्थिर जवाब खोजें।']],
  ['✧', ['The Hermit', 'துறவி', 'एकांत साधक'], ['Give yourself quiet time to hear your own view clearly.', 'உங்கள் கருத்தைத் தெளிவாகப் புரிந்துகொள்ள அமைதியான நேரம் ஒதுக்குங்கள்.', 'अपनी राय साफ़ सुनने के लिए थोड़ा शांत समय निकालें।']],
  ['☸', ['Wheel of Fortune', 'அதிர்ஷ்டச் சக்கரம்', 'भाग्य चक्र'], ['Adapt to what is changing and identify one thing you can influence.', 'மாற்றத்துக்கு ஏற்ப செயல்பட்டு, உங்களால் மாற்றக்கூடிய ஒன்றைக் கண்டறியுங்கள்.', 'बदलाव के साथ ढलें और एक ऐसी चीज़ खोजें जिस पर आपका असर हो।']],
  ['⚖', ['Justice', 'நீதி', 'न्याय'], ['Check the facts and consider what would be fair to everyone affected.', 'உண்மைகளைச் சரிபார்த்து, சம்பந்தப்பட்ட அனைவருக்கும் எது நியாயம் என்று பாருங்கள்.', 'तथ्य जाँचें और सोचें कि सभी के लिए क्या उचित होगा।']],
  ['↻', ['The Hanged Man', 'தலைகீழ்த் தொங்குபவர்', 'उलटा लटका व्यक्ति'], ['Pause before deciding and look at the situation from another angle.', 'முடிவுக்கு முன் சற்று நின்று, வேறொரு கோணத்தில் பாருங்கள்.', 'फ़ैसले से पहले रुकें और स्थिति को दूसरे नज़रिये से देखें।']],
  ['❧', ['Death', 'முடிவும் மாற்றமும்', 'मृत्यु और बदलाव'], ['Notice what has run its course and make space for a new chapter.', 'எது முடிவுக்கு வந்துள்ளது என்பதை உணர்ந்து, புதிய தொடக்கத்துக்கு இடமளியுங்கள்.', 'जिसका समय पूरा हो गया है उसे पहचानें और नए अध्याय के लिए जगह बनाएँ।']],
  ['◒', ['Temperance', 'சமநிலை', 'संयम'], ['Find a workable balance and give it time to settle.', 'நடைமுறைக்கு ஏற்ற சமநிலையைக் கண்டுபிடித்து, அதற்கு நேரம் கொடுங்கள்.', 'ऐसा संतुलन खोजें जो निभ सके, और उसे जमने का समय दें।']],
  ['♢', ['The Devil', 'பிணைப்பு', 'बंधन'], ['Name a habit or attachment that is narrowing your choices.', 'உங்கள் தேர்வுகளைக் குறைக்கும் ஒரு பழக்கத்தையோ பற்றையோ அடையாளம் காணுங்கள்.', 'उस आदत या लगाव को पहचानें जो आपके विकल्प कम कर रहा है।']],
  ['♜', ['The Tower', 'கோபுரம்', 'मीनार'], ['Revisit an assumption that no longer holds and start with what is stable.', 'இப்போது பொருந்தாத ஓர் ஊகத்தை மறுபரிசீலித்து, நிலையாக இருப்பதிலிருந்து தொடங்குங்கள்.', 'जो धारणा अब टिकती नहीं, उसे दोबारा परखें और स्थिर बातों से शुरुआत करें।']],
  ['☆', ['The Star', 'நட்சத்திரம்', 'तारा'], ['Look for a modest reason to hope and one thing that restores your energy.', 'சிறிய நம்பிக்கையையும் புத்துணர்ச்சி தரும் ஒன்றையும் தேடுங்கள்.', 'उम्मीद की एक छोटी वजह और ऊर्जा लौटाने वाली एक चीज़ खोजें।']],
  ['☾', ['The Moon', 'நிலவு', 'चंद्रमा'], ['Separate what you know from what you fear or imagine.', 'உங்களுக்குத் தெரிந்ததையும் நீங்கள் அஞ்சுவதையும் தனித்தனியாகப் பாருங்கள்.', 'जो आप जानते हैं, उसे अपने डर और कल्पना से अलग करें।']],
  ['☉', ['The Sun', 'சூரியன்', 'सूर्य'], ['Notice what is going well and build on it openly.', 'சிறப்பாக நடப்பதைக் கவனித்து, அதை மேலும் வளர்த்துக்கொள்ளுங்கள்.', 'जो ठीक चल रहा है उसे पहचानें और खुलकर आगे बढ़ाएँ।']],
  ['♮', ['Judgement', 'மறுபரிசீலனை', 'आत्ममूल्यांकन'], ['Review an old decision and choose how you want to respond today.', 'ஒரு பழைய முடிவைப் பார்த்து, இன்று எப்படிச் செயல்பட விரும்புகிறீர்கள் என்று தேர்ந்தெடுங்கள்.', 'पुराने निर्णय की समीक्षा करें और चुनें कि आज आप कैसे जवाब देना चाहते हैं।']],
  ['◎', ['The World', 'உலகம்', 'संसार'], ['Acknowledge what you have completed before moving on.', 'அடுத்த கட்டத்துக்குச் செல்லும் முன், முடித்தவற்றைக் கவனியுங்கள்.', 'आगे बढ़ने से पहले देखें कि आपने क्या पूरा किया है।']]
];

const SUITS = [
  ['✷', ['Wands', 'கோல்கள்', 'दंड'], ['Ideas, initiative and creative effort.', 'எண்ணங்கள், முன்முயற்சி, படைப்பாற்றல்.', 'विचार, पहल और रचनात्मक प्रयास।']],
  ['♧', ['Cups', 'கோப்பைகள்', 'प्याले'], ['Feelings, relationships and connection.', 'உணர்வுகள், உறவுகள், நெருக்கம்.', 'भावनाएँ, रिश्ते और जुड़ाव।']],
  ['†', ['Swords', 'வாள்கள்', 'तलवारें'], ['Decisions, communication and clarity.', 'முடிவுகள், உரையாடல், தெளிவு.', 'फ़ैसले, बातचीत और स्पष्टता।']],
  ['✺', ['Pentacles', 'நாணயங்கள்', 'सिक्के'], ['Work, resources and practical routines.', 'வேலை, வளங்கள், அன்றாடப் பழக்கங்கள்.', 'काम, संसाधन और रोज़मर्रा की आदतें।']]
];

const RANKS = [
  [['Ace', 'ஏஸ்', 'इक्का'], ['Notice a promising beginning and give it one small test.', 'நம்பிக்கை தரும் தொடக்கத்தை ஒரு சிறிய முயற்சியில் சோதியுங்கள்.', 'एक आशाजनक शुरुआत को छोटे प्रयोग से परखें।']],
  [['Two', 'இரண்டு', 'दो'], ['Compare two options and choose what fits your priorities.', 'இரண்டு வழிகளை ஒப்பிட்டு, உங்கள் முன்னுரிமைக்கு ஏற்றதைத் தேர்ந்தெடுங்கள்.', 'दो विकल्पों को परखें और अपनी प्राथमिकता के हिसाब से चुनें।']],
  [['Three', 'மூன்று', 'तीन'], ['Build on early progress and consider whose input would help.', 'ஆரம்ப முன்னேற்றத்தை வளர்க்க யாருடைய கருத்து உதவும் என்று பாருங்கள்.', 'शुरुआती प्रगति आगे बढ़ाएँ और देखें किसकी राय मदद करेगी।']],
  [['Four', 'நான்கு', 'चार'], ['Check whether your current structure supports you or holds you back.', 'இப்போதைய அமைப்பு உங்களுக்கு உதவுகிறதா அல்லது தடுக்கிறதா என்று பாருங்கள்.', 'जाँचें कि मौजूदा ढाँचा आपकी मदद कर रहा है या रोक रहा है।']],
  [['Five', 'ஐந்து', 'पाँच'], ['Name the main source of friction and work on what you can change.', 'முக்கியத் தடையை அடையாளம் கண்டு, மாற்றக்கூடியதைச் சரிசெய்யுங்கள்.', 'मुख्य तनाव पहचानें और जिस हिस्से को बदल सकते हैं उस पर काम करें।']],
  [['Six', 'ஆறு', 'छह'], ['Notice where support is available and how fairly it is shared.', 'எங்கு உதவி கிடைக்கிறது, அது எப்படிப் பகிரப்படுகிறது என்பதைக் கவனியுங்கள்.', 'देखें मदद कहाँ मिलती है और वह कितनी बराबरी से बाँटी जा रही है।']],
  [['Seven', 'ஏழு', 'सात'], ['Review the evidence before committing more effort.', 'கூடுதல் முயற்சிக்கு முன், கிடைத்த ஆதாரங்களைப் பாருங்கள்.', 'और मेहनत लगाने से पहले उपलब्ध तथ्य देखें।']],
  [['Eight', 'எட்டு', 'आठ'], ['Focus on a repeatable action you can improve with practice.', 'பயிற்சியால் மேம்படுத்தக்கூடிய ஒரு செயலில் கவனம் செலுத்துங்கள்.', 'ऐसा दोहराने योग्य काम चुनें जो अभ्यास से बेहतर हो सके।']],
  [['Nine', 'ஒன்பது', 'नौ'], ['Take stock of how far you’ve come and what would help you finish.', 'இதுவரை வந்த தூரத்தையும், முடிக்கத் தேவையான உதவியையும் மதிப்பிடுங்கள்.', 'देखें कि आप कितना आगे आए हैं और पूरा करने के लिए क्या चाहिए।']],
  [['Ten', 'பத்து', 'दस'], ['Review what is complete and which responsibilities you want to carry forward.', 'எது முடிந்தது, எந்தப் பொறுப்புகளைத் தொடர விரும்புகிறீர்கள் என்று பாருங்கள்.', 'देखें क्या पूरा हुआ है और किन ज़िम्मेदारियों को आगे रखना चाहते हैं।']],
  [['Page', 'இளம் தூதர்', 'युवा दूत'], ['Be curious. Ask one question that could change your understanding.', 'ஆர்வத்துடன் உங்கள் புரிதலை மாற்றக்கூடிய ஒரு கேள்வியைக் கேளுங்கள்.', 'जिज्ञासु रहें और एक ऐसा सवाल पूछें जो आपकी समझ बदले।']],
  [['Knight', 'வீரர்', 'योद्धा'], ['Move with purpose and check whether your pace matches the situation.', 'நோக்கத்துடன் செயல்பட்டு, உங்கள் வேகம் சூழலுக்குப் பொருந்துகிறதா என்று பாருங்கள்.', 'इरादे से आगे बढ़ें और देखें कि आपकी रफ़्तार स्थिति के अनुकूल है।']],
  [['Queen', 'அரசி', 'रानी'], ['Use what you know to respond with care and good judgement.', 'உங்களுக்குத் தெரிந்ததை வைத்து அக்கறையுடனும் நிதானத்துடனும் செயல்படுங்கள்.', 'अपनी समझ से संवेदनशील और सोच-समझकर जवाब दें।']],
  [['King', 'அரசர்', 'राजा'], ['Take responsibility for one clear decision and its effect on others.', 'ஒரு தெளிவான முடிவுக்கும் அதன் விளைவுக்கும் பொறுப்பேற்றுக்கொள்ளுங்கள்.', 'एक स्पष्ट निर्णय और दूसरों पर उसके प्रभाव की ज़िम्मेदारी लें।']]
];

const SPECIFIC_CARDS = {
  '0:3':['Celebrate what has become stable and make time to share it.', 'நிலையாக உருவானதைப் பாராட்டி, அதை மற்றவர்களுடன் பகிருங்கள்.', 'जो स्थिर हुआ है उसे सराहें और उसकी खुशी बाँटें।'],
  '0:7':['Something may be moving quickly. Confirm the next step before responding.', 'சூழல் வேகமாக நகரலாம். பதிலளிக்கும் முன் அடுத்த அடியை உறுதிசெய்யுங்கள்.', 'स्थिति तेज़ी से बदल सकती है। जवाब देने से पहले अगला कदम स्पष्ट करें।'],
  '1:1':['Look for mutual interest and a willingness to meet each other halfway.', 'பரஸ்பர ஆர்வமும் ஒருவருக்கொருவர் விட்டுக்கொடுக்கும் மனமும் உள்ளதா பாருங்கள்.', 'आपसी रुचि और एक-दूसरे के साथ बीच का रास्ता खोजने की इच्छा देखें।'],
  '1:4':['Give a disappointment some room, then notice what support is still available.', 'ஏமாற்றத்தை ஏற்றுக்கொண்டு, இப்போதும் கிடைக்கும் ஆதரவைக் கவனியுங்கள்.', 'निराशा को थोड़ा समय दें, फिर देखें अब भी कौन-सी मदद उपलब्ध है।'],
  '1:7':['Consider what no longer feels worthwhile and what you are ready to leave behind.', 'எது இனி பயனுள்ளதாகத் தெரியவில்லை, எதை விட்டுச் செல்லத் தயாராக உள்ளீர்கள் என்று பாருங்கள்.', 'सोचें कि अब क्या सार्थक नहीं लगता और आप क्या पीछे छोड़ने को तैयार हैं।'],
  '1:9':['Notice what belonging and a supportive home life mean to you.', 'உறவுகளின் ஆதரவும் வீட்டில் கிடைக்கும் நெருக்கமும் உங்களுக்கு என்ன அர்த்தம் என்று சிந்தியுங்கள்.', 'सोचें कि अपनापन और सहारा देने वाला घर आपके लिए क्या मायने रखता है।'],
  '2:2':['Acknowledge what hurt and choose one way to care for yourself today.', 'எது வலித்தது என்பதை ஏற்றுக்கொண்டு, இன்று உங்களைக் கவனித்துக்கொள்ள ஒரு வழியைத் தேர்ந்தெடுங்கள்.', 'जो बात दुखी कर गई उसे स्वीकारें और आज अपना ख़याल रखने का एक तरीका चुनें।'],
  '2:3':['Set aside time to rest before trying to solve everything at once.', 'அனைத்தையும் ஒரே நேரத்தில் தீர்க்க முயல்வதற்கு முன் ஓய்வுக்கு நேரம் ஒதுக்குங்கள்.', 'सब कुछ एक साथ सुलझाने से पहले आराम के लिए समय निकालें।'],
  '2:8':['Write down what is worrying you and check which concerns you can act on.', 'கவலையளிப்பவற்றை எழுதி, எதற்குச் செயல்பட முடியும் என்று பாருங்கள்.', 'अपनी चिंताएँ लिखें और देखें किन पर आप कुछ कर सकते हैं।'],
  '2:9':['Recognise when something has ended and attend to what needs recovery.', 'எது முடிந்துவிட்டது என்பதை ஏற்று, மீள வேண்டியதைக் கவனியுங்கள்.', 'जो समाप्त हो चुका है उसे पहचानें और उबरने की ज़रूरत पर ध्यान दें।'],
  '3:3':['Check what is worth holding onto and where you can loosen your grip.', 'எதைப் பாதுகாப்பது பயன், எதில் பிடியைத் தளர்த்தலாம் என்று பாருங்கள்.', 'देखें कि क्या संभालकर रखना है और कहाँ पकड़ ढीली कर सकते हैं।'],
  '3:6':['Review what your steady work has produced before deciding where to invest more effort.', 'தொடர்ச்சியான உழைப்பு என்ன பலன் தந்தது என்று பார்த்துப் பிறகு, எங்கு மேலும் உழைப்பது என்று முடிவு செய்யுங்கள்.', 'और मेहनत लगाने से पहले देखें कि लगातार किए गए काम का क्या परिणाम मिला।'],
  '3:9':['Think about the resources, routines or skills you want to pass on.', 'அடுத்தவர்களுக்குப் பகிர விரும்பும் வளங்கள், பழக்கங்கள் அல்லது திறன்களைப் பற்றி சிந்தியுங்கள்.', 'सोचें कि कौन-से संसाधन, आदतें या हुनर आप आगे देना चाहते हैं।']
};

const DECK = [
  ...MAJOR.map(([mark, title, meaning]) => ({ mark, title, meaning })),
  ...SUITS.flatMap(([mark, suit, area], suitIndex) => RANKS.map(([rank, meaning], rankIndex) => ({
    mark, title:[`${rank[0]} of ${suit[0]}`, `${suit[1]} · ${rank[1]}`, `${suit[2]} · ${rank[2]}`],
    meaning:SPECIFIC_CARDS[`${suitIndex}:${rankIndex}`] ?? meaning.map((text, index) => `${area[index]} ${text}`)
  })))
];

const COPY = {
  en:{
    back:'Back to astrology', title:'Tarot reading', intro:'Bring a question to mind, choose a spread, and draw your cards.',
    spread:'Spread', language:'Language', one:'One card · A point of focus', three:'Three cards · Situation, reflection, next step',
    draw:'Draw cards', again:'Draw again', result:'Your reading',
    note:'A random draw for reflection. No sign-in or birth details needed.',
    positions:['Situation','What to consider','Possible next step'], focus:'Your focus',
    prompts:['Where does this show up in your situation?', 'What have you been overlooking?', 'What’s one small action you could try?']
  },
  ta:{
    back:'ஜோதிடப் பக்கத்துக்குத் திரும்பு', title:'டாரோ வாசிப்பு', intro:'ஒரு கேள்வியை மனதில் நினைத்து, அட்டை முறையைத் தேர்ந்தெடுங்கள்.',
    spread:'அட்டை முறை', language:'மொழி', one:'ஒரு அட்டை · கவனிக்க வேண்டியது', three:'மூன்று அட்டைகள் · சூழல், சிந்தனை, அடுத்த அடி',
    draw:'அட்டைகளை எடு', again:'மீண்டும் எடு', result:'உங்கள் வாசிப்பு',
    note:'சிந்தனைக்காக அட்டைகள் சீரற்ற முறையில் எடுக்கப்படுகின்றன. உள்நுழைவும் பிறப்பு விவரங்களும் தேவையில்லை.',
    positions:['சூழல்','கவனிக்க வேண்டியது','அடுத்ததாகச் செய்யக்கூடியது'], focus:'உங்கள் கவனம்',
    prompts:['இது உங்கள் சூழலில் எங்கு தெரிகிறது?', 'எதைக் கவனிக்காமல் விட்டிருக்கிறீர்கள்?', 'நீங்கள் முயற்சிக்கக்கூடிய ஒரு சிறிய செயல் என்ன?']
  },
  hi:{
    back:'ज्योतिष पर लौटें', title:'टैरो रीडिंग', intro:'मन में एक सवाल रखें, कार्डों का क्रम चुनें और कार्ड निकालें।',
    spread:'कार्डों का क्रम', language:'भाषा', one:'एक कार्ड · किस पर ध्यान दें', three:'तीन कार्ड · स्थिति, विचार, अगला कदम',
    draw:'कार्ड निकालें', again:'फिर से निकालें', result:'आपकी रीडिंग',
    note:'कार्ड संयोग से निकलते हैं और सोचने के लिए हैं। लॉगिन या जन्म विवरण की ज़रूरत नहीं है।',
    positions:['स्थिति','किस पर विचार करें','संभव अगला कदम'], focus:'किस पर ध्यान दें',
    prompts:['यह बात आपकी स्थिति में कहाँ दिखती है?', 'किस बात पर आपका ध्यान नहीं गया है?', 'आप कौन सा छोटा कदम आज़मा सकते हैं?']
  }
};

export function drawCards(count, random = Math.random) {
  if (count !== 1 && count !== 3) throw new RangeError('Choose a one-card or three-card spread.');
  const deck = [...DECK];
  return Array.from({ length:count }, () => deck.splice(Math.floor(random() * deck.length), 1)[0]);
}

function startTarot() {
  const form = document.querySelector('#tarot-form');
  const result = document.querySelector('#tarot-reading');
  const cards = document.querySelector('#tarot-cards');
  const resultTitle = document.querySelector('#tarot-result-title');
  const drawButton = form.querySelector('button[type="submit"]');
  let drawn = [];

  function language() {
    const selected = form.elements.language.value;
    return Object.hasOwn(COPY, selected) ? selected : 'en';
  }

  function render() {
    const selected = language();
    const copy = COPY[selected];
    const index = Object.keys(COPY).indexOf(selected);
    document.documentElement.lang = selected;
    document.title = `${copy.title} · Astrovaish`;
    document.querySelectorAll('[data-copy]').forEach(element => { element.textContent = copy[element.dataset.copy]; });
    drawButton.textContent = drawn.length ? copy.again : copy.draw;
    result.hidden = drawn.length === 0;
    cards.replaceChildren(...drawn.map((card, position) => {
      const article = document.createElement('article');
      article.className = 'tarot-result-card';
      const label = document.createElement('p');
      label.className = 'tarot-position';
      label.textContent = drawn.length === 1 ? copy.focus : copy.positions[position];
      const mark = document.createElement('div');
      mark.className = 'tarot-emblem';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = card.mark;
      const title = document.createElement('h3');
      title.textContent = card.title[index];
      const meaning = document.createElement('p');
      meaning.textContent = card.meaning[index];
      article.append(label, mark, title, meaning);
      if (drawn.length === 3) {
        const reflection = document.createElement('p');
        reflection.className = 'tarot-reflection';
        reflection.textContent = copy.prompts[position];
        article.append(reflection);
      }
      return article;
    }));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    drawn = drawCards(Number(form.elements.spread.value));
    render();
    resultTitle.focus();
  });
  form.elements.language.addEventListener('change', render);
  form.elements.spread.addEventListener('change', () => {
    drawn = [];
    render();
  });
}

if (typeof document !== 'undefined') startTarot();
