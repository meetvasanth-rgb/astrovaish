import {loadImage,createCanvas} from '@napi-rs/canvas';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const sources = [
  'site-perumal-portrait.webp', 'site-arunachaleswarar.webp', 'site-ganesha-colour.webp', 'site-full-horoscope.webp',
  'site-wealth-perumal.webp', 'site-kundli-matching.webp', 'report-art/relationships.jpg',
  'site-meera.webp', 'site-arjun.webp', 'site-lakshmi.webp', 'site-ananya.webp', 'site-rishi.webp',
  'devotional/perumal.webp', 'devotional/arunachaleswarar.webp', 'devotional/vinayagar.webp',
  'devotional/guruvayur-kannan.webp', 'devotional/guruvayur-kannan-banner.webp',
  'devotional/ganesha-medallion.webp', 'devotional/surya-medallion.webp',
  'site-ganesha.webp', 'site-forecasts.webp', 'site-home-armillary.webp', 'site-shiva.webp',
  'report-art/wealth.jpg', 'report-art/career-wealth.jpg', 'report-art/temple-banner.jpg',
  'report-art/ishta-deivam-gemstone.jpg', 'report-art/lakshmi-vishnu-matching.jpg', 'report-art/vishnu-lakshmi-thirukalyanam.jpg',
];
sources.push(
  'devotional/perumal.webp',
  'devotional/arunachaleswarar.webp',
  'devotional/vinayagar.webp',
  'devotional/guruvayur-kannan.webp',
  'devotional/guruvayur-kannan-banner.webp'
);
await mkdir('public/responsive',{recursive:true});const manifest={};
for(const source of sources){const image=await loadImage(await readFile(source.startsWith('report-art/')?'assets/report/vedic-life/'+source.slice('report-art/'.length):'public/'+source)),widths=source.match(/site-(meera|arjun|lakshmi|ananya|rishi)\.webp/)?[96,480,800]:[480,800];const entries=[];for(const requested of widths){const width=Math.min(requested,image.width);if(entries.some(i=>i.width===width))continue;const height=Math.round(image.height*width/image.width),canvas=createCanvas(width,height);canvas.getContext('2d').drawImage(image,0,0,width,height);const filename=source.replaceAll('/','-').replace(/\.(webp|jpg)$/,'')+'-'+width+'.webp';const bytes=await canvas.encode('webp',78);await writeFile('public/responsive/'+filename,bytes);entries.push({width,height,src:'/responsive/'+filename,bytes:bytes.length});}manifest['/'+source]=entries;}
await writeFile('public/responsive/manifest.json',JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify(Object.fromEntries(Object.entries(manifest).map(([k,v])=>[k,v.map(i=>({width:i.width,bytes:i.bytes}))]))));
