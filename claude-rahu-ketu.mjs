const DEFAULT_MODEL = 'claude-sonnet-5-5';
const sections = {
  career:'Summarize the overall work theme in plain language. Leave the advice for each situation to the next three sections.',
  employee:'For someone who works for a company and has no business. Discuss responsibilities, recognition or a possible job change. Do not suggest they start a business.',
  owner:'For someone who already operates a business. Discuss operations, existing customers, collections, margins or when to expand. Treat it as an established business.',
  starter:'For someone considering a new business. Explain how to test demand and what evidence supports a larger commitment.',
  finance:'Explain the main money concern and what it could look like for both a salaried employee and a business owner.',
  spouse:'Speak conditionally to a reader who has a spouse. Give one specific example of a conversation or shared decision without assuming a conflict, a separation, or how the spouse feels.',
  children:'Speak conditionally to a reader who has children. Include an age-flexible example about their relationship, learning, or shared routines. Do not predict a child’s outcomes.'
};
const keys = Object.keys(sections);
const temporaryError = 'Claude could not prepare the Rahu–Ketu report. Please try again.';

function reportFacts(analysis) {
  const node = ({sign, ascendantHouse, moonHouse}) => ({sign, ascendantHouse, moonHouse});
  return {
    ascendant:analysis.ascendantSign,
    moonSign:analysis.moonSign,
    natalRahu:node(analysis.natalRahu), natalKetu:node(analysis.natalKetu),
    transitRahu:node(analysis.rahu), transitKetu:node(analysis.ketu),
    careerLord:analysis.businessLord, resourcesLord:analysis.incomeLord,
    partnershipLord:analysis.spouseLord, childrenLord:analysis.childrenLord
  };
}

export async function writeClaudeRahuKetuReading(analysis, language, env=process.env, fetchImpl=fetch) {
  const key = env.CLAUDE_API_KEY?.trim() || env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error('Claude reports are temporarily unavailable.');
  const model = env.CLAUDE_MODEL?.trim() || DEFAULT_MODEL;
  const tamil = language === 'ta';
  const system = `Write original, personal Vedic astrology interpretations in ${tamil?'natural, everyday Tamil written in Tamil script':'plain English'}.
Use only the supplied placements. Explain everyday implications of the chart without repeating exact signs, house numbers, star names or Dasha figures. The report template supplies the chart facts alongside your interpretation. A missing placement is not evidence. Use conditional language and do not assume a job, business, spouse or children. Give direct, differentiated guidance and concrete examples. Describe the full transit as one period. Do not include numerals, dates, phases, headings, lists, chart tables, remedies, guarantees, or medical or investment advice.
Return one JSON object with exactly the requested keys. Each value is a single plain-text paragraph. Aim for 55–80 words in each paragraph, with a clear takeaway and a practical test or example. The career overview can be shorter. Avoid restating the same point in two sections.`;
  try {
    const response=await fetchImpl('https://api.anthropic.com/v1/messages',{
      method:'POST',
      headers:{'x-api-key':key,'anthropic-version':'2023-06-01','Content-Type':'application/json'},
      body:JSON.stringify({
        model, max_tokens:6500, system,
        ...(model === DEFAULT_MODEL && {thinking:{type:'between_tools'}}),
        messages:[{role:'user',content:JSON.stringify({placements:reportFacts(analysis),sections})}]
      }),
      signal:AbortSignal.timeout(75_000)
    });
    if (response.status === 429) throw new Error('Claude reports are busy at the moment. Please try again shortly.');
    if (!response.ok) throw new Error(temporaryError);
    const result=await response.json();
    if (result.stop_reason !== 'end_turn') throw new Error(temporaryError);
    const text=result.content.filter(block=>block.type==='text').map(block=>block.text).join('').trim();
    const parsed=JSON.parse(text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
    const paragraphs=keys.map(key=>parsed?.[key]);
    if (!paragraphs.every(text=>typeof text==='string' && text.trim().length>=65 && text.length<=1300 &&
      !/\p{N}|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text) &&
      (tamil ? /\p{Script=Tamil}/u.test(text) : !/\p{Script=Tamil}/u.test(text))) ||
      new Set(paragraphs.map(text=>text.trim())).size!==keys.length) throw new Error(temporaryError);
    return Object.fromEntries(keys.map((key,index)=>[key,paragraphs[index].trim().replace(/\s+/g,' ')]));
  } catch (error) {
    if (error.message === 'Claude reports are busy at the moment. Please try again shortly.') throw error;
    throw new Error(temporaryError);
  }
}
