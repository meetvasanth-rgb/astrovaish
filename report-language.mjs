const tamilWord=/\p{Script=Tamil}[\p{Script=Tamil}\p{M}]*/gu;
const pronouns=[
  [/^உன்னுடைய/u,'உங்களுடைய'],[/^உன்னிட/u,'உங்களிட'],[/^உனக்க/u,'உங்களுக்க'],
  [/^உன்னை/u,'உங்களை'],[/^உன்னால்/u,'உங்களால்'],[/^உன்னுட/u,'உங்களுட'],
  [/^உன்னோடு/u,'உங்களோடு'],[/^உனத/u,'உங்களத'],[/^நீய/u,'நீங்கள'],[/^நீதான்/u,'நீங்கள்தான்']
];
const verbs={
  இருப்பாய்:'இருப்பீர்கள்',செய்வாய்:'செய்வீர்கள்',பெறுவாய்:'பெறுவீர்கள்',அடைவாய்:'அடைவீர்கள்',
  கொண்டிருப்பாய்:'கொண்டிருப்பீர்கள்',ஏற்படுத்துவாய்:'ஏற்படுத்துவீர்கள்',
  காண்பாய்:'காண்பீர்கள்',செல்வாய்:'செல்வீர்கள்',விரும்புவாய்:'விரும்புவீர்கள்',அனுபவிப்பாய்:'அனுபவிப்பீர்கள்',
  எதிர்கொள்வாய்:'எதிர்கொள்வீர்கள்',சமாளிப்பாய்:'சமாளிப்பீர்கள்',முயல்வாய்:'முயல்வீர்கள்',
  முன்னேறுவாய்:'முன்னேறுவீர்கள்',வளர்வாய்:'வளர்வீர்கள்',கவனிப்பாய்:'கவனிப்பீர்கள்',உணர்வாய்:'உணர்வீர்கள்',
  இருந்தாய்:'இருந்தீர்கள்',செய்தாய்:'செய்தீர்கள்',அடைந்தாய்:'அடைந்தீர்கள்',பெற்றாய்:'பெற்றீர்கள்',
  கண்டாய்:'கண்டீர்கள்',சென்றாய்:'சென்றீர்கள்',வந்தாய்:'வந்தீர்கள்',அறிந்தாய்:'அறிந்தீர்கள்',
  சொன்னாய்:'சொன்னீர்கள்',முயன்றாய்:'முயன்றீர்கள்',செய்:'செய்யுங்கள்',கவனி:'கவனியுங்கள்',
  பராமரி:'பராமரியுங்கள்',நினை:'நினையுங்கள்',நம்பு:'நம்புங்கள்',கேள்:'கேளுங்கள்',
  பேசு:'பேசுங்கள்',பயன்படுத்து:'பயன்படுத்துங்கள்',சிந்தி:'சிந்தியுங்கள்'
};

export function respectfulTamil(text) {
  return text.normalize('NFC').replace(tamilWord,(word,offset,whole)=>{
    if (word==='நீ') return 'நீங்கள்';
    if (word==='உன்') return 'உங்கள்';
    for (const [pattern,replacement] of pronouns) if (pattern.test(word)) return word.replace(pattern,replacement);
    if (word.endsWith('கிறாய்')) return word.replace(/கிறாய்$/u,'கிறீர்கள்');
    if (word.endsWith('கின்றாய்')) return word.replace(/கின்றாய்$/u,'கின்றீர்கள்');
    if (word.endsWith('கொள்')) return word.replace(/கொள்$/u,'கொள்ளுங்கள்');
    if (word==='இரு' && /^\s*(?:[.!?]|$)/u.test(whole.slice(offset+word.length))) return 'இருங்கள்';
    return verbs[word] ?? word;
  });
}

export function usableReportTranslation(source,translated) {
  if (!translated.trim() || translated.length<source.length*.25 || translated.length>Math.max(600,source.length*4.5)) return false;
  const words=translated.normalize('NFC').split(/\s+/u).filter(Boolean);
  const phrases=new Map();
  for (let index=0;index+8<=words.length;index++) {
    const phrase=words.slice(index,index+8).join(' ');
    const count=(phrases.get(phrase) ?? 0)+1;
    phrases.set(phrase,count);
    if (count>=5 && count*8>words.length*.3) return false;
  }
  return true;
}
