import test from 'node:test';
import assert from 'node:assert/strict';
import { chartContext, cleanAiQuestion, createRishiReply, loadAiHistory, saveAiMessage } from './ai-chat.mjs';

test('AI questions are bounded and chart context keeps verified astrology fields', () => {
  assert.equal(cleanAiQuestion('  What should I focus on now?  '), 'What should I focus on now?');
  assert.throws(() => cleanAiQuestion('Hi'), /complete question/);
  const context = chartContext([{ name:'Moon', sign:'Virgo', house:6, nakshatra:'Hasta', ignored:'secret' }], { major:'Saturn' });
  assert.deepEqual(context.natal_planets, [{ name:'Moon', sign:'Virgo', house:6, nakshatra:'Hasta' }]);
  assert.deepEqual(context.current_vimshottari_dasha, { major:'Saturn' });
});

test('Rishi Dev uses the Sarvam conversational model and verified facts', async () => {
  let request;
  const reply = await createRishiReply({
    question:'What should I focus on?',
    chart:{ natal_planets:[{ name:'Moon', sign:'Virgo' }], current_vimshottari_dasha:{ major:'Saturn' } },
    history:[]
  }, { SARVAM_API_KEY:'test-key' }, async (url, options) => {
    request = { url, options, body:JSON.parse(options.body) };
    return { ok:true, async json() { return { choices:[{ message:{ content:'Focus on steady routines.' } }] }; } };
  });
  assert.equal(reply, 'Focus on steady routines.');
  assert.equal(request.url, 'https://api.sarvam.ai/v1/chat/completions');
  assert.equal(request.options.headers['api-subscription-key'], 'test-key');
  assert.equal(request.body.model, 'sarvam-105b-conversations');
  assert.match(request.body.messages[0].content, /VERIFIED CHART FACTS/);
  assert.match(request.body.messages[0].content, /Virgo/);
});

test('AI chat history is retained for the signed-in user', async () => {
  const userId = `user-${Date.now()}`;
  await saveAiMessage(userId, 'user', 'What is my Moon sign?');
  await saveAiMessage(userId, 'assistant', 'Your verified chart shows the Moon in Virgo.');
  assert.deepEqual(await loadAiHistory(userId), [
    { role:'user', content:'What is my Moon sign?' },
    { role:'assistant', content:'Your verified chart shows the Moon in Virgo.' }
  ]);
});
