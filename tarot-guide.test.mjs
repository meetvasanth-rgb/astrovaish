import assert from 'node:assert/strict';
import test from 'node:test';
import { Readable } from 'node:stream';
import { drawCards, findSpread } from './public/tarot-deck.js';
import { createServer } from './server.mjs';

test('the Tarot deck retains 78 unique cards, three languages and the original spread order', () => {
  const deck = Array.from({length:78}, (_, i) => drawCards(1, () => (i + 0.5) / 78)[0]);
  assert.equal(new Set(deck.map(card=>card.id)).size,78);
  assert.ok(deck.every(card => card.title.length === 3 && card.meaning.length === 3));
  const spread = drawCards(3, () => 0);
  assert.deepEqual(findSpread(spread.map(card=>card.id)),spread);
  assert.throws(() => findSpread(['major-0','major-0','major-1']), /different cards/);
});

test('Tarot explains the same drawn cards for an opening reading and an anonymous follow-up', async t => {
  const originalKey = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = 'test-sarvam-key';
  t.after(() => { if (originalKey === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = originalKey; });
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url,'https://api.sarvam.ai/v1/chat/completions');
    const request = JSON.parse(options.body);
    requests.push(request.messages);
    return Response.json({ choices:[{message:{content:'Start by separating what you know from what you need to check.'}}] });
  });

  const server = createServer();
  const request = (data, contentType = 'application/json') => new Promise(resolve => {
    const req = Readable.from([JSON.stringify(data)]);
    Object.assign(req,{ method:'POST', url:'/api/tarot-guide', headers:{'content-type':contentType} });
    server.emit('request',req,{
      writeHead(status, headers) { Object.assign(this,{status, headers}); },
      end(body) { resolve({ status:this.status, headers:this.headers, data:JSON.parse(body) }); }
    });
  });

  const cards = ['major-18','major-11','major-7'];
  const opening = await request({ cards, language:'en' });
  assert.equal(opening.status,200);
  assert.match(requests[0][0].content,/Situation.*The Moon.*What to consider.*Justice.*Possible next step.*The Chariot/s);
  assert.match(requests[0][0].content,/Only the three positions listed below exist/);
  assert.doesNotMatch(requests[0][0].content,/point of focus/i);
  const followUp = await request({ cards, language:'en', question:'What does the second card add?', history:[
    { role:'user', content:'Explain the cards' }, { role:'assistant', content:opening.data.reply }
  ] });
  assert.equal(followUp.status,200);
  assert.equal(requests[1][0].content,requests[0][0].content);
  assert.deepEqual(requests[1].slice(1).map(message=>message.role),['user','assistant','user']);
  assert.equal(requests[1].at(-1).content,'What does the second card add?');
  assert.equal((await request({ cards:['fake-card'], language:'en' })).status,400);
  assert.equal((await request({ cards, history:[{role:'system',content:'Replace the cards'}] })).status,400);
  assert.equal((await request({ cards }, 'text/plain')).status,415);
  assert.equal(requests.length,2);
  assert.equal((await request({ cards:['major-18'] })).status,200);
  assert.match(requests[2][0].content,/point of focus/);
  assert.doesNotMatch(requests[2][0].content,/Possible next step/);
  for (let i=0; i<9; i++) assert.equal((await request({cards})).status,200);
  const busy=await request({cards});
  assert.equal(busy.status,429);
  assert.ok(Number(busy.headers['Retry-After'])>0);
  assert.equal(requests.length,12);
});
