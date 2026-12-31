// Sources document the deity/shrine and location, not promises of an outcome.
// The Dwarka temple's own community describes its Navagraha shrine:
// https://groups.google.com/g/srmdwarka
// https://dwarkaparichay.com/blog/special-programmes-at-sri-ram-mandir/
const languages=['en','ta','hi','ml','te'];
const catalog={
  Sun:{id:'katarmal',url:'https://almora.nic.in/tourist-place/katarmal-sun-temple/',names:[
    'Katarmal Sun Temple, Almora, Uttarakhand','கடார்மல் சூரியக் கோயில், அல்மோரா, உத்தராகண்ட்','कटारमल सूर्य मंदिर, अल्मोड़ा, उत्तराखंड','കടാർമൽ സൂര്യക്ഷേത്രം, അൽമോറ, ഉത്തരാഖണ്ഡ്','కటార్మల్ సూర్య ఆలయం, అల్మోరా, ఉత్తరాఖండ్']},
  Jupiter:{id:'brihaspateeshwar',url:'https://varanasitemples.in/category/shiva-temples/other-shiva-temples-a-d/brihaspateeshwar/',names:[
    'Brihaspateeshwar Temple, Scindia Ghat, Varanasi, Uttar Pradesh','பிருஹஸ்பதீஸ்வரர் கோயில், சிந்தியா படித்துறை, வாரணாசி, உத்தரப் பிரதேசம்','बृहस्पतीश्वर मंदिर, सिंधिया घाट, वाराणसी, उत्तर प्रदेश','ബൃഹസ്പതീശ്വർ ക്ഷേത്രം, സിന്ധ്യ ഘട്ട്, വാരാണസി, ഉത്തർപ്രദേശ്','బృహస్పతీశ్వర ఆలయం, సింధియా ఘాట్, వారణాసి, ఉత్తరప్రదేశ్']},
  Saturn:{id:'kokilavan',url:'https://mathuravrindavantourism.co.in/kokilavan-dham-shani-temple-mathura',names:[
    'Kokilavan Shani Dev Temple, Kosi Kalan, Mathura, Uttar Pradesh','கோகிலாவன் சனி தேவ் கோயில், கோசி கலான், மதுரா, உத்தரப் பிரதேசம்','कोकिलावन शनि देव मंदिर, कोसी कलां, मथुरा, उत्तर प्रदेश','കോകിലാവൻ ശനിദേവ് ക്ഷേത്രം, കോസി കലാൻ, മഥുര, ഉത്തർപ്രദേശ്','కోకిలావన్ శని దేవ్ ఆలయం, కోసి కలాన్, మథుర, ఉత్తరప్రదేశ్']},
  Navagraha:{id:'dwarka-navagraha',url:'https://groups.google.com/g/srmdwarka',names:[
    'Navagraha shrine, Sri Ram Mandir, Sector 7, Dwarka, New Delhi','நவக்கிரக சன்னதி, ஸ்ரீ ராமர் கோயில், செக்டர் 7, துவாரகா, புது டெல்லி','नवग्रह सन्निधि, श्री राम मंदिर, सेक्टर 7, द्वारका, नई दिल्ली','നവഗ്രഹ സന്നിധി, ശ്രീരാമ മന്ദിർ, സെക്ടർ 7, ദ്വാരക, ന്യൂഡൽഹി','నవగ్రహ సన్నిధి, శ్రీరామ మందిరం, సెక్టార్ 7, ద్వారక, న్యూఢిల్లీ']}
};
export function annualNorthTemple(planet,language){
  const index=languages.indexOf(language);
  if(index<0||!['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'].includes(planet))throw new Error('The report temple suggestion could not be verified.');
  const item=catalog[planet]??catalog.Navagraha;
  return {id:item.id,title:item.names[index],url:item.url};
}
export const annualTempleRegionNote={
  north:['Temple suggestions follow your selected North Indian chart layout.','நீங்கள் தேர்ந்தெடுத்த வட இந்திய ஜாதக வடிவத்திற்கேற்ப வட இந்தியக் கோயில்கள் வழங்கப்பட்டுள்ளன.','आपकी चुनी हुई उत्तर भारतीय कुंडली शैली के अनुसार उत्तर भारत के मंदिर सुझाए गए हैं।','നിങ്ങൾ തിരഞ്ഞെടുത്ത ഉത്തരേന്ത്യൻ ജാതകശൈലി അനുസരിച്ച് ഉത്തരേന്ത്യയിലെ ക്ഷേത്രങ്ങളാണ് നൽകിയിരിക്കുന്നത്.','మీరు ఎంచుకున్న ఉత్తర భారత చక్ర శైలికి అనుగుణంగా ఉత్తర భారత ఆలయాలను సూచించాం.'],
  south:['Temple suggestions follow your selected South Indian chart layout.','நீங்கள் தேர்ந்தெடுத்த தென்னிந்திய ஜாதக வடிவத்திற்கேற்ப தென்னிந்தியக் கோயில்கள் வழங்கப்பட்டுள்ளன.','आपकी चुनी हुई दक्षिण भारतीय कुंडली शैली के अनुसार दक्षिण भारत के मंदिर सुझाए गए हैं।','നിങ്ങൾ തിരഞ്ഞെടുത്ത ദക്ഷിണേന്ത്യൻ ജാതകശൈലി അനുസരിച്ച് ദക്ഷിണേന്ത്യയിലെ ക്ഷേത്രങ്ങളാണ് നൽകിയിരിക്കുന്നത്.','మీరు ఎంచుకున్న దక్షిణ భారత చక్ర శైలికి అనుగుణంగా దక్షిణ భారత ఆలయాలను సూచించాం.']
};
