import { registerReportBodyFonts, reportBodyFonts, writeReportText } from './report-body-fonts.mjs';
import PDFKit from 'pdfkit';
import { PDFDocument } from 'pdf-lib';
import { planetNames, signNames } from './kundli-timeline.mjs';
import { localPoruthamValue } from './porutham-report-copy.mjs';
import { regionalMatchingCopy } from './regional-matching-copy.mjs';
import { translateKundliProse } from './kundli-translation.mjs';
import {localizeReportTexts} from './vedic-report-editor.mjs';
import {annualTerm} from './annual-editorial-copy.mjs';

const headings = {
  'Basic Astrological Details':'அடிப்படை ஜோதிட விவரங்கள்',
  'Planetary Positions':'கிரக நிலைகள்',
  'Manglik Analysis':'செவ்வாய் தோஷ ஆய்வு',
  'Ashtakoot':'அஷ்டகூடப் பொருத்தம்',
  'Bhakut Dosha':'பகூட் தோஷம்',
  'Nadi Dosha':'நாடி தோஷம்',
  'Ashtakoot Analysis':'அஷ்டகூடப் பொருத்த விளக்கம்',
  'Dashakoot':'தசகூடப் பொருத்தம்',
  'Match Making Report':'திருமணப் பொருத்தச் சுருக்கம்',
  'Nav Pancham Yoga':'நவ பஞ்சம யோக அட்டவணை'
};
const names = {
  ...headings,...planetNames,...signNames,
  Uranus:'யுரேனஸ்',Neptune:'நெப்டியூன்',Pluto:'புளூட்டோ',
  'Basic Details':'பிறப்பு விவரங்கள்','Astrological Details':'ஜோதிட விவரங்கள்',
  'Date of birth':'பிறந்த தேதி','Time of birth':'பிறந்த நேரம்',Latitude:'அட்சரேகை',Longitude:'தீர்க்கரேகை',
  Timezone:'நேர மண்டலம்',Ayanamsa:'அயனாம்சம்',Ayanamsha:'அயனாம்சம்',Sunrise:'சூரிய உதயம்',Sunset:'சூரிய அஸ்தமனம்',
  Varna:'வர்ணம்',Vashya:'வசியம்',Vasya:'வசியம்',Yoni:'யோனி',Gan:'கணம்',Gana:'கணம்',Nadi:'நாடி',
  'Sign Lord':'ராசி அதிபதி',Nakshatra:'நட்சத்திரம்','Nakshatra Lord':'நட்சத்திர அதிபதி',Charan:'பாதம்',Tithi:'திதி',
  Tatva:'தத்துவம்','Name Alphabet':'பெயரின் தொடக்க ஒலிகள்',Paya:'பாயா',
  Brahmin:'பிராமண',Brahman:'பிராமண',Kshatriya:'க்ஷத்திரிய',Vaishya:'வைசிய',Shudra:'சூத்திர',Sudra:'சூத்திர',
  Quadruped:'நாற்கால்',Chatushpada:'நாற்கால்',Jalchar:'நீர்வாழ்',Manava:'மனித',Nara:'மனித',Manav:'மனித',
  Keet:'பூச்சி',Vanchar:'வனவாழ்',Vanachara:'வனவாழ்',
  Aadi:'ஆதி',Adi:'ஆதி',Madhya:'மத்திய',Ant:'அந்திய',Anta:'அந்திய',Antya:'அந்திய',
  Earth:'நிலம்',Earthy:'நிலம்',Water:'நீர்',Watery:'நீர்',Fire:'நெருப்பு',Fiery:'நெருப்பு',Air:'காற்று',Airy:'காற்று',Ether:'ஆகாயம்',
  Gold:'தங்கம்',Silver:'வெள்ளி',Copper:'செம்பு',Iron:'இரும்பு',
  Tara:'தாரை','Graha Maitri':'கிரக நட்பு',Bhakoota:'பகூட்',Bhakoot:'பகூட்',
  Janma:'ஜென்ம',Sampat:'சம்பத்',Vipat:'விபத்',Kshem:'க்ஷேம',Kshema:'க்ஷேம',Pratyak:'பிரத்யக்',
  Pratyari:'பிரத்யாரி',Sadhaka:'சாதக',Sadhak:'சாதக',Naidhana:'நைதன',Vadha:'வத',
  Mitra:'மைத்ர',Maitra:'மைத்ர',Atimaitra:'அதிமைத்ர',AtiMitra:'அதிமைத்ர',ParamMitra:'பரம மைத்ர',
  'Karmic Classification':'கர்ம வகைப்பாடு','Evolutionary Character':'இயல்பு வகை',Luck:'அதிர்ஷ்டம்',
  'Sexual Compatibility':'உடல் நெருக்கம்','Love and Affection':'அன்பும் பாசமும்',Temperament:'குணநிலை',
  'Emotional Bonding':'உணர்ச்சிப் பிணைப்பு','Health and Progeny':'நலனும் சந்ததியும்',
  Attributes:'பொருத்தம்',Description:'விளக்கம்',Result:'முடிவு',Received:'பெற்றது',Total:'மொத்தம்',
  Good:'நல்ல பொருத்தம்',Satisfactory:'மிதமான பொருத்தம்','Not Satisfactory':'கவனம் தேவை',
  Dina:'தினம்',Rashi:'ராசி',Rajju:'ரஜ்ஜு',Rasyadhipati:'ராசி அதிபதி',Vedha:'வேதை',Mahendra:'மகேந்திரம்',Streedargha:'ஸ்திரீ தீர்க்கம்',
  'Manglik':'செவ்வாய் தோஷம்','Is Recommended?':'மூல அறிக்கையின் முடிவு',
  'What is manglik dosha?':'செவ்வாய் தோஷம் என்றால் என்ன?', 'What is bhakut dosha?':'பகூட் தோஷம் என்றால் என்ன?',
  'What is nadi?':'நாடி என்றால் என்ன?', 'What is ashtakoot?':'அஷ்டகூடம் என்றால் என்ன?', 'What is Dashakoot?':'தசகூடம் என்றால் என்ன?',
  Yes:'ஆம்',No:'இல்லை',True:'ஆம்',False:'இல்லை',R:'வக்கிரம்',
  'Nadi dosha is present':'நாடி தோஷம் குறிப்பிடப்பட்டுள்ளது','Nadi dosha is not present':'நாடி தோஷம் குறிப்பிடப்படவில்லை',
  'Bhakoot dosha is present':'பகூட் தோஷம் குறிப்பிடப்பட்டுள்ளது','Bhakoot dosha is not present':'பகூட் தோஷம் குறிப்பிடப்படவில்லை',
  'Purva Ashada':'பூராடம்','Uttara Ashada':'உத்திராடம்','Purva Shadha':'பூராடம்','Uttara Shadha':'உத்திராடம்',
  'Produced by':'தயாரிப்பு','Personal Vedic astrology reports from Astrovaish.':'Astrovaish வழங்கும் தனிப்பட்ட வேத ஜோதிட அறிக்கைகள்.'
};
const verifiedProse = new Map([
  ['The strength of Manglik dosh is considered more significant when Mars is positioned in the ascendant, compared to when it is conjoined with the Moon in the ascendant. If, according to the Shastras (ancient texts), the Manglik dosh is nullified for both the boy and the girl, they are believed to be destined for a happy and harmonious married life.',
    'லக்னத்தில் செவ்வாய் தனித்து இருந்தால், அதே இடத்தில் சந்திரனுடன் சேர்ந்திருப்பதைவிட செவ்வாய் தோஷம் வலுவாகக் கருதப்படுகிறது. சாஸ்திர மரபின்படி இருவருக்கும் தோஷம் நீங்கியதாகக் கணிக்கப்பட்டால், திருமண வாழ்வில் இணக்கம் அமையும் என்று நம்பப்படுகிறது.']
]);
const words = new Map(Object.entries(names).map(([en,ta])=>[en.toLowerCase(),ta]));
const tamilText = /\p{Script=Tamil}/u;
const latin = /\p{Script=Latin}/u;
const contact = /^(?:https:\/\/astrovaish\.com\/?|contact@astrovaish\.com|Astrovaish)$/i;
const firstName = ['மணமகன்','மணமகள்'];
const dashaDate = /^\d{1,2}-\d{1,2}-\d{4}$/;
const breakBetween = /(?<=[.!?])\s+(?=[\p{L}\d])/u;
const dateNumbers = /\d+(?:[.,:/-]\d+)*/g;
const decodeError = 'The report could not read the matching appendix from the DivineAPI report.';
const translationError = 'Tamil translation could not complete the Kundli Matching appendix. Please try again.';
const footnote = 'இங்குள்ள பலன்களும் தோஷக் குறிப்புகளும் மரபுவழி ஜோதிட விளக்கங்கள். உடல்நலம், கருத்தரிப்பு அல்லது திருமணத்தின் முடிவை இவற்றால் தீர்மானிக்க முடியாது.';

