import assert from 'node:assert/strict';
import test from 'node:test';
import { Readable } from 'node:stream';
import { createSession, registerUser } from './auth.mjs';
import { practicalRelationshipReply } from './relationship-guidance.mjs';
import { createServer } from './server.mjs';

const cases = [
  ['Is it possible to continue my marriage and also continue my relationship with my partner?', /everyone involved knows and freely agrees/],
  ['Am married in year 2009. I am having an affair and I want to marry her. Is it possible?', /A future marriage is possible.*legally free to remarry/],
  ['Would I face legal conflict with my present wife? Do I have to act before February 2, 2027?', /A court fight isn’t inevitable.*no legal deadline/],
  ['check guru milan', /points for each of the eight factors/],
  ['Will she be loyal?', /whether someone is faithful/],
  ['How do I clear my karmic debt?', /Pick one promise or responsibility/]
];

test('relationship questions get useful answers without invented dates or compatibility scores', () => {
  for (const [question, expected] of cases) {
    const reply = practicalRelationshipReply(question, 'en');
    assert.match(reply, expected);
    assert.doesNotMatch(reply, /February 2|2027|28\s*\/\s*36|war over assets/);
  }
  assert.equal(practicalRelationshipReply('I am divorced. Is a second marriage possible?', 'en'), null);
  assert.equal(practicalRelationshipReply('What does my chart show for my love life next year?', 'en'), null);
  assert.match(practicalRelationshipReply('விவாகரத்து எப்போது நடக்கும்?', 'ta'), /சட்டக் காலக்கெடு/);
  assert.match(practicalRelationshipReply('गुण मिलान देखो', 'hi'), /आठ कूटों/);
});

test('all three astrologers use the same practical boundary without sending these questions to a provider', async t => {
  const user = await registerUser({ name:'Relationship Test', email:'relationship-test@example.test', password:'a-strong-password' });
  const session = await createSession(user.id);
  t.mock.method(globalThis, 'fetch', () => assert.fail('A practical answer does not need birth details or an outside provider.'));
  const server = createServer();
  const ask = (specialist, question) => new Promise(resolve => {
    const req = Readable.from([JSON.stringify({ question, specialist })]);
    Object.assign(req, { method:'POST', url:'/api/ai-chat', headers:{cookie:`astrovaish_session=${session.token}`} });
    server.emit('request', req, {
      writeHead(status) { this.status = status; },
      end(body) { resolve({ status:this.status, data:JSON.parse(body) }); }
    });
  });

  for (const specialist of ['rishi-dev', 'meera', 'astro-chat', 'compare']) {
    for (const [question, expected] of cases) {
      const response = await ask(specialist, question);
      assert.equal(response.status, 200);
      if (specialist === 'compare') {
        assert.equal(response.data.answers.length, 1);
        assert.equal(response.data.answers[0].specialist, 'astrovaish');
      }
      assert.match(response.data.reply ?? response.data.answers[0].reply, expected);
    }
  }
});
