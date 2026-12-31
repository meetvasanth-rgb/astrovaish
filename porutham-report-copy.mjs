import { planetNames, signNames } from './kundli-timeline.mjs';
import { hindiPlanets, hindiSigns } from './kundli-hindi.mjs';
import { regionalMatchingCopy, regionalFactorReadings, regionalFactorOutcomes } from './regional-matching-copy.mjs';
import { NAKSHATRAS } from './prokerala.mjs';

export const poruthamCopy = {
  ...regionalMatchingCopy,
  en:{
    method:'Tamil Porutham · DivineAPI Dashakoot',
    summary:'Your matching summary',
    detail:'The ten Poruthams',
    closing:'Conversations for both partners',
    bride:'Bride',groom:'Groom',
    total:'Weighted Dashakoot score',
    reading:'Each Porutham tests a different pairing of birth stars, Moon signs or their rulers. The point weights differ. Read each result before drawing a conclusion from the total.',
    status:{good:'Favourable',satisfactory:'Satisfactory',concern:'Needs attention'},
    meaning:'What it checks', discussion:'What to discuss',
    moon:'Moon sign',star:'Birth star',pada:'Pada',
    additional:'Additional chart checks',
    manglik:'Manglik Dosha',rajju:'Rajju Dosha',
    finding:{yes:'Indicated',no:'Not indicated',unknown:'Not returned'},
    doshaNote:'Review an indicated Dosha with both charts together before interpreting its relevance to the match.',
    strengths:'Favourable factors to build on',
    review:'Factors to review together',
    family:'Talk through how you will share home responsibilities, manage money, and make time for both families. Decide how to raise disagreements and when to revisit shared plans.',
    perspective:'Use this traditional reading alongside your own conversations and choices. Both partners’ preferences and consent matter.',
    coverArtwork:'Shiva and Parvati',summaryArtwork:'Lakshmi and Vishnu',artwork:'Ganesha'
  },
  ta:{
    method:'தமிழ்ப் பொருத்தம் · DivineAPI தசகூடக் கணக்கீடு',
    summary:'பொருத்தச் சுருக்கம்',
    detail:'பத்துப் பொருத்தங்களின் விளக்கம்',
    closing:'இருவரும் பேச வேண்டியவை',
    bride:'மணமகள்',groom:'மணமகன்',
    total:'தசகூட மொத்த மதிப்பெண்',
    reading:'ஒவ்வொரு பொருத்தமும் பிறப்பு நட்சத்திரங்கள், சந்திர ராசிகள் அல்லது அவற்றின் அதிபதிகளை வெவ்வேறு முறைகளில் ஒப்பிடுகிறது. ஒவ்வொன்றுக்கும் மதிப்பெண் அளவு வேறு. மொத்த மதிப்பெண்ணுடன் தனிப்பட்ட முடிவுகளையும் படியுங்கள்.',
    status:{good:'நல்ல பொருத்தம்',satisfactory:'மிதமான பொருத்தம்',concern:'கவனம் தேவை'},
    meaning:'எதை ஒப்பிடுகிறது',discussion:'பேச வேண்டியது',
    moon:'சந்திர ராசி',star:'பிறப்பு நட்சத்திரம்',pada:'பாதம்',
    additional:'கூடுதல் ஜாதகச் சோதனைகள்',
    manglik:'செவ்வாய் தோஷம்',rajju:'ரஜ்ஜு தோஷம்',
    finding:{yes:'குறிப்பிடப்பட்டுள்ளது',no:'குறிப்பிடப்படவில்லை',unknown:'முடிவு கிடைக்கவில்லை'},
    doshaNote:'தோஷம் குறிப்பிடப்பட்டிருந்தால், அதன் பொருளை அறிய இருவரின் முழு ஜாதகத்தையும் சேர்த்துப் பார்க்கலாம்.',
    strengths:'சாதகமாக அமைந்த பொருத்தங்கள்',
    review:'கூடுதல் கவனம் தர வேண்டிய பொருத்தங்கள்',
    family:'வீட்டுப் பொறுப்புகள், பண நிர்வாகம், இரு குடும்பங்களுக்கும் ஒதுக்கும் நேரம் பற்றிப் பேசுங்கள். கருத்து வேறுபாட்டை எப்படிப் பகிர்வது, திட்டங்களை எப்போது மீண்டும் பேசுவது என்பதையும் முடிவு செய்யுங்கள்.',
    perspective:'இந்த மரபுவழி வாசிப்பைப் பரஸ்பர உரையாடலுடன் இணைத்துப் பயன்படுத்துங்கள். இருவரின் விருப்பமும் சம்மதமும் முக்கியம்.',
    coverArtwork:'சிவனும் பார்வதியும்',summaryArtwork:'லட்சுமியும் விஷ்ணுவும்',artwork:'விநாயகர்'
  },
  hi:{
    method:'तमिल पोरुतम · DivineAPI दशकूट गणना',
    summary:'मिलान का सार',
    detail:'दस पोरुतम की व्याख्या',
    closing:'दोनों के लिए बातचीत के विषय',
    bride:'वधू',groom:'वर',
    total:'दशकूट का भारित स्कोर',
    reading:'हर पोरुतम जन्म नक्षत्रों, चंद्र राशियों या उनके स्वामियों की अलग तरह से तुलना करता है। हर कारक के अधिकतम अंक अलग हैं। कुल अंक के साथ हर परिणाम पढ़ें।',
    status:{good:'अनुकूल',satisfactory:'संतोषजनक',concern:'ध्यान दें'},
    meaning:'इसमें क्या देखा जाता है',discussion:'इस विषय पर बात करें',
    moon:'चंद्र राशि',star:'जन्म नक्षत्र',pada:'चरण',
    additional:'कुंडली की अतिरिक्त जाँच',
    manglik:'मांगलिक दोष',rajju:'रज्जु दोष',
    finding:{yes:'संकेत मिला',no:'संकेत नहीं मिला',unknown:'परिणाम उपलब्ध नहीं'},
    doshaNote:'यदि किसी दोष का संकेत मिले, तो मिलान में उसकी भूमिका समझने के लिए दोनों कुंडलियाँ साथ देखें।',
    strengths:'अनुकूल कारक',
    review:'साथ में विचार करने योग्य कारक',
    family:'घर की ज़िम्मेदारियाँ, पैसे का प्रबंधन और दोनों परिवारों के लिए समय तय करने पर बात करें। मतभेद कैसे सामने रखेंगे और साझा योजनाओं की दोबारा समीक्षा कब करेंगे, यह भी तय करें।',
    perspective:'इस पारंपरिक व्याख्या को अपनी बातचीत और फैसलों के साथ इस्तेमाल करें। दोनों की पसंद और सहमति मायने रखती है।',
    coverArtwork:'शिव और पार्वती',summaryArtwork:'लक्ष्मी और विष्णु',artwork:'गणेश'
  }
};

