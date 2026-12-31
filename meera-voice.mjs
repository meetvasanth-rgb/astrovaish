const MAX_AUDIO_BYTES = 1_000_000;
const SARVAM_TTS_TEXT_LIMIT = 2500;
const ELEVENLABS_CONVERSATION_MODEL = 'eleven_v4_turbo';
const meeraElevenLabs = Object.freeze({
  modelId:ELEVENLABS_CONVERSATION_MODEL,
  voiceSettings:{stability:0.38,similarity_boost:0.78},
  specialist:'meera',
  timeoutMs:30_000,
  attempts:3
});
const approvedMultilingualVoices = Object.freeze({
  arjun:{
    id:'0DQ25G96RQLffyLzMyul', specialist:'arjun', modelId:ELEVENLABS_CONVERSATION_MODEL,
    voiceSettings:{stability:0.4,similarity_boost:0.8}, timeoutMs:12_000
  },
  lakshmi:{
    id:'7GwD65NoAsJJShugqiFp', specialist:'lakshmi', modelId:ELEVENLABS_CONVERSATION_MODEL,
    voiceSettings:{stability:0.48,similarity_boost:0.8}, timeoutMs:12_000
  },
  ananya:{
    id:'3ze0aLicNl581mxFuGeD', specialist:'ananya', modelId:ELEVENLABS_CONVERSATION_MODEL,
    voiceSettings:{stability:0.42,similarity_boost:0.78}, timeoutMs:20_000
  },
  rishi:{
    id:'Sxk6njaoa7XLsAFT7WcN', specialist:'rishi', modelId:ELEVENLABS_CONVERSATION_MODEL,
    voiceSettings:{stability:0.4,similarity_boost:0.8}, timeoutMs:12_000
  }
});
const VOICE_UNAVAILABLE = 'Meera’s voice is temporarily unavailable.';
const elevenLabsErrorCodes = new Set([
  'authentication_error','authorization_error','concurrency_limit_exceeded','insufficient_credits',
  'invalid_api_key','invalid_request','model_not_found','payment_required','quota_exceeded',
  'rate_limit_exceeded','system_busy','too_many_concurrent_requests','unusual_activity',
  'validation_error','voice_access_denied','voice_not_found'
]);
const audioTypes = new Map([['audio/webm','webm'],['audio/ogg','ogg'],['audio/mp4','m4a'],['audio/wav','wav']]);

export const meeraVoiceLanguages = Object.freeze({ta:'ta-IN',en:'en-IN',hi:'hi-IN',ml:'ml-IN',te:'te-IN'});
const specialistSpeakers = Object.freeze({
  meera:{hi:'ishita_hi_social',ml:'pooja',te:'kavitha_te_conversation'},
  arjun:{en:'ratan',ta:'gokul_ta_narration',hi:'aditya_hi_conversational',ml:'shubh',te:'shubh'},
  lakshmi:{en:'shruti',ta:'ishita',hi:'ritu_hi_customer_warm',ml:'ritu_hi_customer_warm',te:'pooja_te_conversation'},
  rishi:{en:'rohan',ta:'vijay_ta_narration',hi:'ratan_hi_latenight_warm',ml:'gokul_ta_narration',te:'tarun_te_narration'}
});

