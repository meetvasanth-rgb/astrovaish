import {registerReportBodyFonts} from './report-body-fonts.mjs';
import { makeVedicChartPages } from './vedic-chart-addon.mjs';
import {hindiPlanets,hindiSigns} from './kundli-hindi.mjs';
import PDFKit from 'pdfkit';
import {fileURLToPath} from 'node:url';
import { PDFDocument,PDFArray,PDFName } from 'pdf-lib';
import { duration,dateLabel,planetNames,signNames,timelineThemes } from './kundli-timeline.mjs';

const asset=file=>fileURLToPath(new URL(`./assets/${file}`,import.meta.url));
const ink='#382920',gold='#896026',muted='#685C53',rule='#E7D9C4',cream='#FBF6EC';
const accents=['#326A50','#806020','#984C46'];
const noteFills=['#FAF0DF','#F0EAF7','#F8E9E5','#EAF1E4','#E6F2EE'];
const signs=['Pisces','Aries','Taurus','Gemini','Aquarius',null,null,'Cancer','Capricorn',null,null,'Leo','Sagittarius','Scorpio','Libra','Virgo'];

function drawPages({language,name,birth,chart,schedule,translation,navamsa,chapterOnly,spacedLayout=chapterOnly}) {
  const ta=language==='ta', hi=language==='hi';
  const local=(english,tamil,hindi)=>hi?hindi:ta?tamil:english;
  const doc=new PDFKit({size:'A4',margin:0,autoFirstPage:false,bufferPages:true,info:{Title:`${name} · Astrovaish`}});
  registerReportBodyFonts(doc);
  const result=[];
  doc.on('data',chunk=>result.push(chunk));
  const completed=new Promise((resolve,reject)=>{
    doc.once('end',()=>resolve(Buffer.concat(result)));
    doc.once('error',reject);
  });
  if(ta){
    doc.registerFont('Tamil',asset('fonts/NotoSansTamil-Regular.ttf'));
    doc.registerFont('TamilBold',asset('fonts/NotoSansTamil-Bold.ttf'));
  }
  if(hi){
    doc.registerFont('Hindi',asset('fonts/NotoSansDevanagari.ttf'));
  }
  const margin=55, width=595.28-2*margin;
  const bodyGap=spacedLayout?5:3;
  const normal=local('ReportLatin','Tamil','Hindi'), bold=local('ReportLatinBold','TamilBold','Hindi');
  const small=(text,x,y,opts={})=>doc.font(opts.bold?bold:normal).fontSize(opts.size||10)
    .fillColor(opts.color||ink).text(text,x,y,{width:opts.width||width,align:opts.align||'left',lineGap:opts.lineGap??3});
  const ruleAt=y=>doc.moveTo(margin,y).lineTo(margin+width,y).lineWidth(.65).stroke(rule);
  const format=(time)=>dateLabel(time,language);
  const pn=planet=>local(planet,planetNames[planet],hindiPlanets[planet]);
  const sn=sign=>local(sign,signNames[sign],hindiSigns[sign]);
  const contents=[];
  const diagrams=[];
  let page=-1;
  function newPage(title, subtitle) {
    doc.addPage();
    page++;
    if(!title)return;
    small('ASTROVAISH',margin,42,{bold:true,color:gold});
    ruleAt(64);
    const headingSize=spacedLayout&&subtitle?20:25;
    small(title,margin,85,{size:headingSize,bold:true});
    if(subtitle)small(subtitle,margin,spacedLayout?Math.max(127,doc.y+6):127,{color:muted});
    ruleAt(788);
    small(String(page+1),margin,800,{align:'right',color:muted,size:8});
  }

  newPage();
  doc.roundedRect(29,29,537,784,12).lineWidth(.7).stroke(rule);
  small('A S T R O V A I S H',margin,78,{size:13,bold:true,align:'center',color:gold});
  doc.image(asset('report/ganesha-cover.png'),151,139,{width:293});
  small(local('Your Vedic Kundli','உங்கள் வேத ஜாதகம்','आपकी वैदिक कुंडली'),margin,510,{size:33,bold:true,align:'center'});
  small(name,margin,573,{size:22,align:'center',color:gold});
  const born=Date.UTC(birth.year,birth.month-1,birth.day);
  const time=`${String(birth.hour).padStart(2,'0')}:${String(birth.min).padStart(2,'0')}`;
  small(`${format(born)} · ${time} · ${birth.place}`,margin,630,{size:11,align:'center',color:muted});
  if(chapterOnly)small('அத்தியாயம் 1 · மாதிரி',margin,684,{size:13,align:'center',bold:true,color:gold});

  newPage(local('Your birth chart','பிறப்பு ராசிக் கட்டம்','आपकी जन्म कुंडली'),local('South Indian chart','தென்னிந்திய ராசிக் கட்டம்','दक्षिण भारतीय शैली'));
  const start=(595.28-4*107)/2, top=188, cell=107;
  doc.rect(start+cell,top+cell,cell*2,cell*2).fillAndStroke(cream,rule);
  small(local('Birth chart','பிறப்பு ராசி','जन्म राशि'),start+cell,top+cell*2-10,{width:cell*2,align:'center',bold:true,size:18});
  function drawChart(natal){
    signs.forEach((sign,index)=>{
      if(!sign)return;
      const x=start+index%4*cell,y=top+Math.floor(index/4)*cell;
      const planets=natal.filter(p=>p.sign===sign);
      doc.rect(x,y,cell,cell).fillAndStroke(planets.length?'#FFFBF3':'#FFFFFF',rule);
      small(sn(sign),x+8,y+9,{width:cell-16,size:10,bold:true,color:gold});
      small(planets.map(p=>pn(p.planet)).join(' · '),x+8,y+32,{width:cell-16,size:9});
    });
  }
  drawChart([chart.ascendant,...chart.natal_planets]);
  const moon=chart.natal_planets.find(p=>p.planet==='Moon');
  small(hi?`लग्न: ${sn(chart.ascendant.sign)} · चंद्र राशि: ${sn(moon.sign)}`:ta?`லக்னம்: ${sn(chart.ascendant.sign)} · சந்திர ராசி: ${sn(moon.sign)}`
    :`Ascendant: ${chart.ascendant.sign} · Moon sign: ${moon.sign}`,margin,651,{bold:true});

  newPage(local('Your Dasha periods','தசா காலங்கள்','आपकी दशा अवधि'),local('The next ten years','அடுத்த பத்து ஆண்டுகள்','आने वाले दस वर्ष'));
  schedule.periods.forEach((period,index)=>{
    const y=163+index*39;
    if(y+37>765)return;
    if(index===0)doc.roundedRect(margin,y-4,width,38,5).fill(cream);
    ruleAt(y+34);
    small(`${pn(period.major)} – ${pn(period.minor)}`,margin+9,y+2,{bold:true,width:210});
    small(`${format(period.start)} – ${format(period.end)}`,margin+188,y+2,{width:width-198,align:'right'});
  });
  if(schedule.periods.length>15)small(ta?'முழுக் கால அட்டவணையைக் காண பொருளடக்கத்தில் உள்ள கால வழிகாட்டியைத் திறக்கவும்.'
    :'Open the timing guide from the contents for the remaining periods.',margin,752,{size:8,color:muted});

  newPage(local('Contents','பொருளடக்கம்','विषय-सूची'),local('Select a topic to jump to its timeline.','ஒரு தலைப்பைத் தேர்ந்தெடுத்து அந்தப் பகுதிக்குச் செல்லலாம்.','समयरेखा खोलने के लिए विषय चुनें।'));
  const topics=timelineThemes(chart,language);
  const longest=Math.max(...schedule.periods.map(period=>period.end-period.start));
  for(const topic of topics){
    contents.push({title:topic.title,page:page+1});
    for(let i=0;i<schedule.periods.length;i+=6){
      newPage(topic.title,`${format(schedule.from)} – ${format(schedule.to)}`);
      let y=155;
      for(const period of schedule.periods.slice(i,i+6)){
        const {rating,reason,action}=topic.read(period);
        const title=local(['Favourable','Steady','Review'],['சாதகம்','சீரான காலம்','கவனம் தேவை'],['अनुकूल','स्थिर','समीक्षा करें'])[rating];
        ruleAt(y);
        small(title,margin+10,y+5,{bold:true,color:accents[rating],size:10,width:145});
        small(`${format(period.start)} – ${format(period.end)}`,margin+162,y+5,{align:'right',width:width-174,size:9,bold:true});
        const age=local('Age','வயது','आयु'), span=local('Duration','கால அளவு','अवधि');
        small(`${age} ${duration(born,period.start,language)} – ${duration(born,period.end,language)} · ${span} ${duration(period.start,period.end,language)}`,margin+10,y+22,{size:8.5,color:muted,width:width-20});
        doc.roundedRect(margin+10,y+39,237,4,2).fill(rule);
        doc.roundedRect(margin+10,y+39,237*(period.end-period.start)/longest,4,2).fill(accents[rating]);
        small(`${pn(period.major)} – ${pn(period.minor)}`,margin+258,y+34,{align:'right',width:width-270,size:8,color:muted});
        small(`${reason} ${action}`,margin+10,y+49,{size:9,width:width-20});
        y+=93;
      }
      small(hi?'पट्टी की लंबाई अवधि दिखाती है। विश्लेषण जन्म कुंडली और दशा की तारीखों पर आधारित है।':ta?'பட்டையின் நீளம் கால அளவைக் காட்டுகிறது. பிறப்புக் கட்டம் மற்றும் தசை அடிப்படையிலான வாசிப்பு.'
        :'Bar length shows duration. The reading uses natal placements and Dasha dates.',margin,730,{size:8,color:muted});
    }
  }

  contents.push({title:chapterOnly?'அத்தியாயம் 1 · ஜாதகக் கணக்குகள்':
    local('Full Premium Kundli','ஜாதகக் கணக்குகளும் பலன்களும்','संपूर्ण प्रीमियम कुंडली'),page:page+1});
  if(ta){
    let y=0;
    let noteNumber=0;
    let readingTitle='முழு ஜாதக வாசிப்பு';
    function readingPage(){newPage(readingTitle);y=158;}
    readingTitle=translation[0]?.chapter||readingTitle;
    readingPage();
    function flowing(text,{title=false,feature=false}={}){
      if(title){
        doc.font(bold).fontSize(14);
        const height=doc.heightOfString(text,{width:width-32,lineGap:3});
        if(y+height+52>750)readingPage();
        doc.roundedRect(margin,y,width,height+18,6).fill(feature?'#F4E7CC':'#FBF6EC');
        doc.rect(margin,y+5,3,height+8).fill(gold);
        small(text,margin+15,y+8,{size:14,bold:true,color:gold,width:width-32});
        y+=height+26;
        return;
      }
      const tokens=text.split(/\s+/).filter(Boolean);
      let start=0;
      while(start<tokens.length){
        if(y>724)readingPage();
        const size=11;
        doc.font(normal).fontSize(size);
        let end=start+1;
        while(end<tokens.length&&doc.heightOfString(tokens.slice(start,end+1).join(' '),{width,lineGap:bodyGap})<748-y)end++;
        small(tokens.slice(start,end).join(' '),margin,y,{size,lineGap:bodyGap});
        y=doc.y+(spacedLayout?11:8);
        start=end;
        if(start<tokens.length)readingPage();
      }
    }
    for(const {heading,text,table,art,title,feature,chapter,sourcePage,planetNote,sourceText} of translation){
      if(chapter){
        readingTitle=chapter;
        if(y!==158){
          newPage(readingTitle);
          y=158;
        }
        flowing(heading,{title:true});
        continue;
      }
      if(sourcePage!==undefined){
        if(spacedLayout&&y<=230){
          flowing(heading,{title:true});
          diagrams.push({target:page,source:sourcePage,top:y});
        }else{
          newPage(heading,'மூலக் கணக்கின் கட்டங்கள் மற்றும் அட்டவணைகள்');
          diagrams.push({target:page,source:sourcePage,top:spacedLayout?165:162.89});
        }
        y=Infinity;
        continue;
      }
      if(heading)flowing(heading,{title:true,feature});
      if(sourceText)flowing('மூல ஆங்கில உரை');
      if(planetNote){
        doc.font(normal).fontSize(11);
        const height=doc.heightOfString(text,{width:width-30,lineGap:bodyGap})+(spacedLayout?22:18);
        if(y+height>748)readingPage();
        doc.roundedRect(margin,y,width,height,6).fill(noteFills[noteNumber++%noteFills.length]);
        small(text,margin+15,y+(spacedLayout?10:9),{size:11,width:width-30,lineGap:bodyGap});
        y+=height+(spacedLayout?10:8);
      } else if(text)for(const line of text.split(/\n+/))flowing(line,{title,feature});
      for(let offset=0;offset<(art?.length??0);offset+=6){
        if(y+120>748)readingPage();
        const group=art.slice(offset,offset+6);
        const column=Math.min(120,width/group.length);
        const left=margin+(width-column*group.length)/2;
        for(const [i,image] of group.entries())
          doc.image(image,left+i*column,y,{fit:[column-12,98],align:'center',valign:'center'});
        y+=111;
        ruleAt(y);
        y+=9;
      }
      for(const row of table??[]){
        const proportions=row.length===8?[.14,.11,.14,.12,.14,.13,.15,.07]:
          row.length===2?[.32,.68]:row.map(()=>1/row.length);
        const columns=proportions.map(fraction=>width*fraction);
        const padding=row.length===8?4:6;
        doc.font(normal).fontSize(9);
        const height=Math.max(...row.map((cell,i)=>doc.heightOfString(cell,{width:columns[i]-2*padding,lineGap:bodyGap})))+(spacedLayout?14:12);
        if(y+height>748)readingPage();
        doc.roundedRect(margin,y,width,height,3).fill(cream);
        let x=margin;
        row.forEach((cell,i)=>{
          small(cell,x+padding,y+(spacedLayout?6:5),{width:columns[i]-2*padding,size:9,lineGap:bodyGap});
          x+=columns[i];
        });
        y+=height+3;
      }
    }
  }

  if(ta&&Array.isArray(navamsa)){
    const placements=navamsa.flatMap(row=>{
      const sign=Object.keys(signNames).find(value=>value.toLowerCase()===String(row.sign_name).toLowerCase());
      return sign && Array.isArray(row.planet) ? row.planet.flatMap(value=>{
        const planet=Object.keys(planetNames).find(name=>name.toLowerCase()===String(value).trim().toLowerCase());
        return planet?[{planet,sign}]:[];
      }) : [];
    });
    if(Object.keys(planetNames).every(name=>placements.some(row=>row.planet===name))){
      contents.push({title:'நவாம்சக் கட்டம்',page:page+1});
      newPage('நவாம்சக் கட்டம்','D9');
      doc.rect(start+cell,top+cell,2*cell,2*cell).fillAndStroke(cream,rule);
      small('நவாம்சம்',start+cell,top+cell*2-10,{width:cell*2,align:'center',bold:true,size:18});
      drawChart(placements);
    }
  }
  doc.switchToPage(3);
  let y=171;
  for(const {title,page:target} of contents){
    ruleAt(y);
    small(title,margin+6,y+14,{size:13,bold:true});
    small(String(target+1),margin+6,y+14,{align:'right',width:width-12,color:gold});
    y+=61;
  }
  doc.end();
  return {completed,contents,diagrams};
}