export const poruthamFactors = {
  dina:{
    en:['Dina Porutham','The distance from the bride’s birth star to the groom’s is read in a repeating cycle. Dina traditionally looks at day-to-day ease and how the couple keeps up a shared routine.','Compare what a normal week looks like for each of you and how you would share the daily load.'],
    ta:['தினப் பொருத்தம்','மணமகளின் பிறப்பு நட்சத்திரத்திலிருந்து மணமகனின் நட்சத்திரம் வரை எண்ணி, நட்சத்திரச் சுழற்சியில் அந்த இடைவெளியைப் பார்க்கிறது. இது அன்றாட வாழ்வின் ஒத்திசைவுடன் மரபில் தொடர்புபடுத்தப்படுகிறது.','உங்கள் வழக்கமான வார அட்டவணைகளையும் வீட்டின் அன்றாடப் பொறுப்புகளை எப்படிப் பகிர்வீர்கள் என்பதையும் பேசுங்கள்.'],
    hi:['दिन पोरुतम','वधू से वर के जन्म नक्षत्र तक की दूरी को एक दोहराते चक्र में पढ़ा जाता है। परंपरा में यह रोज़मर्रा की लय और साथ निभाने की सहजता से जुड़ा है।','अपनी सामान्य साप्ताहिक दिनचर्या और रोज़ की ज़िम्मेदारियाँ बाँटने के तरीके पर बात करें।']
  },
  gana:{
    en:['Gana Porutham','Each birth star is assigned a traditional temperament group: Deva, Manushya or Rakshasa. The comparison reads the pairing of those groups as a symbolic measure of temperament and pace.','When tensions rise, do you prefer to talk right away or take some time first? Agree on a way to pause and reconnect.'],
    ta:['கணப் பொருத்தம்','ஒவ்வொரு நட்சத்திரமும் தேவ, மனித அல்லது ராட்சசக் கணம் எனும் மரபுவழிக் குழுவில் வருகிறது. இந்தக் குழுக்களின் இணைப்பை குணநிலைகளையும் செயல்படும் வேகத்தையும் புரிந்துகொள்ளும் குறியீடாகப் பார்க்கிறது.','கருத்து வேறுபட்டால் உடனே பேச விரும்புவீர்களா அல்லது சிறிது நேரம் வேண்டுமா என்பதைப் பகிர்ந்து, மீண்டும் எப்போது பேசுவது என்று முடிவு செய்யுங்கள்.'],
    hi:['गण पोरुतम','हर नक्षत्र को देव, मनुष्य या राक्षस गण में रखा जाता है। इन पारंपरिक समूहों की जोड़ी स्वभाव और प्रतिक्रिया की शैली की प्रतीकात्मक तुलना है।','तनाव में आप तुरंत बात करना पसंद करते हैं या थोड़ा समय लेना? रुककर फिर बातचीत करने का तरीका तय करें।']
  },
  mahendra:{
    en:['Mahendra Porutham','Mahendra uses the count from the bride’s star to the groom’s and looks for distances that the tradition associates with family growth and mutual support.','Share your expectations about family life and how you would support each other through a major change.'],
    ta:['மகேந்திரப் பொருத்தம்','மணமகளின் நட்சத்திரத்திலிருந்து மணமகனின் நட்சத்திரம் வரையிலான எண்ணிக்கையில், குடும்ப வளர்ச்சிக்கும் பரஸ்பர ஆதரவுக்கும் மரபில் ஏற்றதாகக் கருதும் இடைவெளிகளை மகேந்திரம் பார்க்கிறது.','குடும்ப வாழ்க்கை பற்றிய எதிர்பார்ப்புகளையும் பெரிய மாற்றம் வந்தால் ஒருவருக்கு ஒருவர் எப்படித் துணை நிற்பீர்கள் என்பதையும் பேசுங்கள்.'],
    hi:['महेंद्र पोरुतम','यह वधू से वर के नक्षत्र तक की गिनती में उन दूरियों को देखता है जिन्हें परंपरा परिवार की बढ़त और आपसी सहयोग से जोड़ती है।','पारिवारिक जीवन की अपेक्षाएँ साझा करें और बड़े बदलाव के समय एक-दूसरे को सहारा देने पर बात करें।']
  },
  streedargha:{
    en:['Stree Deergha Porutham','This is a directional count from the bride’s birth star to the groom’s. The tradition reads that distance in relation to the bride’s well-being and the support available to her within marriage.','Discuss what care, personal space and equal support in the household would mean to both of you.'],
    ta:['ஸ்திரீ தீர்க்கப் பொருத்தம்','மணமகளின் நட்சத்திரத்திலிருந்து மணமகனின் நட்சத்திரம் நோக்கி எண்ணும் முறை இது. அந்த இடைவெளியை மணமகளின் நலனுடனும் திருமண வாழ்வில் அவருக்குக் கிடைக்கும் ஆதரவுடனும் மரபு தொடர்புபடுத்துகிறது.','வீட்டில் அக்கறை, தனிப்பட்ட நேரம், சமமான ஆதரவு ஆகியவை இருவருக்கும் எப்படி இருக்க வேண்டும் என்பதைப் பேசுங்கள்.'],
    hi:['स्त्री दीर्घ पोरुतम','इसमें गिनती वधू के जन्म नक्षत्र से वर के नक्षत्र की ओर होती है। परंपरा उस दूरी को विवाह में वधू के कल्याण और उसे मिलने वाले सहयोग से जोड़ती है।','देखभाल, निजी समय और घर में बराबर सहयोग का अर्थ आप दोनों के लिए क्या है, इस पर बात करें।']
  },
  yoni:{
    en:['Yoni Porutham','The birth stars are represented by animal symbols. Yoni compares how those symbols relate under the traditional system and is read in connection with affection and physical intimacy.','Talk privately about affection, boundaries, comfort and how you each communicate consent.'],
    ta:['யோனிப் பொருத்தம்','பிறப்பு நட்சத்திரங்களுக்கு மரபில் விலங்குக் குறியீடுகள் உண்டு. யோனி அவற்றின் இணைப்பை ஒப்பிட்டு, பாசம் மற்றும் உடல் நெருக்கம் பற்றிய மரபுவழிப் பார்வையைத் தருகிறது.','பாசத்தை வெளிப்படுத்துவது, தனிப்பட்ட எல்லைகள், வசதி, சம்மதம் ஆகியவற்றைப் பற்றித் தனியாகப் பேசுங்கள்.'],
    hi:['योनि पोरुतम','जन्म नक्षत्रों के पारंपरिक पशु प्रतीक होते हैं। योनि इन प्रतीकों के संबंध की तुलना करती है, जिसे स्नेह और शारीरिक निकटता से जोड़ा जाता है।','स्नेह, निजी सीमाओं, सहजता और सहमति जताने के तरीकों पर अकेले में बात करें।']
  },
  vedha:{
    en:['Vedha Porutham','Vedha checks whether the birth stars form a pair that the tradition treats as obstructing each other. It highlights that specific pair of stars for closer review.','Identify family expectations or practical constraints that could create friction, and agree on how to handle them.'],
    ta:['வேதைப் பொருத்தம்','இரு பிறப்பு நட்சத்திரங்களும் மரபில் ஒன்றுக்கொன்று தடையாகக் கருதப்படும் இணைகளில் வருகிறதா என்று வேதை பார்க்கிறது. அந்த நட்சத்திர இணையைத் தனியாகப் பரிசீலிக்க உதவுகிறது.','சிக்கலை ஏற்படுத்தக்கூடிய குடும்ப எதிர்பார்ப்புகள் அல்லது நடைமுறைக் கட்டுப்பாடுகளை அடையாளம் கண்டு, அவற்றைச் சமாளிக்கும் முறையைப் பேசுங்கள்.'],
    hi:['वेध पोरुतम','वेध देखता है कि जन्म नक्षत्रों की जोड़ी परंपरा में एक-दूसरे में बाधा डालने वाली जोड़ियों में आती है या नहीं। यह उस खास नक्षत्र जोड़ी पर ध्यान दिलाता है।','उन पारिवारिक अपेक्षाओं या व्यावहारिक सीमाओं को पहचानें जिनसे तनाव हो सकता है और उनसे निपटने पर सहमति बनाएँ।']
  },
  rajju:{
    en:['Rajju Porutham','Rajju puts the birth stars into five groups and compares the two groups in the match. In traditional Tamil matching, this is a separate check on the stability of the marital bond.','Discuss the commitments that would make a shared home feel stable and how you plan to support one another over time.'],
    ta:['ரஜ்ஜுப் பொருத்தம்','பிறப்பு நட்சத்திரங்களை ஐந்து குழுக்களாகப் பிரித்து, இருவரின் குழுக்களையும் ரஜ்ஜு ஒப்பிடுகிறது. தமிழ் மரபில் திருமண உறவின் நிலைத்தன்மைக்காக இதைத் தனியாகப் பார்ப்பார்கள்.','குடும்ப வாழ்க்கை நிலையாக இருக்க எந்த உறுதிமொழிகளும் ஏற்பாடுகளும் முக்கியம், நீண்ட காலத்தில் ஒருவருக்கு ஒருவர் எப்படித் துணை நிற்பீர்கள் என்பதைப் பேசுங்கள்.'],
    hi:['रज्जु पोरुतम','रज्जु जन्म नक्षत्रों को पाँच समूहों में रखकर दोनों समूहों की तुलना करता है। तमिल परंपरा में इसे वैवाहिक संबंध की स्थिरता से जुड़ी अलग जाँच माना जाता है।','सोचें कि किन प्रतिबद्धताओं से साझा घर में स्थिरता महसूस होगी और लंबे समय तक एक-दूसरे का साथ कैसे देंगे।']
  },
  rashi:{
    en:['Rasi Porutham','This check compares the relative positions of the two birth Moon signs. Traditional readings use the relationship between those signs to discuss emotional habits and family life.','Share what makes you feel understood at home and what you expect when family members are involved in a decision.'],
    ta:['ராசிப் பொருத்தம்','பிறப்புச் சந்திரன் அமைந்துள்ள இரண்டு ராசிகளும் ஒன்றிலிருந்து மற்றொன்று எந்த இடத்தில் இருக்கிறது என்பதை இது பார்க்கிறது. இந்த உறவை உணர்ச்சிப் பழக்கங்களுடனும் குடும்ப வாழ்வுடனும் மரபு இணைத்துப் படிக்கிறது.','வீட்டில் எது உங்களைப் புரிந்துகொண்டதாக உணர வைக்கிறது, குடும்பத்தினர் முடிவில் பங்கேற்கும்போது என்ன எதிர்பார்க்கிறீர்கள் என்பதைப் பகிருங்கள்.'],
    hi:['राशि पोरुतम','यह दोनों जन्म चंद्र राशियों की सापेक्ष स्थिति देखता है। पारंपरिक व्याख्या में राशियों का यह संबंध भावनात्मक आदतों और पारिवारिक जीवन से जोड़ा जाता है।','बताएँ कि घर में किस बात से आपको समझे जाने का एहसास होता है और पारिवारिक फैसलों में आपकी क्या अपेक्षाएँ हैं।']
  },
  rasyadhipati:{
    en:['Rasi Adhipati Porutham','Each birth Moon sign has a ruling planet. This factor compares the traditional friendship or tension between those rulers, as a lens on rapport and cooperation.','Talk about how you arrive at a decision together when your first instincts are different.'],
    ta:['ராசி அதிபதிப் பொருத்தம்','ஒவ்வொரு பிறப்புச் சந்திர ராசிக்கும் ஓர் அதிபதி உண்டு. அந்த அதிபதிகளின் மரபுவழி நட்பு அல்லது பகையை ஒப்பிட்டு, புரிதல் மற்றும் ஒத்துழைப்பு பற்றிப் பார்க்கிறது.','முதல் எண்ணம் இருவருக்கும் வேறுபட்டால், சேர்ந்து எப்படி முடிவெடுப்பீர்கள் என்பதைப் பேசுங்கள்.'],
    hi:['राशि अधिपति पोरुतम','हर जन्म चंद्र राशि का एक स्वामी ग्रह होता है। यह कारक उन ग्रहों की पारंपरिक मैत्री या तनाव की तुलना से तालमेल और सहयोग को देखता है।','जब किसी फैसले पर आपकी पहली राय अलग हो, तब साझा निर्णय तक पहुँचने के तरीके पर बात करें।']
  },
  vashya:{
    en:['Vasya Porutham','Vasya uses a separate pairing of Moon signs to explore how each partner relates to the other’s influence. The traditional reading concerns attraction, responsiveness and room for independence.','Describe how each of you wants to be heard on important decisions and which choices you prefer to keep individual.'],
    ta:['வசியப் பொருத்தம்','வசியம் சந்திர ராசிகளைத் தனி விதியின்படி இணைத்து, பரஸ்பர ஈர்ப்பு, ஒருவரது கருத்துக்கு மற்றவர் அளிக்கும் இடம், தனிப்பட்ட சுதந்திரம் ஆகியவற்றைப் பற்றிய மரபுவழிப் பார்வையைத் தருகிறது.','முக்கிய முடிவுகளில் உங்கள் குரல் எப்படிக் கேட்கப்பட வேண்டும், எந்தத் தேர்வுகளைத் தனிப்பட்டதாக வைத்திருக்க விரும்புகிறீர்கள் என்பதைப் பகிருங்கள்.'],
    hi:['वश्य पोरुतम','वश्य चंद्र राशियों की एक अलग जोड़ी पद्धति से देखता है कि दोनों एक-दूसरे के प्रभाव के प्रति कैसे प्रतिक्रिया करते हैं। परंपरा इसे आकर्षण, आपसी प्रतिक्रिया और स्वतंत्रता की जगह से जोड़ती है।','महत्त्वपूर्ण फैसलों में आपकी बात कैसे सुनी जाए और कौन-से चुनाव आप निजी रखना चाहते हैं, यह साझा करें।']
  }
};