const tamilUnits = ['', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது'];
const tamilTeens = ['பத்து', 'பதினொன்று', 'பன்னிரண்டு', 'பதின்மூன்று', 'பதினான்கு', 'பதினைந்து',
  'பதினாறு', 'பதினேழு', 'பதினெட்டு', 'பத்தொன்பது'];
const tamilTens = ['', '', 'இருபது', 'முப்பது', 'நாற்பது', 'ஐம்பது', 'அறுபது', 'எழுபது', 'எண்பது', 'தொண்ணூறு'];
const tamilTensWithUnits = ['', '', 'இருபத்தி', 'முப்பத்தி', 'நாற்பத்தி', 'ஐம்பத்தி', 'அறுபத்தி',
  'எழுபத்தி', 'எண்பத்தி', 'தொண்ணூற்றி'];
const tamilHundreds = ['', 'நூறு', 'இருநூறு', 'முந்நூறு', 'நானூறு', 'ஐந்நூறு',
  'அறுநூறு', 'எழுநூறு', 'எண்ணூறு', 'தொள்ளாயிரம்'];
const tamilThousands = ['', 'ஆயிரம்', 'இரண்டாயிரம்', 'மூவாயிரம்', 'நாலாயிரம்', 'ஐந்தாயிரம்',
  'ஆறாயிரம்', 'ஏழாயிரம்', 'எட்டாயிரம்', 'ஒன்பதாயிரம்'];
const tamilMonth = new Intl.DateTimeFormat('ta-IN',{month:'long',timeZone:'UTC'});

function tamilNumberBelow100(number) {
  if (number < 10) return tamilUnits[number];
  if (number < 20) return tamilTeens[number - 10];
  const tens = Math.floor(number / 10);
  const units = number % 10;
  return units ? `${tamilTensWithUnits[tens]} ${tamilUnits[units]}` : tamilTens[tens];
}

function tamilYear(year) {
  const thousands = tamilThousands[Math.floor(year / 1000)];
  const remainder = year % 1000;
  if (!remainder) return thousands;
  const hundreds = tamilHundreds[Math.floor(remainder / 100)];
  const tail = tamilNumberBelow100(remainder % 100);
  const hundredsPart = hundreds && tail
    ? hundreds.replace(/று$/u,'ற்றி').replace(/ம்$/u,'த்து') : hundreds;
  return [thousands.replace(/ம்$/u,'த்து'),hundredsPart,tail].filter(Boolean).join(' ');
}

function tamilNumberWithEnding(spoken, ending) {
  if (!ending) return spoken;
  if (ending === 'ஆம்') return spoken.endsWith('ம்') ? spoken.replace(/ம்$/u,'மாம்') : spoken.replace(/ு$/u,'ாம்');
  return spoken.replace(/ு$/u,'ில்').replace(/ம்$/u,'த்தில்');
}

function prepareSpeech(text, language) {
  const cleaned = text.replace(/[*#`]/g,'').replace(/^\s*[-•]\s*/gm,'').trim();
  if (language !== 'ta') return cleaned;
  return cleaned.replace(
    /(?<!\p{Nd})(?:(?<date>(?:[1-9]\d{3}(?<isoSeparator>[-–‑/])\d{1,2}\k<isoSeparator>\d{1,2}|\d{1,2}(?<daySeparator>[-–‑/])\d{1,2}\k<daySeparator>[1-9]\d{3}))(?!\p{Nd})(?:[ \t]*[-–‑]?[ \t]*(?<dateEnding>இல்|ல்|il|ஆம்)(?![\p{L}\p{M}\p{Nd}]))?|(?<number>20\d{2}|[1-9]\d?)[ \t]*[-–‑]?[ \t]*(?<ending>இல்|ல்|il|ஆம்)(?![\p{L}\p{M}\p{Nd}])|(?<year>20\d{2})(?!\p{Nd}))/giu,
    (match, ...parts) => {
      const {date,dateEnding,number,ending,year} = parts.at(-1);
      if (date) {
        const fields = date.split(/[-–‑/]/u);
        const [day,month,fullYear] = (fields[0].length === 4 ? [fields[2],fields[1],fields[0]] : fields).map(Number);
        const calendarDate = new Date(Date.UTC(fullYear,month - 1,day));
        if (calendarDate.getUTCMonth() !== month - 1 || calendarDate.getUTCDate() !== day) return match;
        return `${tamilNumberBelow100(day)} ${tamilMonth.format(calendarDate)} ${tamilNumberWithEnding(tamilYear(fullYear),dateEnding)}`;
      }
      if (year) return tamilYear(Number(year));
      return tamilNumberWithEnding(number.length === 4 ? tamilYear(Number(number)) : tamilNumberBelow100(Number(number)),ending);
    });
}

function prepareConversationalPerformance(text, specialist = 'meera') {
  if (/\[[^\]]+\]/u.test(text)) return text;
  const sentences = text.match(/[^.!?।]+[.!?।]+(?:["'’”]+)?|[^.!?।]+$/gu)?.map(sentence=>sentence.trim()).filter(Boolean) ?? [];
  if (!sentences.length) return text;
  const opening = specialist === 'rishi' ? 'calm, nuanced and conversational'
    : specialist === 'ananya' ? 'gentle, attentive and conversational'
      : specialist === 'arjun' ? 'warm, confident and conversational'
      : 'warm, grounded and conversational';
  if (sentences.length === 1) return `[${opening}] ${sentences[0]}`;
  const performed = [`[${opening}] ${sentences[0]}`, '[brief reflective pause]', `[gently reassuring] ${sentences[1]}`];
  if (sentences.length > 2) performed.push('[short pause]', `[calm and practical] ${sentences.slice(2).join(' ')}`);
  return performed.join('\n');
}

export function astrologerVoiceKey(specialist, language) {
  if (!Object.hasOwn(specialistSpeakers,specialist) && !Object.hasOwn(approvedMultilingualVoices,specialist)) return null;
  const speaker = specialistSpeakers[specialist]?.[language];
  const elevenLabsVoice = approvedMultilingualVoices[specialist]?.id;
  const voice = elevenLabsVoice ? `elevenlabs-${elevenLabsVoice}${speaker ? ':'+speaker : ''}` : `elevenlabs-${language}`;
  const performance = ':v4-turbo-expressive-v1';
  return language === 'ta' ? `${voice}:spoken-numbers-v2${performance}` : `${voice}${performance}`;
}

export function meeraVoiceConfigured(env = process.env) {
  return Boolean(env.SARVAM_API_KEY?.trim() && env.ELEVENLABS_API_KEY?.trim() &&
    /^[A-Za-z0-9_-]+$/.test(env.MEERA_VOICE_ID ?? ''));
}

export function meeraVoiceAvailable(userId, env = process.env) {
  return astrologerVoiceAvailable(userId, 'meera', env);
}

export function astrologerVoiceAvailable(userId, specialist, env = process.env) {
  const permitted = Boolean(userId &&
    (env.MEERA_VOICE_PUBLIC === 'true' || env.MEERA_VOICE_TEST_ACCOUNT_ID?.trim() === userId));
  if (specialist === 'ananya') return permitted && Boolean(env.SARVAM_API_KEY?.trim() && env.ELEVENLABS_API_KEY?.trim());
  return permitted && (specialist === 'meera' ? meeraVoiceConfigured(env)
    : Object.hasOwn(specialistSpeakers, specialist) && Boolean(env.SARVAM_API_KEY?.trim()));
}

export async function transcribeMeeraAudio(request, env = process.env, fetchImpl = fetch) {
  const mime = request.headers['content-type']?.split(';')[0]?.trim();
  const extension = audioTypes.get(mime);
  if (!extension) throw new Error('Use a supported microphone recording.');
  if (Number(request.headers['content-length']) > MAX_AUDIO_BYTES) throw new Error('Keep your recording under 30 seconds.');
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MAX_AUDIO_BYTES) throw new Error('Keep your recording under 30 seconds.');
    chunks.push(chunk);
  }
  if (!length) throw new Error('Speak before sending your recording.');
  const form = new FormData();
  form.set('file',new Blob(chunks,{type:mime}),`question.${extension}`);
  form.set('model','saaras:v4');
  form.set('mode','transcribe');
  const language = request.headers['x-meera-language'];
  form.set('language_code',Object.hasOwn(meeraVoiceLanguages,language) ? meeraVoiceLanguages[language] : 'ta-IN');
  const response = await fetchImpl('https://api.sarvam.ai/speech-to-text', {
    method:'POST',headers:{'api-subscription-key':env.SARVAM_API_KEY},body:form,
    signal:AbortSignal.timeout(20_000)
  });
  if (!response.ok) throw new Error('Voice transcription is temporarily unavailable.');
  const {transcript} = await response.json();
  if (typeof transcript !== 'string' || !transcript.trim()) throw new Error('I didn’t catch that. Please try again.');
  return transcript.trim();
}

async function elevenLabsReply(text, env, fetchImpl, language, voiceId, signal, {modelId,voiceSettings}) {
  const url = new URL('https://api.elevenlabs.io/v1/text-to-speech/');
  url.pathname += encodeURIComponent(voiceId);
  url.searchParams.set('output_format','mp3_44100_128');
  const response = await fetchImpl(url, {
    method:'POST',
    headers:{'xi-api-key':env.ELEVENLABS_API_KEY,'Content-Type':'application/json',Accept:'audio/mpeg'},
    body:JSON.stringify({text,model_id:modelId || env.MEERA_VOICE_MODEL || 'eleven_v3',language_code:language,voice_settings:voiceSettings}),
    signal
  });
  if (!response.ok) {
    const error = await response.json().catch(()=>null);
    const detail = error?.detail ?? error?.error;
    const reason = [detail?.code,detail?.status,detail?.type,detail].find(code=>elevenLabsErrorCodes.has(code));
    return {status:response.status,reason};
  }
  const audio = response.headers.get('content-type')?.includes('audio/')
    ? Buffer.from(await response.arrayBuffer()) : null;
  return audio?.length ? {audio} : {status:response.status,reason:'empty_or_invalid_audio'};
}

async function sarvamReply(text, env, fetchImpl, language, speaker = 'ishita', pace) {
  const response = await fetchImpl('https://api.sarvam.ai/text-to-speech',{
    method:'POST',
    headers:{'api-subscription-key':env.SARVAM_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({
      text,language_code:meeraVoiceLanguages[language],speaker,pace,
      model:speaker.includes('_')?'bulbul:v4-flash':'bulbul:v3',output_audio_codec:'mp3'
    }),
    signal:AbortSignal.timeout(10_000)
  });
  if (!response.ok) return {status:response.status};
  const {audios} = await response.json();
  const audio = typeof audios?.[0]==='string' ? Buffer.from(audios[0],'base64') : null;
  return audio?.length ? {audio} : {status:response.status,reason:'empty_audio'};
}

async function sarvamLongReply(text, env, fetchImpl, language, speaker, pace) {
  const chunks = [];
  while (text.length) {
    let end = text.length;
    if (end > SARVAM_TTS_TEXT_LIMIT) {
      const prefix = text.slice(0,SARVAM_TTS_TEXT_LIMIT);
      const space = Math.max(prefix.lastIndexOf(' '),prefix.lastIndexOf('\n'));
      end = space > 0 ? space : SARVAM_TTS_TEXT_LIMIT;
    }
    chunks.push(text.slice(0,end));
    text = text.slice(end).trimStart();
  }
  const clips = await Promise.all(chunks.map(chunk=>sarvamReply(chunk,env,fetchImpl,language,speaker,pace)));
  return clips.find(clip=>!clip.audio) ?? {audio:Buffer.concat(clips.map(clip=>clip.audio))};
}

async function tryElevenLabsVoice(text, env, fetchImpl, language, voiceId, options = {}) {
  const {timeoutMs = 19_000, specialist = 'meera', attempts = 2} = options;
  const primarySignal = AbortSignal.timeout(timeoutMs);
  const primary = () => elevenLabsReply(text,env,fetchImpl,language,voiceId,primarySignal,options).catch(error=>({
    reason:error.name==='TimeoutError' ? 'timeout' : 'connection_error'
  }));
  let result = await primary();
  let attempt = 1;
  while (!result.audio && attempt < attempts && !primarySignal.aborted && (result.status===429 || result.status>=500 ||
    result.reason==='connection_error')) {
    const firstFailure = {status:result.status,reason:result.reason};
    result = await primary();
    attempt++;
    console.warn('ElevenLabs voice retry',{specialist,...firstFailure,recovered:Boolean(result.audio)});
  }
  if (!result.audio) console.warn('ElevenLabs voice unavailable',{specialist,language,status:result.status,reason:result.reason});
  return result.audio;
}

export async function speakMeeraReply(text, env = process.env, fetchImpl = fetch, language = 'ta') {
  const cleaned = prepareSpeech(text,language);
  if (!cleaned) throw new Error(VOICE_UNAVAILABLE);
  const voiceIds = [...new Set([
    language==='en' ? env.MEERA_ENGLISH_VOICE_ID?.trim() : null,
    env.MEERA_VOICE_ID?.trim()
  ].filter(Boolean))];
  for (const voiceId of voiceIds) {
    const audio = await tryElevenLabsVoice(
      prepareConversationalPerformance(cleaned,'meera'),env,fetchImpl,language,voiceId,meeraElevenLabs);
    if (audio) return audio;
  }
  // Never substitute another astrologer's speaker for Meera. If her approved
  // ElevenLabs voice is unavailable, keep the identity consistent and let the
  // client show the written reply instead of changing to Lakshmi's voice.
  throw new Error(VOICE_UNAVAILABLE);
}

export async function speakAstrologerReply(text, specialist, env = process.env, fetchImpl = fetch, language = 'ta') {
  if (specialist === 'meera' && Object.hasOwn(meeraVoiceLanguages,language)) {
    return speakMeeraReply(text,env,fetchImpl,language);
  }
  const speaker = Object.hasOwn(specialistSpeakers,specialist) && specialistSpeakers[specialist][language];
  const cleaned = prepareSpeech(text,language);
  const unavailable = specialist === 'ananya' ? 'Monica’s voice is temporarily unavailable.' : 'This astrologer’s voice is temporarily unavailable.';
  if (!cleaned || !Object.hasOwn(meeraVoiceLanguages,language)) throw new Error(unavailable);
  const approvedVoice = approvedMultilingualVoices[specialist];
  if (approvedVoice && env.ELEVENLABS_API_KEY?.trim()) {
    const audio = await tryElevenLabsVoice(prepareConversationalPerformance(cleaned,specialist),
      env,fetchImpl,language,approvedVoice.id,approvedVoice);
    if (audio) return audio;
  }
  if (!speaker) throw new Error(unavailable);
  const result = await sarvamLongReply(cleaned,env,fetchImpl,language,speaker);
  if (!result.audio) throw new Error(unavailable);
  return result.audio;
}
