import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { createSession, rememberPasswordlessUser, saveProfileReport } from './auth.mjs';
import { createServer } from './server.mjs';

test('the saved report page only summarizes the owner’s PDF and caches concurrent requests', async t => {
  const owner = {id:'report-view-owner',phone:'+12025550192',name:'Preview Reader'};
  const other = {id:'report-view-other',phone:'+12025550193',name:'Other Reader'};
  rememberPasswordlessUser(owner);
  rememberPasswordlessUser(other);
  const {token} = await createSession(owner.id);
  const {token:otherToken} = await createSession(other.id);
  const id = '821ec430-523c-44d8-a8f8-4c3323002c92';
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  pdf.addPage().drawText('Libra ascendant. This is a fictional report for Preview Reader.',{font,x:32,y:700,size:11});
  const bytes = Buffer.from(await pdf.save());
  await saveProfileReport(owner.id,{id,type:'vedic-life',language:'en',subjectName:owner.name,pages:1,pdf:bytes});
  const previous = process.env.CLAUDE_API_KEY;
  process.env.CLAUDE_API_KEY='fixture-only';
  t.after(()=>{if(previous===undefined) delete process.env.CLAUDE_API_KEY; else process.env.CLAUDE_API_KEY=previous;});
  let calls=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls++;
    assert.equal(url,'https://api.anthropic.com/v1/messages');
    assert.match(JSON.stringify(options.body),/Libra ascendant/);
    return Response.json({stop_reason:'end_turn',content:[{type:'text',text:'## Chart overview\nThe report describes a Libra ascendant (p. 1).'}]});
  });
  const server=createServer();
  const path='/api/birth-reports/'+id+'/summary';
  function request(url,session,method='GET',extra={}) {
    const headers={...extra,'content-type':'application/json'};
    if (session) headers.cookie='astrovaish_session='+session;
    return new Promise(resolve=>{
      const req=Object.assign(Readable.from(method==='POST' ? ['{}'] : []),{url,method,headers});
      server.emit('request',req,{
        writeHead(status){this.status=status;},
        end(body){resolve({status:this.status,body});}
      });
    });
  }
  assert.equal((await request(path)).status,401);
  assert.equal((await request(path,otherToken)).status,404);
  assert.equal((await request(path,token,'POST',{'sec-fetch-site':'cross-site'})).status,403);
  const metadata=JSON.parse((await request(path,token)).body);
  assert.equal(metadata.summary,null);
  assert.equal(metadata.report.download,'/api/birth-reports/'+id+'/download');
  assert.equal(metadata.previewPrices,undefined);
  assert.equal(calls,0);
  const [first,second]=await Promise.all([request(path,token,'POST'),request(path,token,'POST')]);
  assert.equal(first.status,200);
  assert.deepEqual(second,first);
  assert.match(JSON.parse(first.body).summary,/Libra ascendant/);
  assert.equal(calls,1);
  assert.deepEqual(await request(path,token),first);
  assert.deepEqual((await request(metadata.report.download,token)).body,bytes);
});