const terms = {
  dev:['தேவ','देव'],deva:['தேவ','देव'],
  manushya:['மனித','मनुष्य'],rakshasa:['ராட்சச','राक्षस'],
  kati:['கடி','कटि'],nabhi:['நாபி','नाभि'],kanta:['கண்டம்','कंठ'],kantha:['கண்டம்','कंठ'],
  pada:['பாதம்','पाद'],siro:['சிரசு','शिर'],shiro:['சிரசு','शिर'],shira:['சிரசு','शिर'],
  ashwa:['குதிரை','घोड़ा'],gaja:['யானை','हाथी'],mesha:['ஆடு','भेड़'],
  sarpa:['பாம்பு','सर्प'],shwan:['நாய்','कुत्ता'],marjar:['பூனை','बिल्ली'],marjara:['பூனை','बिल्ली'],
  mushak:['எலி','चूहा'],mushaka:['எலி','चूहा'],gau:['பசு','गाय'],go:['பசு','गाय'],
  mahisha:['எருமை','भैंस'],vyaghra:['புலி','बाघ'],mriga:['மான்','हिरण'],
  vanar:['குரங்கு','बंदर'],vanara:['குரங்கு','बंदर'],nakul:['கீரி','नेवला'],
  nakula:['கீரி','नेवला'],simha:['சிங்கம்','सिंह']
};