const vowel = ['','ா','ி','ீ','ு','ூ','ெ','ே','ை','ொ','ோ','ௌ','்'];
const devanagari = Object.fromEntries([
  ...Array.from('अआइईउऊऋएऐओऔ').map((letter,i)=>[letter,['அ','ஆ','இ','ஈ','உ','ஊ','ரு','ஏ','ஐ','ஓ','ஔ'][i]]),
  ...Array.from('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळ').map((letter,i)=>
    [letter,Array.from('ககககஙசசஜஜஞடடடடணததததநபபபபமயரலவஶஷஸஹள')[i]]),
  ...Array.from('ाीिुूृेैोौ्ंः़ँॅॉऽॐ').map((letter,i)=>[letter,[vowel[1],vowel[3],vowel[2],vowel[4],vowel[5],'்ரு',vowel[7],vowel[8],vowel[10],vowel[11],vowel[12],'ம்','ஃ','','ம்','ெ','ொ','','ஓம்'][i]])
]);
const localSyllables = text=>[...text].map(letter=>devanagari[letter] ?? letter).join('');

function tamilTerm(text) {
  const value = text.trim();
  const translated = words.get(value.toLowerCase()) ?? localPoruthamValue(value,'ta');
  return localSyllables(translated);
}

function contentRows(page) {
  // Keep low-positioned dasha headings, including those above a page break.
  return page.filter(row=>!/(?:^|\s)PG\s*\|\s*\d+$/i.test(row.text.trim()));
}
const dataCells = row=>row.items.map(item=>item.text.trim()).filter(Boolean);
const normalized = text=>text.trim().replace(/\s+/g,' ');

