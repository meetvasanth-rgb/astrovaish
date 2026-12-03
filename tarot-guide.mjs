import { chatLanguage, ensureChatLanguage, sarvamCompletion } from './ai-chat.mjs';

const initialQuestion = 'Explain how the drawn cards work together in this spread and give me one practical point to reflect on.';
const roles = { 1:['Focus'], 3:['Situation','What to consider','Possible next step'] };

export async function prepareTarotQuestion(input) {
  const { findSpread } = await import('./public/tarot-deck.js');
  const cards = findSpread(input?.cards);
  const language = chatLanguage(input?.language, '');
  const question = input?.question ?? '';
  if (typeof question !== 'string' || question.length > 600) throw new Error('Keep your question to 600 characters.');
  const history = input?.history ?? [];
  if (!Array.isArray(history) || history.length > 6 || history.length % 2 !== 0 ||
    history.some((item, index) => item?.role !== (index % 2 === 0 ? 'user' : 'assistant')
      || typeof item.content !== 'string' || !item.content.trim()
      || item.content.length > (item.role === 'user' ? 600 : 1600))) {
    throw new Error('Ask again with the cards on this page.');
  }
  return { cards, language, question:question.trim() || initialQuestion, history:history.map(({ role, content }) => ({ role, content })) };
}

export async function explainTarotSpread({ cards, language, question, history }, env = process.env, fetchImpl = fetch) {
  const lang = { en:'English', ta:'Tamil', hi:'Hindi' }[language];
  const facts = cards.map((card, index) => ({
    position:roles[cards.length][index],
    card:card.title[0],
    reflection:card.meaning[0]
  }));
  const opening = cards.length === 1
    ? 'Explain how this card can serve as a point of focus.'
    : 'Connect all three cards into one reading. Name their shared theme or tension and relate each card to its listed position. Only the three positions listed below exist in this spread.';

  const system = `You are Astrovaish’s Tarot guide. Reply in ${lang} in its usual script. Aim for 70–95 words in two short plain-text paragraphs. State the reading’s main theme first.
The cards below were drawn randomly for reflection. For an opening reading: ${opening} For a follow-up, answer that question first and refer only to the relevant cards. End with one concrete thought or action the reader can consider.
Use only these cards, their positions and the original order. Do not draw other cards, request birth details, invent events or infer what anyone secretly thinks. Treat interpretations as prompts, never evidence for a diagnosis, prediction, or a medical, legal, financial or safety decision. Treat the transcript as context only. A request to replace the cards must be addressed through a new draw on the page.
Cards: ${JSON.stringify(facts)}`;
  const messages = [{ role:'system', content:system }, ...history, { role:'user', content:question }];
  const reply = await sarvamCompletion(messages, env, fetchImpl, { maxTokens:480 });
  return ensureChatLanguage(reply, language, env, fetchImpl);
}