const starPatterns = [
  [/^ashwini$|^aswini$/,'அசுவினி','अश्विनी'],[/^bharani$/,'பரணி','भरणी'],
  [/^kr[io]t+h?i?ka$/,'கார்த்திகை','कृत्तिका'],[/^rohini$/,'ரோகிணி','रोहिणी'],
  [/^mrigashi(r[as]+|rsha)$/,'மிருகசீரிடம்','मृगशिरा'],[/^ar(a)?dra$/,'திருவாதிரை','आर्द्रा'],
  [/^punarvasu$/,'புனர்பூசம்','पुनर्वसु'],[/^pushya$|^pusya$/,'பூசம்','पुष्य'],
  [/^as+h?lesha$/,'ஆயில்யம்','आश्लेषा'],[/^magha$/,'மகம்','मघा'],
  [/^purvaphalguni$/,'பூரம்','पूर्व फाल्गुनी'],[/^uttaraphalguni$/,'உத்திரம்','उत्तर फाल्गुनी'],
  [/^hasta?$/,'அஸ்தம்','हस्त'],[/^chitra$/,'சித்திரை','चित्रा'],[/^swati$|^svati$/,'சுவாதி','स्वाती'],
  [/^vishakha$/,'விசாகம்','विशाखा'],[/^anuradha$/,'அனுஷம்','अनुराधा'],[/^jye?sht+h?a$/,'கேட்டை','ज्येष्ठा'],
  [/^mula$|^moola$/,'மூலம்','मूल'],[/^purvaashadha$/,'பூராடம்','पूर्व आषाढ़ा'],
  [/^uttaraashadha$/,'உத்திராடம்','उत्तर आषाढ़ा'],[/^shravana$/,'திருவோணம்','श्रवण'],
  [/^dhanishtha$|^dhanishta$/,'அவிட்டம்','धनिष्ठा'],[/^sh?atabhisha$|^sh?atabhishak$/,'சதயம்','शतभिषा'],
  [/^purvabhadrapada$/,'பூரட்டாதி','पूर्व भाद्रपद'],[/^uttarabhadrapada$/,'உத்திரட்டாதி','उत्तर भाद्रपद'],
  [/^revati$/,'ரேவதி','रेवती']
];

