import { decisionReadings } from './rahu-ketu-report.mjs';

const DEFAULT_MODEL = 'claude-sonnet-5-5';
const sections = {
  career:'Explain the overall work theme and the chart reasoning in plain language. Leave decisions for each work situation to the next three sections.',
  employee:'For someone who works for a company and has no business. Discuss responsibilities, recognition or a possible job change. Do not suggest they start a business.',
  owner:'For someone who already operates a business. Discuss operations, existing customers, collections, margins or when to expand. Treat it as an established business.',
  starter:'For someone considering a new business. Explain how to test demand and what evidence supports a larger commitment.',
  finance:'Give a balanced financial outlook: what may support income or savings, where cash could be delayed or expenses could rise, and how this could show up differently for a salaried employee and a business owner.',
  property:'Give a balanced outlook for land or a home and for buying or replacing a car or other vehicle. When propertyAreaActivated is true, say that home or transport decisions are in focus. If false, say that direct transit indications are limited. A topic being in focus is not an indication a purchase will happen. Use the home-and-vehicle placement and relevant resources placement to explain why. Distinguish a concrete need from pressure to buy. Give separate everyday examples for land or a home and for a vehicle.',
  spouse:'Speak conditionally to a reader who has a spouse. Give one specific example of a conversation or shared decision without assuming a conflict, a separation, or how the spouse feels.',
  children:'Speak conditionally to a reader who has children. Include an age-flexible example about their relationship, learning, or shared routines. Do not predict a child’s outcomes.'
};
const keys = Object.keys(sections);
const parts = ['outlook','opportunity','practical'];
const temporaryError = 'Claude could not prepare the Rahu–Ketu report. Please try again.';

function reportFacts(analysis) {
  const node = ({sign, ascendantHouse, moonHouse}) => ({sign, ascendantHouse, moonHouse});
  return {
    ascendant:analysis.ascendantSign,
    moonSign:analysis.moonSign,
    natalRahu:node(analysis.natalRahu), natalKetu:node(analysis.natalKetu),
    transitRahu:node(analysis.rahu), transitKetu:node(analysis.ketu),
    careerLord:analysis.businessLord, resourcesLord:analysis.incomeLord,
    homeAndVehicleLord:analysis.propertyLord,
    propertyAreaActivated:[analysis.rahu,analysis.ketu].some(({ascendantHouse,moonHouse})=>ascendantHouse===4||moonHouse===4),
    partnershipLord:analysis.spouseLord, childrenLord:analysis.childrenLord
  };
}

function topicFocus(analysis) {
  return Object.fromEntries(decisionReadings(analysis).map(({chartFocus:{key,...focus}}) => [key,focus]));
}

export async function writeClaudeRahuKetuReading(analysis, language, env=process.env, fetchImpl=fetch) {
  const key = env.CLAUDE_API_KEY?.trim() || env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error('Claude reports are temporarily unavailable.');
  const model = env.CLAUDE_MODEL?.trim() || DEFAULT_MODEL;
  const tamil = language === 'ta';
  const system = `Write original, personal Vedic astrology interpretations in ${tamil?'natural, everyday Tamil written in Tamil script':'plain English'}.
Use the supplied topicFocus as the editorial plan. For each topic, connect the transit direction and the natal lens where present to a concrete consequence in the opening paragraph. The employee, owner and starter sections share the career lens but must apply it to three different work situations. The chart facts and natal lens are already printed before the interpretation, so extend them with examples instead of paraphrasing them.
Choose each opportunity and practical next step from the specific placements for this topic. For example, work involving reliable daily operations calls for a different example from work involving investigations, transitions or independent initiative. When there is no direct transit indication, explain the natal tendency as background and keep the outlook modest. Skip generic themes such as "be patient", "you will get recognition", or "communicate more" unless you can tie them to a specific task, decision or situation in that chart. Do not invent a placement or use one topic's evidence to justify another. Do not restate exact signs, house numbers, star names or Dasha figures. Use conditional language and do not assume a job, business, spouse or children. Describe the full transit as one period. Do not include numerals, dates, phases, headings, lists, chart tables, remedies, guarantees, or medical or investment advice.
Return one JSON object with exactly the requested section keys. Each section is an object with exactly three plain-text string values in this order:
"outlook": Explain the overall direction and why this chart suggests it, with everyday consequences.
"opportunity": Develop a credible positive possibility and a distinct real-life example.
"practical": Explain the main risk, what to watch, and what would support taking the next step.
Use complete paragraphs and vary the examples across sections. Aim for 45–65 words per paragraph for finance, property, spouse and children, and 35–50 for the three work situations. Keep career overview paragraphs focused. For the property section, give the land or home example in opportunity and the vehicle example in practical. Do not turn these paragraphs into a sequence of events or a date-by-date forecast.`;
  try {
    const response=await fetchImpl('https://api.anthropic.com/v1/messages',{
      method:'POST',
      headers:{'x-api-key':key,'anthropic-version':'2023-06-01','Content-Type':'application/json'},
      body:JSON.stringify({
        model, max_tokens:11500, system,
        ...(model === DEFAULT_MODEL && {thinking:{type:'between_tools'}}),
        messages:[{role:'user',content:JSON.stringify({placements:reportFacts(analysis),topicFocus:topicFocus(analysis),sections})}]
      }),
      signal:AbortSignal.timeout(95_000)
    });
    if (response.status === 429) throw new Error('Claude reports are busy at the moment. Please try again shortly.');
    if (!response.ok) throw new Error(temporaryError);
    const result=await response.json();
    if (result.stop_reason !== 'end_turn') throw new Error(temporaryError);
    const text=result.content.filter(block=>block.type==='text').map(block=>block.text).join('').trim();
    const parsed=JSON.parse(text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
    const paragraphs=keys.flatMap(key=>parts.map(part=>parsed?.[key]?.[part]));
    if (!paragraphs.every(text=>typeof text==='string' && text.trim().length>=65 && text.length<=1300 &&
      !/\p{N}|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text) &&
      (tamil ? /\p{Script=Tamil}/u.test(text) : !/\p{Script=Tamil}/u.test(text))) ||
      new Set(paragraphs.map(text=>text.trim())).size!==paragraphs.length) throw new Error(temporaryError);
    return Object.fromEntries(keys.map(key=>[key,parts.map(part=>parsed[key][part].trim().replace(/\s+/g,' '))]));
  } catch (error) {
    if (error.message === 'Claude reports are busy at the moment. Please try again shortly.') throw error;
    throw new Error(temporaryError);
  }
}
