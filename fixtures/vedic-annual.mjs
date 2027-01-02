import PDFKit from 'pdfkit';

export function annualFixtureSnapshots(){
  const names=['Sun','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
  const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  return Array.from({length:12},(_,month)=>({month,at:`2027-${String(month+1).padStart(2,'0')}-15T12:00:00+05:30`,
    rows:names.map((name,i)=>({name,sign:signs[(month+i)%12],fullDegree:((month+i)%12)*30+4,isRetro:false}))}));
}

export function annualFixtureDasha({birth}) {
  return {date:`${birth.year}-${birth.month}-${birth.day}`,time:`${birth.hour}:${birth.min}:00`,maha_dasha:{
    Jupiter:{antar_dasha:{
      Moon:{start_time:'2025-09-30',end_time:'2027-01-30'},
      Mars:{start_time:'2027-01-30',end_time:'2028-01-05'}
    }}
  }};
}

export const annualFixtureForecast = 'A complete source paragraph describes this period and explains the planetary cycle for the fictional profile. It includes sufficient detail for the report to preserve the full reading across line breaks and page boundaries. The example continues with a second sentence about routines, responsibilities and decisions. Every word belongs to the source fixture and must remain available in the generated PDF. This final sentence helps detect a truncated forecast during extraction or rendering.';

export async function annualFixturePdf(profile,{karana='Vishti'}={}) {
  const doc=new PDFKit({size:'A4',margin:45});
  const parts=[];
  const complete=new Promise(resolve=>doc.once('end',()=>resolve(Buffer.concat(parts))));
  doc.on('data',part=>parts.push(part));
  function page(title) {doc.addPage();doc.font('Helvetica').fontSize(14).text(title,45,45);}
  function row(text) {doc.font('Helvetica').fontSize(11).text(text,45,doc.y+10,{width:500});}
  doc.font('Helvetica').fontSize(20).text(profile.name,45,45);
  page('Basic Astrological Details');
  const {day,month,year,hour,min}=profile.birth;
  row(`Date of birth ${day}/${month}/${year}`);
  row(`Time of birth ${hour}:${String(min).padStart(2,'0')}`);
  row('Panchang Details');
  for(const text of ['Tithi Krishna Chaturdashi','Yog Sukarma','Nakshatra Krittika',karana ? 'Karan '+karana : 'Karan','Sign Taurus','Sign Lord Venus','Charan 4','Ascendant Aries','Ascendant Lord Mars'])row(text);
  page('Planetary Positions');
  for(const name of ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu'])row(`${name} -- Taurus 7:16:13 Venus Krittika Sun 2`);
  page('Ascendant Report');
  row('If you have Aries ascendant, this fixture supplies a complete source reading.');
  row(annualFixtureForecast);
  page('Sadhesati Life Analysis');
  row('Taurus Aries false RISING_START 03/06/2027 Sadhesati Rise Phase starting.');
  row('Taurus Aries true RISING_END 20/10/2027 Sadhesati Rise Phase ending.');
  page('Kalsarpa Dosha');row('What is Kalsarpa dosha?');row('This explains the source calculation.');
  row('Presence Of Kalsarpa Dosha In Your Horoscope');row('is Kalsarpa present? NO');
  page('Manglik Analysis');row('What is manglik dosha?');row('This explains the source calculation.');
  row('Presence Of Manglik dosha In Your Horoscope');row('Manglik YES');
  page('Manglik Analysis');row('Remedies Of Manglik Dosha');row('1 Visit Hanuman Temple on Tuesday and recite Hanuman Chalisa.');
  page('2027');row('January 2027 - December 2027');row('Career');row(annualFixtureForecast);
  for(const title of ['Finance','Relationships','Health']){page(title);row(annualFixtureForecast);}
  page('2028');row('January 2028');
  doc.end();
  return complete;
}