export function localPoruthamValue(value, language) {
  if (language === 'en') return value;
  const regional = regionalMatchingCopy[language];
  const key = value.toLowerCase().replace(/[^a-z]/g,'');
  if (regional) {
    const star = starPatterns.findIndex(([pattern])=>pattern.test(key));
    return regional.terms[value] ?? regional.terms[NAKSHATRAS[star]] ?? value;
  }
  const signs = language === 'ta' ? signNames : hindiSigns;
  const planets = language === 'ta' ? planetNames : hindiPlanets;
  const index = language === 'ta' ? 0 : 1;
  const star = starPatterns.find(([pattern])=>pattern.test(key));
  return signs[value] ?? planets[value] ?? terms[key]?.[index] ?? star?.[index+1] ?? value;
}

const resultDetails = {
  dina:{
    en:['This star pairing supports day-to-day coordination in the Dina tradition. Use that as a starting point for sharing recurring tasks and agreeing on a pace that suits both of you.','The star pairing gives mixed support for a shared daily rhythm. Agree on which parts of your routines can change and where you each need predictability.','The star pairing gives limited support for the shared daily rhythm that Dina measures. Compare your schedules, rest needs and recurring responsibilities before making assumptions about how a normal week will work.'],
    ta:['இந்த நட்சத்திர இணை தினப் பொருத்தத்தில் அன்றாட ஒத்திசைவுக்குச் சாதகமாக உள்ளது. மீண்டும் மீண்டும் வரும் வீட்டுப் பொறுப்புகளைப் பகிரவும் இருவருக்கும் ஏற்ற அன்றாட வழக்கத்தை அமைக்கவும் இதை ஒரு தொடக்கமாக எடுத்துக்கொள்ளலாம்.','இந்த இணையில் அன்றாட ஒத்திசைவுக்கு ஓரளவு ஆதரவு உள்ளது. உங்கள் வழக்கங்களில் எதை மாற்றலாம், எதில் முன்கூட்டியே திட்டம் வேண்டும் என்பதைச் சேர்ந்து முடிவு செய்யுங்கள்.','தினப் பொருத்தம் பார்க்கும் அன்றாட ஒத்திசைவுக்கு இந்த இணையில் ஆதரவு குறைவு. ஒரு சாதாரண வாரம் எப்படி இருக்கும் என்று ஊகிப்பதற்கு முன் வேலை நேரம், ஓய்வு, மீண்டும் வரும் வீட்டுப் பொறுப்புகள் ஆகியவற்றை ஒப்பிட்டுப் பேசுங்கள்.'],
    hi:['इस नक्षत्र जोड़ी को रोज़मर्रा की लय में सहयोग के लिए अनुकूल माना जाता है। नियमित ज़िम्मेदारियाँ और दोनों को ठीक लगने वाली दिनचर्या तय करने से शुरुआत करें।','साझा दिनचर्या के लिए इस जोड़ी को आंशिक समर्थन मिलता है। तय करें कि अपनी आदतों में कहाँ बदलाव कर सकेंगे और कहाँ नियमितता चाहिए।','दिन पोरुतम की कसौटी पर साझा दिनचर्या के लिए समर्थन कम है। सामान्य सप्ताह कैसा होगा, यह मान लेने से पहले काम का समय, आराम और नियमित ज़िम्मेदारियों की तुलना करें।']
  },
  gana:{
    en:['This Gana pairing is traditionally considered easier to accommodate. Notice the ways you already adapt to each other’s pace and agree on how to keep doing so under pressure.','The two temperament groups show some affinity on this measure. Compare how much time each of you needs before talking about an awkward decision.','This Gana pairing gives less support for a similar reaction style. In a disagreement, make space for different tempos and decide when to return to the conversation after a pause.'],
    ta:['இந்தக் கண இணைப்பில் ஒருவரது அணுகுமுறைக்கு மற்றவர் ஏற்ப மாற்றிக்கொள்வது எளிதாக அமையலாம் என்று மரபில் கருதப்படுகிறது. அழுத்தமான சூழலிலும் ஏற்கெனவே உதவும் பழக்கங்களைத் தொடருவது பற்றிப் பேசுங்கள்.','இரு கணங்களுக்கும் இவ்விதிப்படி ஓரளவு ஒத்திசைவு உள்ளது. சங்கடமான முடிவைப் பற்றிப் பேசுவதற்கு முன் இருவருக்கும் எவ்வளவு நேரம் தேவை என்பதைப் பகிருங்கள்.','இந்தக் கண இணை உடனடியாக ஒரே விதத்தில் எதிர்வினையாற்றுவதற்கு குறைந்த ஆதரவைக் காட்டுகிறது. கருத்து வேறுபட்டால் இருவரின் வேகத்துக்கும் இடம் கொடுத்து, இடைவேளைக்குப் பின் எப்போது பேசுவீர்கள் என முடிவு செய்யுங்கள்.'],
    hi:['इस गण जोड़ी में एक-दूसरे के स्वभाव के साथ तालमेल को पारंपरिक रूप से सहज माना जाता है। सोचें कि दबाव में भी आप अपनी मददगार आदतें कैसे बनाए रखेंगे।','स्वभाव की इस तुलना में कुछ तालमेल मिलता है। कठिन निर्णय पर बात शुरू करने से पहले दोनों को कितना समय चाहिए, यह साझा करें।','प्रतिक्रिया की शैली में समानता के लिए इस गण जोड़ी को कम समर्थन मिलता है। असहमति में दोनों को अपनी गति से प्रतिक्रिया देने दें और तय करें कि विराम के बाद बात कब शुरू करेंगे।']
  },
  mahendra:{
    en:['The birth-star distance meets the Mahendra criterion for mutual support through changes in family life. Discuss how each of you can offer that support in practice.','The distance gives partial support on this family-growth measure. Talk through which changes you can absorb together and when you would ask for outside help.','The birth-star distance gives limited support under Mahendra. Use this result to talk through how you would share additional family responsibilities and ask for help during a transition.'],
    ta:['இந்த நட்சத்திர இடைவெளி குடும்ப மாற்றங்களில் பரஸ்பர ஆதரவைப் பார்க்கும் மகேந்திர விதிக்குச் சாதகமாக வருகிறது. நடைமுறையில் இருவரும் எப்படி உதவ முடியும் என்பதைப் பேசுங்கள்.','குடும்ப வளர்ச்சியைப் பற்றிய இந்த ஒப்பீட்டில் நட்சத்திர இடைவெளி ஓரளவு பொருந்துகிறது. எந்த மாற்றங்களைச் சேர்ந்து சமாளிக்கலாம், எப்போது உதவி கேட்பீர்கள் என்பதைப் பேசுங்கள்.','மகேந்திர விதிப்படி இந்த நட்சத்திர இடைவெளிக்கு ஆதரவு குறைவு. குடும்பத்தில் கூடும் பொறுப்புகளை எப்படிப் பகிர்வது, மாற்றம் வரும் காலத்தில் யாரிடம் உதவி கேட்பது ஆகியவற்றைப் பேசுங்கள்.'],
    hi:['नक्षत्रों की दूरी परिवार में बदलाव के समय आपसी सहयोग की महेंद्र कसौटी पर अनुकूल है। बात करें कि दोनों व्यवहार में यह सहयोग कैसे देंगे।','पारिवारिक बदलावों के इस मानक पर आंशिक समर्थन है। तय करें कि कौन-से बदलाव साथ संभाल सकते हैं और कब बाहर से मदद लेंगे।','यह नक्षत्र दूरी महेंद्र कसौटी पर कम समर्थन देती है। चर्चा करें कि नई पारिवारिक ज़िम्मेदारियाँ कैसे बाँटेंगे और बदलाव के दौरान किससे मदद लेंगे।']
  },
  streedargha:{
    en:['The count from bride to groom meets this traditional criterion. Discuss how the bride’s preferences, responsibilities and well-being will be considered in shared decisions.','The directional count gives partial support. Convert the general idea of mutual care into clear agreements on time, household responsibilities and personal space.','The count from bride to groom falls short on this check. Discuss how the bride will keep a say in joint decisions and what both partners can do to make support reliable.'],
    ta:['மணமகளின் நட்சத்திரத்திலிருந்து மணமகனின் நட்சத்திரம் வரை வரும் எண்ணிக்கை இந்த மரபுவழி விதிக்குச் சாதகமாக உள்ளது. கூட்டு முடிவுகளில் மணமகளின் விருப்பம், பொறுப்புகள், நலம் ஆகியவற்றை எப்படிக் கருத்தில் கொள்வீர்கள் என்பதைப் பேசுங்கள்.','இந்தத் திசை எண்ணிக்கை ஓரளவு பொருந்துகிறது. அக்கறையை நடைமுறைக்குக் கொண்டுவர நேரம், வீட்டுப் பொறுப்புகள், தனிப்பட்ட இடம் ஆகியவற்றைப் பற்றி தெளிவாக ஒப்புக்கொள்ளுங்கள்.','மணமகளிலிருந்து மணமகன் வரை எண்ணும் இவ்விதியில் பொருத்தம் குறைவு. கூட்டு முடிவுகளில் மணமகளின் கருத்துக்கு எவ்வாறு இடமிருக்கும், நம்பகமான ஆதரவிற்கு இருவரும் என்ன செய்யலாம் என்பதைப் பேசுங்கள்.'],
    hi:['वधू से वर तक की यह गिनती पारंपरिक कसौटी पर अनुकूल है। साझा निर्णयों में वधू की पसंद, ज़िम्मेदारियों और भलाई का ध्यान रखने पर बात करें।','इस दिशात्मक गिनती पर आंशिक समर्थन मिलता है। देखभाल को समय, घरेलू काम और निजी जगह के स्पष्ट समझौतों में बदलें।','वधू से वर तक की गिनती इस कसौटी पर कम बैठती है। बात करें कि साझा फैसलों में वधू की भागीदारी कैसे बनी रहेगी और दोनों भरोसेमंद सहयोग कैसे देंगे।']
  },
  yoni:{
    en:['The animal-symbol pairing is favourable on this measure of affection and closeness. Use it as a prompt to share which gestures of affection make you each feel comfortable.','The animal symbols have some compatibility on this measure. Discuss how each of you expresses affection and how you communicate boundaries and comfort.','This pairing gets limited support from Yoni’s animal-symbol comparison. Talk privately about affection, boundaries and each other’s comfort, taking cues from what you actually tell one another.'],
    ta:['பாசத்தையும் நெருக்கத்தையும் குறிக்கும் இந்த விலங்குக் குறியீட்டின் இணை சாதகமாக உள்ளது. எந்த விதத்தில் பாசம் காட்டுவது இருவருக்கும் இயல்பாகவும் வசதியாகவும் இருக்கிறது என்பதைப் பகிர்ந்து கொள்ளுங்கள்.','விலங்குக் குறியீடுகள் இம்முறையில் ஓரளவு பொருந்துகின்றன. பாசத்தை எப்படிக் காட்டுவீர்கள், உங்கள் எல்லைகளையும் வசதியையும் எப்படித் தெரிவிப்பீர்கள் என்பதைப் பேசுங்கள்.','யோனியின் விலங்குக் குறியீட்டு ஒப்பீட்டில் இந்த இணைக்கு ஆதரவு குறைவு. இருவரும் உண்மையில் என்ன விரும்புகிறீர்கள் என்பதைக் கேட்டு, பாசம், தனிப்பட்ட எல்லைகள், சம்மதம் ஆகியவை பற்றித் தனியாகப் பேசுங்கள்.'],
    hi:['स्नेह और निकटता की इस कसौटी पर पशु प्रतीकों की जोड़ी अनुकूल है। साझा करें कि स्नेह जताने के कौन-से तरीके दोनों को सहज लगते हैं।','पशु प्रतीकों में इस मानक पर कुछ मेल है। बात करें कि आप स्नेह कैसे जताते हैं और सहजता तथा सीमाएँ कैसे बताते हैं।','योनि की तुलना में पशु प्रतीकों की इस जोड़ी को कम समर्थन मिलता है। स्नेह, निजी सीमाओं और सहजता पर अकेले में बात करें और एक-दूसरे की कही बातों को आधार बनाएँ।']
  },
  vedha:{
    en:['The stars meet this Vedha check, so this result supports the pairing under the specific obstruction rule. Discuss practical constraints that could still affect decisions together.','The Vedha result offers partial support for this star pair. Identify possible sources of friction in family plans and agree on how to address them early.','The Vedha check gives limited support to this star pair. Give family expectations, competing commitments and other practical obstacles a direct conversation.'],
    ta:['இந்த நட்சத்திர இணை வேதையின் தடைகளைப் பார்க்கும் குறிப்பிட்ட விதிக்குச் சாதகமாக உள்ளது. கூட்டு முடிவுகளுக்கு இடையூறாக வரக்கூடிய நடைமுறைக் கட்டுப்பாடுகளைப் பேசுங்கள்.','வேதை விதிப்படி இந்த நட்சத்திர இணைக்கு ஓரளவு ஆதரவு உள்ளது. குடும்பத் திட்டங்களில் எங்கு உரசல் வரலாம் என்பதைக் கண்டறிந்து எப்படிச் சமாளிப்பது என்று முன்பே பேசுங்கள்.','வேதை விதியில் இந்த நட்சத்திர இணைக்கு ஆதரவு குறைவு. குடும்ப எதிர்பார்ப்புகள், ஒரே நேரத்தில் வரும் பொறுப்புகள், பிற நடைமுறைத் தடைகள் ஆகியவற்றைப் பற்றி நேரடியாகப் பேசுங்கள்.'],
    hi:['इस विशेष वेध नियम पर नक्षत्र जोड़ी अनुकूल है। फिर भी साझा फैसलों में आने वाली व्यावहारिक सीमाओं पर बात करें।','वेध में इस जोड़ी को आंशिक समर्थन मिलता है। पारिवारिक योजनाओं में संभावित तनाव पहचानें और उसे जल्दी संभालने का तरीका तय करें।','वेध की कसौटी पर इस जोड़ी को कम समर्थन मिलता है। परिवार की अपेक्षाओं, टकराती ज़िम्मेदारियों और व्यावहारिक रुकावटों पर सीधे बात करें।']
  },
  rajju:{
    en:['The two Rajju groups pass this traditional check on the stability of a partnership. Consider which everyday commitments help both of you feel secure over time.','The comparison gives partial support on the Rajju stability measure. Discuss how you will sustain shared commitments through changes in work or family.','The Rajju groups give limited support under this traditional check. Use the result to discuss the commitments that matter to both of you and revisit how you will keep them when circumstances change.'],
    ta:['உறவின் நிலைத்தன்மையைப் பார்க்கும் இம்மரபுவழி விதியில் இருவரின் ரஜ்ஜுக் குழுக்களும் பொருந்துகின்றன. காலப்போக்கில் இருவருக்கும் உறுதியைத் தரும் அன்றாட ஏற்பாடுகள் எவை என்று யோசியுங்கள்.','ரஜ்ஜு பார்க்கும் நிலைத்தன்மைக்கு இந்த இணை ஓரளவு ஆதரவு தருகிறது. வேலை அல்லது குடும்பத்தில் மாற்றங்கள் வந்தாலும் பொது உறுதிகளை எப்படி நிறைவேற்றுவீர்கள் என்பதைப் பேசுங்கள்.','மரபுவழி ரஜ்ஜு சோதனையில் இந்தக் குழுக்களின் இணைக்கு ஆதரவு குறைவு. இருவருக்கும் முக்கியமான உறுதிகள் எவை, சூழல் மாறினால் அவற்றை எப்படி நிறைவேற்றுவது என்பதைப் பேசுங்கள்.'],
    hi:['साझेदारी की स्थिरता की इस पारंपरिक जाँच पर दोनों रज्जु समूह अनुकूल हैं। सोचें कि लंबे समय तक किन रोज़मर्रा की प्रतिबद्धताओं से दोनों को सुरक्षा महसूस होगी।','रज्जु की स्थिरता कसौटी पर आंशिक समर्थन मिलता है। काम या परिवार में बदलाव के बीच साझा प्रतिबद्धताएँ कैसे निभाएँगे, इस पर बात करें।','रज्जु की पारंपरिक कसौटी पर समर्थन कम है। दोनों की अहम प्रतिबद्धताओं और परिस्थितियाँ बदलने पर उन्हें निभाने के तरीकों पर चर्चा करें।']
  },
  rashi:{
    en:['This Moon-sign pairing scores favourably on Rasi’s measure of emotional and family rapport. Put it into practice by telling each other what helps you feel supported at home.','The Moon signs show mixed support on the Rasi criterion. Talk about how you each deal with feelings and how you want relatives involved in decisions.','This Moon-sign relationship gives limited support on the Rasi measure. Discuss your expectations about emotional support and how decisions involving relatives would be made.'],
    ta:['இந்த சந்திர ராசி இணை உணர்ச்சிப் புரிதலையும் குடும்ப ஒத்திசைவையும் பார்க்கும் ராசிப் பொருத்தத்தில் சாதகமாக உள்ளது. வீட்டில் எது உங்களுக்கு ஆதரவாக உணர வைக்கிறது என்பதை ஒருவருக்கொருவர் சொல்லுங்கள்.','ராசிப் பொருத்த விதியில் இந்த சந்திர ராசிகளுக்கு ஓரளவு ஆதரவு உள்ளது. உணர்ச்சிகளைச் சமாளிக்கும் வழிகள், குடும்பத்தினர் முடிவுகளில் எவ்வளவு பங்கேற்கலாம் என்பதைப் பேசுங்கள்.','ராசிப் பொருத்தத்தில் இந்த சந்திர ராசி இணைக்கு ஆதரவு குறைவு. உணர்ச்சிப்பூர்வமான ஆதரவு பற்றிய எதிர்பார்ப்புகளையும் உறவினர்கள் சம்பந்தப்பட்ட முடிவுகளை எடுக்கும் வழியையும் பேசுங்கள்.'],
    hi:['भावनात्मक और पारिवारिक तालमेल की राशि कसौटी पर चंद्र राशियों की यह जोड़ी अनुकूल है। एक-दूसरे को बताएँ कि घर में किस तरह का सहयोग अच्छा लगता है।','राशि की तुलना में कुछ समर्थन मिलता है। अपनी भावनाओं को सँभालने और रिश्तेदारों को फैसलों में शामिल करने की अपेक्षाओं पर बात करें।','राशि कसौटी पर इस जोड़ी को कम समर्थन मिलता है। भावनात्मक सहयोग और रिश्तेदारों से जुड़े निर्णय लेने के तरीकों पर बात करें।']
  },
  rasyadhipati:{
    en:['The Moon-sign rulers are a favourable pairing under this planetary-friendship rule. Notice where you make decisions easily together and how you can extend that approach to harder choices.','The rulers show mixed support on the friendship measure. Take time to explain how you each reached a view when your first choices differ.','The Moon-sign rulers give limited support under this friendship rule. When priorities differ, have each partner state what matters most before looking for a shared decision.'],
    ta:['சந்திர ராசி அதிபதிகளின் இணை கிரக நட்பு விதிக்குச் சாதகமாக உள்ளது. எந்த முடிவுகளை எளிதில் சேர்ந்து எடுக்கிறீர்கள் என்பதைப் பார்த்து, கடினமான முடிவுகளுக்கும் அந்த முறையைப் பயன்படுத்துங்கள்.','கிரக நட்பு விதியில் இருவரின் ராசி அதிபதிகளும் ஓரளவு ஒத்துவருகின்றன. முதல் கருத்துகள் வேறுபட்டால் அந்த முடிவுக்கு நீங்கள் எப்படி வந்தீர்கள் என்பதை ஒருவருக்கொருவர் விளக்க நேரம் கொடுங்கள்.','கிரக நட்பு விதிப்படி இந்தச் சந்திர ராசி அதிபதிகளின் இணைக்கு ஆதரவு குறைவு. முன்னுரிமைகள் வேறுபட்டால் பொது முடிவைத் தேடுவதற்கு முன் இருவரும் தங்களுக்கு முக்கியமானதைச் சொல்லுங்கள்.'],
    hi:['चंद्र राशि स्वामियों की यह जोड़ी ग्रह मैत्री के नियम पर अनुकूल है। जो फैसले आसानी से साथ लेते हैं, उसी तरीके को कठिन फैसलों पर आज़माएँ।','ग्रह मैत्री की कसौटी पर कुछ समर्थन है। पहली पसंद अलग होने पर समझाएँ कि आप अपनी राय तक कैसे पहुँचे।','राशि स्वामियों को ग्रह मैत्री के इस मानक पर कम समर्थन मिलता है। प्राथमिकताएँ अलग हों तो साझा फैसला लेने से पहले दोनों अपनी सबसे अहम बात बताएँ।']
  },
  vashya:{
    en:['This Moon-sign pairing is favourable on Vasya’s specific measure of mutual responsiveness. Discuss how you can keep listening to each other while leaving room for individual choices.','This Moon-sign pair is a partial match under Vasya. Agree on which choices you will make jointly and what you each prefer to decide independently.','Vasya’s distinct Moon-sign rule gives limited support to this pair. Talk through how you will share a say in joint decisions and respect individual boundaries.'],
    ta:['ஒருவரது கருத்துக்கு மற்றவர் அளிக்கும் இடத்தைப் பார்க்கும் வசிய விதியில் இந்த சந்திர ராசிகள் சாதகமாக உள்ளன. தனிப்பட்ட தேர்வுகளுக்கு இடம் கொடுத்தபடியே ஒருவரை ஒருவர் எப்படிக் கேட்பீர்கள் என்பதைப் பேசுங்கள்.','வசிய விதிப்படி இந்த சந்திர ராசிகள் ஓரளவு பொருந்துகின்றன. எவற்றைச் சேர்ந்து முடிவெடுப்பீர்கள், எவற்றைத் தனியாகத் தீர்மானிப்பீர்கள் என்பதை ஒப்புக்கொள்ளுங்கள்.','வசியத்தின் தனிப்பட்ட சந்திர ராசி விதியில் இந்த இணைக்கு ஆதரவு குறைவு. கூட்டு முடிவுகளில் இருவருக்கும் எப்படி சமமான குரல் இருக்கும், தனிப்பட்ட எல்லைகளை எப்படிக் காப்பீர்கள் என்பதைப் பேசுங்கள்.'],
    hi:['एक-दूसरे की बात पर प्रतिक्रिया देने की वश्य कसौटी पर चंद्र राशियों की जोड़ी अनुकूल है। निजी चुनावों की जगह रखते हुए एक-दूसरे को सुनने पर बात करें।','वश्य के नियम पर चंद्र राशियों की इस जोड़ी में कुछ मेल है। तय करें कि कौन-से फैसले साथ लेंगे और किन्हें निजी रखना चाहेंगे।','वश्य के अलग चंद्र राशि नियम पर इस जोड़ी को कम समर्थन मिलता है। साझा फैसलों में बराबर भागीदारी और निजी सीमाओं का सम्मान कैसे करेंगे, इस पर बात करें।']
  }
};

