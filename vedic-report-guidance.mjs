import {prokeralaGet,prokeralaBirthParams} from './prokerala.mjs';
import {assessTempleChart,weeklyTempleVisit} from './temple-guidance.mjs';
import {gemstoneReply} from './gemstone-guidance.mjs';
const signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const lords=['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const classic=new Set([...lords,'Rahu','Ketu']);
// Forward sign counting with classical sign lords. If the provisional pada is
// the reference sign or its seventh, take the tenth sign from that provisional sign.
export function reportJaiminiFacts(chart){
 const asc=signs.indexOf(chart.ascendant);if(asc<0)throw new Error('The report chart could not be verified.');
 return [[1,'Arudha Lagna (AL)'],[7,'Darapada (A7)'],[12,'Upapada Lagna (UL)']].map(([house,label])=>{
  const reference=(asc+house-1)%12,lord=lords[reference],planet=chart.rows.find(p=>p.name===lord),position=signs.indexOf(planet?.sign);
  if(position<0)throw new Error('The report could not verify the Arudha ruler.');
  const provisional=(2*position-reference+24)%12,exception=provisional===reference||provisional===(reference+6)%12;
  return{label,reference:signs[reference],lord,lordSign:signs[position],sign:signs[(provisional+(exception?9:0))%12],exception};
 });
}
export function verifiedReportPeriods(data,now=Date.now()){
 const original=data?.data?.dasha_periods??data?.dasha_periods;
 if(!Array.isArray(original)||!original.length)throw new Error('The report could not verify its Dasha dates.');
 const stamp=value=>{const ms=Date.parse(value);if(!Number.isFinite(ms))throw new Error('Invalid Dasha boundary');return ms;};
 const status=(start,end)=>end<=now?'Completed':start<=now?'Current':'Upcoming';
 const major=original.map(row=>{const start=stamp(row.start),end=stamp(row.end);if(!classic.has(row.name)||start>=end)throw new Error('Invalid Mahadasha');
  const minors=(row.antardasha??[]).map(p=>{const a=stamp(p.start),b=stamp(p.end);if(!classic.has(p.name)||!(start<=a&&a<b&&b<=end+1000))throw new Error('Invalid Bhukti');return{major:row.name,minor:p.name,start:a,end:b,status:status(a,b)};});
  if(!minors.length||minors.some((p,i)=>i>0&&Math.abs(p.start-minors[i-1].end)>1000))throw new Error('Incomplete Bhukti dates');
  return{major:row.name,start,end,status:status(start,end),minors};});
 if(major.some((p,i)=>i>0&&Math.abs(p.start-major[i-1].end)>1000)||!major.some(p=>p.start<=now&&now<p.end))throw new Error('Incomplete Mahadasha dates');
 return{asOf:now,major,minor:major.flatMap(p=>p.minors).filter(p=>p.end>now-366*86400000&&p.start<now+12*366*86400000)};
}
export async function loadReportPeriods(profile,{env=process.env,request=fetch,now=Date.now()}={}){
 return verifiedReportPeriods(await prokeralaGet('astrology/dasha-periods',prokeralaBirthParams(profile.birth),env,request),now);
}
const sites={
 shiva:{north:['Kashi Vishwanath Temple, Varanasi, Uttar Pradesh','https://www.shrikashivishwanath.org/'],south:['Arunachaleswarar Temple, Tiruvannamalai, Tamil Nadu','https://annamalaiyar.hrce.tn.gov.in/']},
 gauri:{north:['Shri Mata Vaishno Devi, Katra, Jammu and Kashmir','https://www.maavaishnodevi.org/'],south:['Meenakshi Sundareswarar Temple, Madurai, Tamil Nadu','https://maduraimeenakshi.hrce.tn.gov.in/']},
 vishnu:{north:['Badrinath Temple, Chamoli, Uttarakhand','https://www.incredibleindia.gov.in/en/uttarakhand/badrinath/badrinath-temple'],south:['Sri Venkateswara Temple, Tirumala, Andhra Pradesh','https://www.tirumala.org/']},
 murugan:{north:['Kartik Swami Temple, Rudraprayag, Uttarakhand','https://www.uttarakhandtourism.gov.in/public/destination/kartik-swami-temple'],south:['Dhandayuthapani Swamy Temple, Palani, Tamil Nadu','https://palanimurugan.hrce.tn.gov.in/']},
 lakshmi:{north:['Lakshmi Narayan Temple (Birla Mandir), New Delhi','https://dmnorth.delhi.gov.in/tourist-place/nandan-kanan/'],south:['Ashtalakshmi Temple, Besant Nagar, Chennai, Tamil Nadu','https://www.google.com/maps/search/?api=1&query=Ashtalakshmi+Temple+Besant+Nagar+Chennai']},
 durga:{north:['Shri Mata Vaishno Devi, Katra, Jammu and Kashmir','https://www.maavaishnodevi.org/'],south:['Durgai shrine, Dhenupureeswarar Temple, Patteeswaram, Tamil Nadu','https://www.google.com/maps/search/?api=1&query=Patteeswaram+Durgai+Temple+Tamil+Nadu']},
 ganesha:{north:['Trinetra Ganesh Temple, Ranthambore, Rajasthan','https://www.trinetraganeshmandir.com/'],south:['Karpaga Vinayagar Temple, Pillayarpatti, Tamil Nadu','https://www.google.com/maps/search/?api=1&query=Karpaga+Vinayagar+Temple+Pillayarpatti']}
};
export function consistentDevotion(chart,layout='south'){
 if(!['south','north'].includes(layout))throw new Error('Choose an Indian chart layout.');
 const assessment=assessTempleChart(chart.rows),visit=weeklyTempleVisit(assessment,'en');
 const deity=assessment?.devotion?.[0]??'';
 const id=/Shiva/i.test(deity)?'shiva':/Gauri/i.test(deity)?'gauri':/Vishnu|Perumal/i.test(deity)?'vishnu':/Skanda|Murugan/i.test(deity)?'murugan':/Lakshmi/i.test(deity)?'lakshmi':/Durga/i.test(deity)?'durga':/Ganesha|Vinayagar/i.test(deity)?'ganesha':null;
 const site=id?sites[id][layout]:null;
 const asc=signs.indexOf(chart.ascendant),lord=lords[asc],placement=chart.rows.find(p=>p.name===lord);
 const house=(signs.indexOf(placement.sign)-asc+12)%12+1;
 return{title:'Weekly temple visit and optional traditional practices',
  basis:visit.reason.split('\n\n'),temple:site?{title:site[0],url:site[1]}:null,
  region:`The suggested destination follows the selected ${layout==='north'?'North':'South'} Indian chart. A weekly visit can be to a nearby temple of the same deity; the named shrine is an optional pilgrimage, not a weekly travel requirement.`,
  gemstone:gemstoneReply('life',[{id:'life',house:1,planet:lord,planetHouse:house}],'en').split('\n\n'),
  gemTitle:'Optional gemstone - Ascendant-lord tradition',
  note:'Devotional practices and jewellery are optional personal choices. They do not promise a change in health, finances or relationships.'};
}
