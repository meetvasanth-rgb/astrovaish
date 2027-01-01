import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {createCanvas,DOMMatrix,Path2D,ImageData} from '@napi-rs/canvas';
globalThis.DOMMatrix??=DOMMatrix;globalThis.Path2D??=Path2D;globalThis.ImageData??=ImageData;
class NapiCanvasFactory{create(width,height){const canvas=createCanvas(width,height);return {canvas,context:canvas.getContext('2d')};}reset(target,width,height){target.canvas.width=width;target.canvas.height=height;}destroy(target){target.canvas.width=0;target.canvas.height=0;target.canvas=null;target.context=null;}}
const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs'),require=createRequire(import.meta.url);
for(const language of ['en','ta','hi','ml','te']){
 const filename=new URL('../public/report-previews/horoscope-2027-'+language+'.pdf',import.meta.url);
 const task=getDocument({data:new Uint8Array(await readFile(filename)),isEvalSupported:false,useSystemFonts:false,CanvasFactory:NapiCanvasFactory,standardFontDataUrl:join(dirname(require.resolve('pdfjs-dist/package.json')),'standard_fonts')+'/',verbosity:0});
 const pdf=await task.promise;
 for(const number of [2,3,25]){const page=await pdf.getPage(number),viewport=page.getViewport({scale:600/page.getViewport({scale:1}).width}),canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;await writeFile(new URL('../public/report-previews/horoscope-2027-'+language+'-page-'+number+'.webp',import.meta.url),await canvas.encode('webp',82));}
 await task.destroy();console.log(language+' sample pages rendered');
}