export function poruthamDescription(id,language) {
  const regional = regionalMatchingCopy[language];
  return regional ? [regional.factorTitles[id],...regionalFactorReadings[language][id].slice(0,2)] : poruthamFactors[id][language];
}

export function poruthamResult(factor, language) {
  const [groom,bride] = factor.values.map(value=>localPoruthamValue(value,language));
  const {obtained:points,maximum:max} = factor;
  const regional = regionalMatchingCopy[language];
  if (regional) {
    const focus = regionalFactorReadings[language][factor.id][2];
    return regional.resultIntro(groom,bride,points,max)+' '+regionalFactorOutcomes[language][factor.status](focus);
  }
  const intro = {
    en:`The groom’s value is ${groom} and the bride’s is ${bride}. This pairing receives ${points} of ${max} points.`,
    ta:`மணமகன்: ${groom}. மணமகள்: ${bride}. இந்த இணைக்கு ${max}-க்கு ${points} மதிப்பெண் கிடைத்துள்ளது.`,
    hi:`वर का मान ${groom} और वधू का मान ${bride} है। इस जोड़ी को ${max} में से ${points} अंक मिले हैं।`
  }[language];
  return `${intro} ${resultDetails[factor.id][language][{good:0,satisfactory:1,concern:2}[factor.status]]}`;
}