function makeBlocks(pages, people, language) {
  const regional = regionalMatchingCopy[language];
  const text = language==='en'?{dasha:'Vimshottari Dasha schedule',dashaNote:'Each Mahadasha heading shows its start and end dates. The table below shows the Bhukti end boundaries.',dashaRange:(start,end)=>`${start} to ${end}`,detail:'Detail',planetColumns:['Planet','Motion','Sign','Degrees','Sign lord','Birth star','Star lord','House'],pairing:'Factor',description:'Description',result:'Result',received:'Received',total:'Total',pair:'Groom / Bride',personality:'Personality interpretation',about:'About the report',bio:'Personal Vedic astrology reports from Astrovaish.'}:regional?.appendix ?? {
    dasha:'விம்சோத்தரி தசா அட்டவணை',
    dashaNote:'ஒவ்வொரு மகாதசையின் தொடக்கமும் முடிவும் தலைப்பில் உள்ளன. கீழே அந்தர்தசைகளின் முடிவுத் தேதிகள் தரப்பட்டுள்ளன.',
    dashaRange:(start,end)=>`${start} முதல் ${end} வரை`,detail:'விவரம்',
    planetColumns:['கிரகம்','நிலை','ராசி','பாகை','ராசி அதிபதி','நட்சத்திரம்','நட்சத்திர அதிபதி','வீடு'],
    pairing:'பொருத்தம்',description:'விளக்கம்',result:'முடிவு',received:'பெற்றது',total:'மொத்தம்',pair:'மணமகன் / மணமகள்',
    personality:'குணநலன் விளக்கம்',about:'அறிக்கையைப் பற்றி',
    bio:'Astrovaish வழங்கும் தனிப்பட்ட வேத ஜோதிட அறிக்கை.'
  };
  const names = language==='en'?['Groom','Bride']:regional ? [regional.groom,regional.bride] : firstName;
  const regionalWords = new Map(Object.entries(regional?.terms ?? {}).map(([value,local])=>[value.toLowerCase(),local]));
  const term = source => {
    if(language==='en')return source.trim();
    if (!regional) return tamilTerm(source);
    const value = source.trim();
    const local = regionalWords.get(value.toLowerCase()) ?? localPoruthamValue(value,language);
    if (local!==value) return local;
    if (!/^[\p{Script=Devanagari}\s,]+$/u.test(value)) return value;
    const offset = language==='ml' ? 0x400 : 0x300;
    return value.replace(/[\u0905-\u090C\u090F-\u0910\u0913-\u0928\u092A-\u0939\u093E-\u0944\u0947-\u0948\u094B-\u094D\u0902-\u0903]/gu,
      character=>String.fromCodePoint(character.codePointAt(0)+offset));
  };
  const blocks=[];
  const heading = title=>blocks.push({heading:title});
  const subhead = title=>blocks.push({subhead:title});
  const table = (header,rows,widths)=>blocks.push({table:{header,rows,widths}});
  const replaceNames = text=>{
    for (const [i,{name}] of people.entries()) {
      const safe=name.trim().split(/\s+/).map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+');
      if(safe) text=text.replace(new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`,'giu'),names[i]);
    }
    return text;
  };
  function prose(value) {
    const text=replaceNames(normalized(value));
    if (!text) return;
    if (words.has(text.toLowerCase())) blocks.push({text:term(text)});
    else blocks.push({source:text});
  }
  function paragraphs(rows) {
    let text='', previous;
    const flush=()=>{if(text)prose(text);text='';};
    for (const row of rows) {
      const line=normalized(row.text);
      if (!line) continue;
      if ((previous!=null && previous-row.y>23) || /^\d+[.)]\s/.test(line)) flush();
      if (words.has(line.toLowerCase())) {
        flush();
        subhead(term(line));
      } else text=text ? `${text} ${line}` : line;
      previous=row.y;
    }
    flush();
  }
  function singleColumnRows(rows) {
    return rows.map(row=>({...row,text:dataCells(row).join(' ')}));
  }
  function columns(rows) {
    for (const right of [false,true]) {
      const column=rows.map(row=>({...row,text:row.items.filter(item=>(item.x>=300)===right).map(item=>item.text).join(' ')}))
        .filter(row=>row.text.trim());
      let group=[];
      const flush=()=>{if(group.length)paragraphs(group);group=[];};
      for(const row of column) {
        const line=normalized(row.text);
        const factor=line.match(/^(.+?)\s+-\s+(\d+(?:\.\d+)?\s*\/\s*\d+)$/);
        if(factor || words.has(line.toLowerCase())) {
          flush();
          subhead(factor ? `${term(factor[1])} · ${factor[2]}` : term(line));
        } else group.push(row);
      }
      flush();
    }
  }
  function dasha(rows) {
    if (!rows.length) return;
    // Each provider grid holds three periods. The last grid can start on one
    // page and continue on the next. Read its columns by x-position.
    const periodRows=rows.map(dataCells);
    const dates = periodRows.filter(cells=>cells.length===3&&cells.every(cell=>dashaDate.test(cell)));
    const periods = periodRows.filter(cells=>cells.length===3&&cells.every(cell=>Object.hasOwn(planetNames,cell)));
    const minor = periodRows.filter(cells=>cells.length===6 && cells.every((cell,i)=>i%2===0 ? Object.hasOwn(planetNames,cell) : dashaDate.test(cell)||/^[-–—]+$/.test(cell)));
    if (dates.length!==periods.length*2 || minor.length!==periods.length*9 || periodRows.length!==periods.length*12 || periods.length!==3) {
      throw new Error(decodeError);
    }
    for (let group=0;group<periods.length;group++) {
      const major=periods[group].map((planet,index)=>`${term(planet)} · ${text.dashaRange(dates[2*group][index],dates[2*group+1][index])}`);
      const children=minor.slice(group*9,group*9+9).map(cells=>[0,2,4].map(index=>`${term(cells[index])} · ${cells[index+1]}`));
      table(major,children);
    }
  }
  function doseResults(body,title) {
    const safe=title==='Nadi Dosha'?'Nadi matching traditionally concerns the couple’s wellbeing and family continuity. The birth-star categories and the stated result are part of an astrological compatibility method, not a test of biological fertility. Keep the result in the context of both complete charts. Talk about wellbeing, expectations about children and family planning together; seek qualified care for personal health or concerns about conceiving. A matching score cannot establish a medical condition or someone’s ability to conceive.':title==='Manglik Analysis'?'Mangal matching traditionally considers how the placement of Mars may relate to drive, conflict and the way responsibilities are shared. The stated finding should be reviewed with the complete charts and any cancellation conditions. It does not predict illness or decide whether a marriage will succeed. Discuss communication, boundaries and the support each person expects.':'Bhakut matching considers the relationship between the two birth Moon signs. The pair’s stated result is one traditional compatibility consideration. Read it with the other factors and the couple’s circumstances, rather than treating it as a prediction of hardship. Shared values, family plans and how disagreements are handled remain useful conversations.';
    const flags = body.find(row=>/^yes\s+(?:yes|no)$|^no\s+(?:yes|no)$/i.test(normalized(row.text)));
    if (title==='Manglik Analysis' && flags) {
      blocks.push({source:safe,edited:true});
      table(names,[dataCells(flags).map(term)]);

      return;
    }
    const status = body.find(row=>/dosha is (?:not )?present$/i.test(row.text.trim()));
    if (status) {
      const values=body[body.indexOf(status)-1];
      const labels=body[body.indexOf(status)-2];
      if(dataCells(values).length===2&&dataCells(labels).length===2) {
        blocks.push({source:safe,edited:true});
        table(names,[dataCells(values).map(term)]);
        subhead(term(status.text));

        return;
      }
    }
    blocks.push({source:safe,edited:true});
    if(status)subhead(term(status.text));
  }
  let dashaRows=[], dashaPerson=0, planetPerson=0, personalityPerson=0;
  for (const page of pages.map(contentRows)) {
    if(!page.length) continue;
    const title=normalized(page[0].text);
    const body=page.slice(1);
    if (/Vimshottari Dasha$/i.test(title)) {
      dasha(dashaRows);
      dashaRows=body;
      heading(`${names[dashaPerson++]} · ${text.dasha}`);
      blocks.push({text:text.dashaNote});
      continue;
    }
    if (dashaDate.test(dataCells(page[0])[0])&&dashaRows.length) {
      dashaRows.push(...page);
      continue;
    }
    dasha(dashaRows);
    dashaRows=[];
    if (title==='Basic Astrological Details') {
      heading(term(title));
      for(const section of ['Basic Details','Astrological Details']) {
        const index=body.findIndex(row=>row.text.trim()===section);
        const next=body.findIndex((row,i)=>i>index&&row.items.length===1);
        const data=body.slice(index+1,next<0?undefined:next).map(dataCells);
        if(index<0||!data.length||data.some(cells=>cells.length!==3))throw new Error(decodeError);
        subhead(term(section));
        table([text.detail,...names],data.map(([groom,label,bride])=>[term(label),term(groom),term(bride)]),[.31,.345,.345]);
      }
    } else if (title==='Planetary Positions') {
      heading(`${names[planetPerson++]} · ${term(title)}`);
      const rows=body.map(dataCells).filter(cells=>/^(?:--|R)$/.test(cells[1]??'')&&/^\d{1,2}:\d{1,2}:\d{1,2}$/.test(cells[3]??''));
      if(!rows.length) {
        paragraphs(singleColumnRows(body));
        continue;
      }
      if(rows.some(cells=>cells.length!==8)) throw new Error(decodeError);
      table(text.planetColumns,
        rows.filter(cells=>!['Uranus','Neptune','Pluto'].includes(cells[0])).map(cells=>cells.map(term)),[.13,.105,.12,.10,.125,.155,.20,.065]);
    } else if (['Ashtakoot','Dashakoot'].includes(title) && body.some(row=>/^Attributes\b/i.test(row.text))) {
      heading(term(title));
      const isEight=title==='Ashtakoot';
      const source=body.map(dataCells);
      const rows=source.filter(cells=>cells.length===6 && /^\d+(?:\.\d+)?$/.test(cells[4]) && /^\d+$/.test(cells[5]));
      const totals=source.find(cells=>cells[0]==='Total'&&cells.length===3);
      if(rows.length!==(isEight?8:10)||!totals)throw new Error(decodeError);
      const header=[text.pairing,...(isEight?[text.description]:[]),...names,...(isEight?[]:[text.result]),text.received,text.total];
      table(header,[...rows.map(cells=>cells.map(term)),[text.total,'','','',...totals.slice(1)]],[.14,.22,.18,.22,.12,.12]);
    } else if (title==='Nav Pancham Yoga') {
      heading(term(title));
      const rows=body.map(dataCells);
      const [labels,...values]=rows;
      if(labels?.length!==14||values.length!==13||values.some(row=>row.length!==14))throw new Error(decodeError);
      // Two tables give the long Tamil planet labels adequate width.
      const indices=labels.map((label,i)=>i).filter(i=>i>0&&!['Uranus','Neptune','Pluto'].includes(labels[i]));
      const keep=values.filter(row=>!['Uranus','Neptune','Pluto'].includes(row[0]));
      for(let first=0;first<indices.length;first+=6){const selected=indices.slice(first,first+6);table([text.pair,...selected.map(i=>term(labels[i]))],keep.map(row=>[term(row[0]),...selected.map(i=>row[i])]));}
    } else if (['Ashtakoot Analysis','Match Making Report'].includes(title)) {
      heading(term(title));
      columns(body);
    } else if (['Manglik Analysis','Bhakut Dosha','Nadi Dosha'].includes(title)) {
      heading(term(title));
      doseResults(body,title);
    } else if (/Personality Report$/i.test(title)) {
      heading(`${names[personalityPerson++]} · ${text.personality}`);
      paragraphs(singleColumnRows(body));
    } else if (body.some(row=>row.text.trim()==='Produced by') || title==='Produced by') {
      heading(text.about);
      blocks.push({text:text.bio});
      for (const row of body) {
        const value = row.text.trim();
        if (/^(?:https:\/\/astrovaish\.com\/?|contact@astrovaish\.com|\+\d{8,15})$/i.test(value)) blocks.push({text:value});
      }
    } else {
      const translated=headings[title] && term(title);
      if (translated) heading(translated);
      else {
        blocks.push({source:replaceNames(title),section:true});
      }
      paragraphs(singleColumnRows(body));
    }
  }
  dasha(dashaRows);
  return blocks;
}

function splitProse(text,limit=1700) {
  if (text.length<=limit) return [text];
  const parts=[];
  let current='';
  for(const sentence of text.split(breakBetween)) {
    if(sentence.length>limit) throw new Error('The report contains a passage that is too long to translate.');
    if(current.length+sentence.length>limit-1) {parts.push(current);current='';}
    current=current ? `${current} ${sentence}` : sentence;
  }
  if(current) parts.push(current);
  return parts;
}

async function fillTranslations(blocks, options) {
  const cache=new Map();
  async function translate(source) {
    const verified=verifiedProse.get(source);
    if (verified) return verified;
    const output = await translateKundliProse(source,options);
    const inputNumbers=source.match(dateNumbers)??[];
    const outputNumbers=output.match(dateNumbers)??[];
    // Tables already preserve the original values exactly. Preserve the prose
    // values as digits too whenever the translator rephrases them as words.
    const missing=inputNumbers.filter(value=>!outputNumbers.includes(value));
    const unexpected=outputNumbers.filter(value=>!inputNumbers.includes(value));
    const sentences=output.split(/[.!?]\s+/u).map(normalized).filter(Boolean);
    const counts=new Map();
    for (const sentence of sentences) counts.set(sentence,(counts.get(sentence)??0)+1);
    if (!tamilText.test(output) || latin.test(output) || unexpected.length ||
        output.length>Math.max(260,source.length*2.5) || [...counts.values()].some(count=>count>=3)) {
      throw new Error(translationError);
    }
    return missing.length ? `${output}\nமூல அறிக்கையில் குறிப்பிடப்பட்ட எண்கள்: ${[...new Set(missing)].join(', ')}.` : output;
  }
  for (const block of blocks) {
    options.signal?.throwIfAborted();
    if (block.table) {
      const cells=block.table.rows.flat();
      for (const cell of cells) {
        if (!latin.test(cell)||contact.test(cell)||cache.has(cell))continue;
        cache.set(cell,await translate(cell));
      }
      block.table.rows=block.table.rows.map(row=>row.map(value=>cache.get(value)??value));
    } else if (block.source) {
      const parts=splitProse(block.source);
      const translated=[];
      for (const part of parts) {
        if(!cache.has(part)) cache.set(part,await translate(part));
        translated.push(cache.get(part));
      }
      block[block.section?'heading':'text']=translated.join(' ');
    }
  }
}

async function fillRegionalTranslations(blocks,options,regional) {
  const nativeScript = options.language==='ml' ? /\p{Script=Malayalam}/u : /\p{Script=Telugu}/u;
  const needsTranslation = value => /[A-Za-z\p{Script=Devanagari}]/u.test(value) &&
    !contact.test(value) && !/^(?:\+\d+[\d -]+|UTC[+−-]?[\d: ]*)$/.test(value);
  const phrases = new Set();
  for (const block of blocks) {
    if (block.table) {
      for (const cell of block.table.rows.flat()) if (needsTranslation(cell)) phrases.add(cell);
    } else if (block.source) {
      for (const part of splitProse(block.source,880)) phrases.add(part);
    } else if (block.subhead && needsTranslation(block.subhead)) phrases.add(block.subhead);
  }
  const queue = [...phrases];
  const translations = new Map();
  const controller = new AbortController();
  const signal = options.signal ? AbortSignal.any([options.signal,controller.signal]) : controller.signal;
  const translation = {...options,signal};
  let next=0;
  async function worker() {
    while (next<queue.length) {
      signal.throwIfAborted();
      const source = queue[next++];
      const inputNumbers = source.match(dateNumbers) ?? [];
      const valid = output => nativeScript.test(output) && !/[A-Za-z\p{Script=Devanagari}]/u.test(output) &&
        output.length<=Math.max(260,source.length*2.5) &&
        (output.match(dateNumbers) ?? []).every(value=>inputNumbers.includes(value));
      let output = await translateKundliProse(source,translation);
      if (!valid(output)) output = await translateKundliProse(source,{...translation,native:true});
      if (!valid(output)) throw new Error(regional.appendix.unverified);
      const missing = [...new Set(inputNumbers.filter(value=>!output.includes(value)))];
      translations.set(source,missing.length ? `${output} (${regional.appendix.numbers}: ${missing.join(', ')})` : output);
    }
  }
  try {
    await Promise.all(Array.from({length:4},worker));
  } catch (error) {
    controller.abort(error);
    throw error;
  }
  for (const block of blocks) {
    if (block.table) block.table.rows = block.table.rows.map(row=>row.map(value=>translations.get(value) ?? value));
    else if (block.source) block[block.section?'heading':'text'] = splitProse(block.source,880).map(part=>translations.get(part)).join(' ');
    else if (block.subhead) block.subhead = translations.get(block.subhead) ?? block.subhead;
  }
}

export async function matchingSupportingPages(pages,people,options) {
  const language = options.language ?? 'ta';
  const regional = regionalMatchingCopy[language];
  const blocks=makeBlocks(pages,people,'en');
  if(!blocks.length)throw new Error(decodeError);
  const unsafe=/\b(?:Uranus|Neptune|Pluto|Chiron|Lilith|infertil\w*|fertil\w*|progeny|childbirth|disease|illness|surg\w*|death|longevity|lifespan|health complications?|short life|destined|definitely)\b/iu;
  const clean=value=>value.split(/(?<=[.!?])\s+(?=[A-Z])/u).filter(sentence=>!unsafe.test(sentence)).join(' ').trim();
  for(const block of blocks){if(block.edited)continue;if(block.source&&!block.section)block.source=clean(block.source);if(block.text)block.text=clean(block.text);}
  const fields=[];for(const block of blocks){for(const key of ['heading','subhead','text','source'])if(block[key])fields.push([block,key,block[key]]);if(block.table){for(const row of[block.table.header,...block.table.rows])for(let i=0;i<row.length;i++)fields.push([row,i,row[i]]);}}
  if(language!=='en'){const unknown=[];for(const field of fields){const value=field[2];if(!/\p{Letter}/u.test(value)||contact.test(value)||/^\+\d/u.test(value))continue;let known=annualTerm(value,language);if(known===value)known=localPoruthamValue(value,language);if(known===value){const combined=value.replace(/\b(?:Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu|Ascendant|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\b/g,term=>annualTerm(term,language)).replace(/\bto\b/g,'–');if(!/[A-Za-z]/.test(combined))known=combined;}if(known!==value)field[0][field[1]]=known;else unknown.push(field);}
   const translated=await localizeReportTexts(unknown.map(f=>f[2]),language,{env:{...(options.env??process.env),SARVAM_API_KEY:options.key},request:options.fetchImpl,signal:options.signal});unknown.forEach((f,i)=>f[0][f[1]]=translated[i]);}
  for(const block of blocks)if(block.source)block[block.section?'heading':'text']=block.source;
  const doc=new PDFKit({size:'A4',margin:48,autoFirstPage:false});
  const chunks=[];
  const result=new Promise((resolve,reject)=>{
    doc.on('data',chunk=>chunks.push(chunk));
    doc.once('end',()=>resolve(Buffer.concat(chunks)));
    doc.once('error',reject);
  });
  registerReportBodyFonts(doc);
  const margin=48, width=499, end=785;
  const script = language==='ml' ? /\p{Script=Malayalam}/u : language==='te' ? /\p{Script=Telugu}/u : language==='hi'?/\p{Script=Devanagari}/u:tamilText;
  const leading = (size,gap)=>language==='te' ? gap-size*.4 : gap;
  const face=(text,size,color='#283c40')=>doc.font(script.test(text)?reportBodyFonts[language]:reportBodyFonts.en).fontSize(size).fillColor(color);
  function page() {
    doc.addPage();
    face('ASTROVAISH',10,'#93632d').text('ASTROVAISH',margin,42,{width});
    doc.moveTo(margin,65).lineTo(margin+width,65).strokeColor('#d9cebb').stroke();
    doc.y=82;
  }
  function write(text,size=11,color) {
    face(text,size,color);
    if(doc.y+Math.min(doc.heightOfString(text,{width,lineGap:leading(size,4)}),80)>end)page();
    face(text,size,color);
    writeReportText(doc,text,margin,doc.y,{width,lineGap:leading(size,4)});
    doc.y+=9;
  }
  function writeTable({header,rows,widths}) {
    const columns=widths?.map(value=>width*value) ?? header.map(()=>width/header.length);
    const xs=columns.map((_,index)=>margin+columns.slice(0,index).reduce((sum,value)=>sum+value,0));
    const measure=cells=>Math.max(...cells.map((value,index)=>face(value,9).heightOfString(value,{width:columns[index]-10,lineGap:leading(9,2)})))+(regional ? 7 : 10);
    const draw=(cells,headerRow)=>{
      const y=doc.y, height=measure(cells);
      doc.rect(margin,y,width,height).fill(headerRow?'#eaf1ed':'#f8f5ef');
      cells.forEach((value,index)=>{
        face(value,9);
        writeReportText(doc,value,xs[index]+5,y+4,{width:columns[index]-10,lineGap:leading(9,2)});
      });
      doc.y=y+height+1;
    };
    if (doc.y+measure(header)+measure(rows[0])>end) page();
    draw(header,true);
    for(const row of rows) {
      if(doc.y+measure(row)>end) {page();draw(header,true);}
      draw(row,false);
    }
    doc.y+=12;
  }
  page();
  const intro=await localizeReportTexts(['Supporting Vedic calculations','These are traditional astrological interpretations, not guarantees about health, fertility or the outcome of a marriage.'],language,{env:{...process.env,SARVAM_API_KEY:options.key},request:options.fetchImpl,signal:options.signal});
  write(intro[0],23,'#694516');write(intro[1]);
  let currentHeading;
  for (const [index,block] of blocks.entries()) {
    options.signal?.throwIfAborted();
    if (block.table) writeTable(block.table);
    else if (block.heading) {
      if (regional) {
        if (block.heading===currentHeading) continue;
        currentHeading = block.heading;
        if (doc.y+145>end) page();
        else if (index) doc.y+=12;
      } else if (index>0 && doc.y>110) page();
      write(block.heading,index===0?17:21,'#694516');
    } else if (block.subhead) {
      if(doc.y+75>end)page();
      write(block.subhead,14,'#93632d');
    } else if (block.text) write(block.text);
  }
  doc.end();
  return PDFDocument.load(await result);
}
