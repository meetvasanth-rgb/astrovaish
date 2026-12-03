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
Use topicFocus to explain the specific chart behind each decision. The PDF already states the priority and placements. Do not restate them. In outlook, name one trade-off the reader faces. In opportunity, describe a concrete situation distinct to this chart and what would count as progress. In practical, name a specific finding that would change the recommendation.
The employee, owner and starter answers must apply the career lens to different work situations. Use signalStrength: when it is limited, describe the natal theme as context without forecasting an event. When the signal is related, show the indirect route. Never assume a job, business, marriage or children. Avoid stock advice about patience, recognition and communication, unsupported events, speculation about feelings, dates, astrology jargon, medical or investment advice, and guarantees. Write for the full transit, without stages.
Return one JSON object with exactly the requested section keys. Each section is an object with exactly three plain-text string values in this order:
"outlook": Explain the overall direction and why this chart suggests it, with everyday consequences.
"opportunity": Develop a credible positive possibility and a distinct real-life example.
"practical": Explain the main risk, what to watch, and what would support taking the next step.
Use complete paragraphs and vary the examples across sections. Aim for 45–65 words per paragraph for finance, property, spouse and children, and 35–50 for the three work situations. Keep career overview paragraphs focused. For the property section, give the land or home example in opportunity and the vehicle example in practical. Do not turn these paragraphs into a sequence of events or a date-by-date forecast.`;
  const placements=reportFacts(analysis);
  const focus=topicFocus(analysis);
  const incomplete=()=>new Error(temporaryError);
  const writeGroup=async group => {
    const relevantSections=Object.fromEntries(group.map(section=>[section,sections[section]]));
    const relevantFocus=Object.fromEntries(
      [...new Set(group.map(section=>Object.hasOwn(focus,section)?section:'career'))]
        .map(section=>[section,focus[section]])
    );
    const response=await fetchImpl('https://api.anthropic.com/v1/messages',{
      method:'POST',
      headers:{'x-api-key':key,'anthropic-version':'2023-06-01','Content-Type':'application/json'},
      body:JSON.stringify({
        model,max_tokens:5800,system,
        ...(model===DEFAULT_MODEL && {thinking:{type:'between_tools'}}),
        messages:[{role:'user',content:JSON.stringify({placements,topicFocus:relevantFocus,sections:relevantSections})}]
      }),
      signal:AbortSignal.timeout(65_000)
    });
    if(response.status===429)throw new Error('Claude reports are busy at the moment. Please try again shortly.');
    if(!response.ok)throw incomplete();
    const result=await response.json();
    if(result.stop_reason!=='end_turn')throw incomplete();
    const text=result.content.filter(block=>block.type==='text').map(block=>block.text).join('').trim();
    const parsed=JSON.parse(text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
    const output=Object.fromEntries(group.map(section=>[section,parts.map(part=>parsed?.[section]?.[part])]));
    if(!Object.values(output).flat().every(paragraph=>typeof paragraph==='string' &&
      paragraph.trim().length>=65 && paragraph.length<=1600 &&
      !/[\p{N}]{4}|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(paragraph) &&
      (tamil?/\p{Script=Tamil}/u.test(paragraph):!/\p{Script=Tamil}/u.test(paragraph))))throw incomplete();
    return Object.fromEntries(group.map(section=>[section,output[section].map(paragraph=>paragraph.trim().replace(/\s+/g,' '))]));
  };
  try {
    const [work,life]=await Promise.all([writeGroup(keys.slice(0,4)),writeGroup(keys.slice(4))]);
    const paragraphs=[...Object.values(work),...Object.values(life)].flat();
    if(new Set(paragraphs).size!==paragraphs.length)throw incomplete();
    return {...work,...life};
  }catch(error){
    if(error.message==='Claude reports are busy at the moment. Please try again shortly.')throw error;
    throw incomplete();
  }
}
