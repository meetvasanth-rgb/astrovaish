import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from './server.mjs';

test('the public temple gallery serves complete multilingual details and only its licensed photos', async () => {
  const server = createServer();
  const request = url => new Promise(resolve => server.emit('request', { method:'GET', url }, {
    writeHead(status, headers) { this.status=status; this.headers=headers; },
    end(body) { resolve({status:this.status, headers:this.headers, body}); }
  }));
  const response = await request('/temples.json');
  assert.equal(response.status,200);
  const data = JSON.parse(response.body);
  assert.deepEqual(data.languages,['en','ta','hi','ml','te']);
  assert.equal(data.temples.length,10);
  assert.equal(new Set(data.temples.map(item=>item.id)).size,10);
  assert.equal(data.temples.filter(item=>item.region==='south').length,5);
  for (const temple of data.temples) {
    for (const field of ['names','place','history','visit']) {
      assert.equal(temple[field].length,5,`${temple.id}: ${field}`);
      assert(temple[field].every(text=>typeof text==='string'&&text.trim().length>0));
    }
    assert(temple.sources.every(url=>new URL(url).protocol==='https:'));
    assert(temple.photo.creator&&temple.photo.license&&temple.photo.licenseUrl&&temple.photo.source);
    assert.match(temple.photo.license,/^(CC BY|GODL-India)/);
    const photo = await request(temple.photo.image);
    assert.equal(photo.status,200,temple.id);
    assert.equal(photo.headers['Content-Type'],'image/jpeg');
    assert.equal(photo.body.subarray(0,3).toString('hex'),'ffd8ff');
  }
  for (const denied of ['/temples/private.jpg','/temples/badrinath.jpg','/temples/meenakshi.jpg','/temples/../docs/temple-photo-credits.json']) {
    assert.equal((await request(denied)).status,404,denied);
  }
});
