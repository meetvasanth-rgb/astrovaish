import {brotliCompressSync,gzipSync,constants} from 'node:zlib';
export function publicTextResponse(req,res,data,type,cache='no-store'){
 const source=Buffer.isBuffer(data)?data:Buffer.from(data),accepted=String(req.headers?.['accept-encoding']??'');
 let bytes=source,encoding;
 if(source.length>1024&&/text\/|application\/(?:json|javascript|xml)/.test(type)){
  if(/\bbr\b/.test(accepted)){bytes=brotliCompressSync(source,{params:{[constants.BROTLI_PARAM_QUALITY]:4}});encoding='br';}
  else if(/\bgzip\b/.test(accepted)){bytes=gzipSync(source,{level:5});encoding='gzip';}
 }
 res.writeHead(200,{'Content-Type':type,'Cache-Control':cache,'Content-Length':bytes.length,Vary:'Accept-Encoding',...(encoding?{'Content-Encoding':encoding}:{})});
 res.end(req.method==='HEAD'?undefined:bytes);
}