export async function renderPersonalKundli(options) {
  const {completed,contents,diagrams}=drawPages(options);
  const output=await PDFDocument.load(await completed);
  if(diagrams.length){
    const source=await PDFDocument.load(options.providerPdf);
    for(const {target,source:index,top} of diagrams){
      const original=source.getPage(index);
      const graphic=await output.embedPage(original,{left:0,bottom:30,right:original.getWidth(),top:original.getHeight()-30});
      const page=output.getPage(target);
      const scale=Math.min(505/graphic.width,(760-top)/graphic.height);
      page.drawPage(graphic,{x:(page.getWidth()-graphic.width*scale)/2,y:page.getHeight()-top-graphic.height*scale,xScale:scale,yScale:scale});
    }
  }
  if(options.language!=='ta'){
    const source=await PDFDocument.load(options.providerPdf);
    const pages=await output.copyPages(source,source.getPageIndices().slice(1));
    for(const page of pages)output.addPage(page);
  }
  if (options.chartLayout==='north') {
    const toChart = (placements,division) => ({
      name:options.name, division, ascendant:placements.find(row=>row.planet==='Ascendant').sign,
      rows:placements.map(({planet,sign})=>({name:planet,sign}))
    });
    const charts = [toChart([options.chart.ascendant,...options.chart.natal_planets])];
    const navamsa = options.navamsa?.flatMap(row=>(row.planet ?? []).flatMap(value=>{
      const planet = Object.keys(planetNames).find(name=>name.toLowerCase()===String(value).trim().toLowerCase());
      const sign = Object.keys(signNames).find(name=>name.toLowerCase()===String(row.sign_name).toLowerCase());
      return planet && sign ? [{planet,sign}] : [];
    }));
    if (navamsa && Object.keys(planetNames).every(name=>navamsa.some(row=>row.planet===name))) charts.push(toChart(navamsa,9));
    const rendered=await makeVedicChartPages(charts,'north',options.language);
    const [birthChart,navamsaChart]=await output.copyPages(rendered,rendered.getPageIndices());
    const replacements = [[1,birthChart]];
    if (navamsaChart) {
      const entry=contents.find(({title})=>title==='நவாம்சக் கட்டம்');
      if (entry) replacements.push([entry.page,navamsaChart]);
    }
    for (const [index,page] of replacements) {
      output.removePage(index);
      output.insertPage(index,page);
    }
  }
  const indexPage=output.getPage(3);
  const annotations=indexPage.node.lookupMaybe(PDFName.of('Annots'),PDFArray)??output.context.obj([]);
  indexPage.node.set(PDFName.of('Annots'),annotations);
  contents.forEach(({page},i)=>{
    const y=171+i*61;
    annotations.push(output.context.register(output.context.obj({
      Type:PDFName.of('Annot'),Subtype:PDFName.of('Link'),Rect:[55,indexPage.getHeight()-y-60,540,indexPage.getHeight()-y],
      Border:[0,0,0],Dest:[output.getPage(page).ref,PDFName.of('Fit')]
    })));
  });
  output.setTitle(`Astrovaish Kundli · ${options.name}`);
  return {pdf:Buffer.from(await output.save()),pages:output.getPageCount()};
}
