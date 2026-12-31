import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { astrovaishAstrologers } from './ai-chat.mjs';
import { astrologerVoiceKey, speakAstrologerReply } from './meera-voice.mjs';
import { createSession, registerUser } from './auth.mjs';
import { createServer } from './server.mjs';

test('Tamil calls verbalise full dates, standalone years and joined endings before speech synthesis', async () => {
  const text = '2027 எப்படி இருக்கும்? 16-il தொடங்கி 16-இல் பார்ப்போம். 16-12-2027, 2027-12-16-இல், 1/1/2028. 31-2-2027 சரியான தேதி இல்லை.';
  const spoken = 'இரண்டாயிரத்து இருபத்தி ஏழு எப்படி இருக்கும்? பதினாறில் தொடங்கி பதினாறில் பார்ப்போம். பதினாறு டிசம்பர் இரண்டாயிரத்து இருபத்தி ஏழு, பதினாறு டிசம்பர் இரண்டாயிரத்து இருபத்தி ஏழில், ஒன்று ஜனவரி இரண்டாயிரத்து இருபத்தி எட்டு. 31-2-2027 சரியான தேதி இல்லை.';
  const settings = {ELEVENLABS_API_KEY:'test',MEERA_VOICE_ID:'test-voice',SARVAM_API_KEY:'test'};
  const providers = [];
  async function synthesize(url, options) {
    const endpoint = String(url);
    const body = JSON.parse(options.body);
    if (endpoint.includes('elevenlabs.io')) {
      providers.push('elevenlabs');
      assert.match(body.text,/^\[(?:warm, grounded|warm, confident|gentle, attentive|calm, nuanced) and conversational\][\s\S]*\[brief reflective pause\][\s\S]*\[gently reassuring\]/);
      assert.equal(body.text.replace(/\[[^\]]+\]\s*/gu,'').replace(/\s+/gu,' ').trim(),spoken);
      assert.equal(body.model_id,'eleven_v4_turbo');
      if (endpoint.includes('/test-voice?')) {
        assert.equal(body.voice_settings.stability,0.38);
        assert.equal(body.voice_settings.similarity_boost,0.78);
        assert.equal(body.voice_settings.speed,undefined);
      }
      return new Response('ID3 fixture',{headers:{'Content-Type':'audio/mpeg'}});
    }
    providers.push('sarvam');
    assert.equal(body.text,body.language_code === 'ta-IN' ? spoken : 'What happens on 16-12-2027?');
    return Response.json({audios:[Buffer.from('ID3 fixture').toString('base64')]});
  }
  for (const specialist of Object.keys(astrovaishAstrologers)) {
    assert.equal(String(await speakAstrologerReply(text,specialist,settings,synthesize,'ta')),'ID3 fixture');
  }
  assert.equal(String(await speakAstrologerReply('What happens on 16-12-2027?','arjun',{SARVAM_API_KEY:'test'},synthesize,'en')),'ID3 fixture');
  assert.deepEqual(providers,['elevenlabs','elevenlabs','elevenlabs','elevenlabs','elevenlabs','sarvam']);
});

test('Meera never falls back to Lakshmi voice when ElevenLabs is unavailable', async () => {
  const providers = [];
  await assert.rejects(
    speakAstrologerReply('உங்கள் கேள்விக்கான பதில்.','meera',{
      ELEVENLABS_API_KEY:'fixture-eleven',MEERA_VOICE_ID:'meera-fixture',SARVAM_API_KEY:'fixture-sarvam'
    },async url => {
      providers.push(new URL(url).hostname);
      return Response.json({detail:{code:'quota_exceeded'}},{status:401});
    },'ta'),
    /Meera’s voice is temporarily unavailable/
  );
  assert.deepEqual(providers,['api.elevenlabs.io']);
});

test('Monica uses her approved ElevenLabs voice in all five languages without changing speakers on failure', async () => {
  const env = {ELEVENLABS_API_KEY:'fixture-eleven',SARVAM_API_KEY:'fixture-sarvam'};
  const cases = [
    ['ta','வணக்கம், நான் மோனிகா.'],
    ['en','Hello, I’m Monica.'],
    ['hi','नमस्ते, मैं मोनिका हूँ।'],
    ['ml','നമസ്കാരം, ഞാൻ മോണിക്ക.'],
    ['te','నమస్కారం, నేను మోనిక.']
  ];
  for (const [language,text] of cases) {
    const audio = await speakAstrologerReply(text,'ananya',env,async (url,options) => {
      const {hostname,pathname} = new URL(url);
      const body = JSON.parse(options.body);
      assert.equal(hostname,'api.elevenlabs.io');
      assert.equal(pathname,'/v1/text-to-speech/3ze0aLicNl581mxFuGeD');
      assert.equal(body.model_id,'eleven_v4_turbo');
      assert.equal(body.language_code,language);
      assert.equal(body.text,`[gentle, attentive and conversational] ${text}`);
      return new Response('Monica audio',{headers:{'Content-Type':'audio/mpeg'}});
    },language);
    assert.equal(String(audio),'Monica audio');
    assert.match(astrologerVoiceKey('ananya',language),/elevenlabs-3ze0aLicNl581mxFuGeD/);
  }
  const providers = [];
  await assert.rejects(speakAstrologerReply('Hello, I’m Monica.','ananya',env,async url => {
    providers.push(new URL(url).hostname);
    return new Response(null,{status:403});
  },'en'),/Monica’s voice is temporarily unavailable/);
  assert.deepEqual(providers,['api.elevenlabs.io']);
});

test('Rishi uses Amit Gupta for English and can fall back to Sarvam', async () => {
  const env = {ELEVENLABS_API_KEY:'fixture-eleven',SARVAM_API_KEY:'fixture-sarvam'};
  for (const fallback of [false,true]) {
    const providers = [];
    const audio = await speakAstrologerReply('Move with patience. The opportunity is real. Clarity matters more than speed.','rishi',env,async (url,options) => {
      const {hostname,pathname} = new URL(url);
      const body = JSON.parse(options.body);
      providers.push(hostname);
      if (hostname === 'api.elevenlabs.io') {
        assert.equal(pathname,'/v1/text-to-speech/Sxk6njaoa7XLsAFT7WcN');
        assert.equal(body.model_id,'eleven_v4_turbo');
        assert.equal(body.language_code,'en');
        assert.equal(body.voice_settings.stability,0.4);
        assert.equal(body.voice_settings.similarity_boost,0.8);
        assert.equal(body.text,'[calm, nuanced and conversational] Move with patience.\n[brief reflective pause]\n[gently reassuring] The opportunity is real.\n[short pause]\n[calm and practical] Clarity matters more than speed.');
        return fallback ? new Response(null,{status:403}) : new Response('Amit audio',{headers:{'Content-Type':'audio/mpeg'}});
      }
      assert.equal(hostname,'api.sarvam.ai');
      assert.equal(body.speaker,'rohan');
      return Response.json({audios:[Buffer.from('Fallback audio').toString('base64')]});
    },'en');
    assert.equal(String(audio),fallback ? 'Fallback audio' : 'Amit audio');
    assert.deepEqual(providers,fallback ? ['api.elevenlabs.io','api.sarvam.ai'] : ['api.elevenlabs.io']);
  }
  assert.match(astrologerVoiceKey('rishi','en'),/elevenlabs-Sxk6njaoa7XLsAFT7WcN/);
});

test('each astrologer answers using the verified chart and keeps a separate history and voice', async t => {
  const configuration = {
    CLAUDE_API_KEY:'test-chat', ASTROLOGY_ACCESS_TOKEN:'test-chart',
    SARVAM_API_KEY:'test-voice', ELEVENLABS_API_KEY:'test-elevenlabs',
    MEERA_VOICE_PUBLIC:'true', ASTROVAISH_AI_DAILY_LIMIT:'0'
  };
  for (const [key, value] of Object.entries(configuration)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  const user = await registerUser({name:'Astrologer Test', email:'astrologer-test@example.test', password:'local-test-password'});
  const session = await createSession(user.id);
  const birth = {day:15, month:3, year:1990, hour:10, min:0, lat:13, lon:80, tzone:5.5};
  const question = 'What does my second house suggest?';
  const voiceIds = {arjun:'0DQ25G96RQLffyLzMyul',lakshmi:'7GwD65NoAsJJShugqiFp',ananya:'3ze0aLicNl581mxFuGeD',rishi:'Sxk6njaoa7XLsAFT7WcN'};
  const voicesUsed = [];
  const greetings = [];
  let astrologer;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const endpoint = String(url);
    if (endpoint.endsWith('/planets')) return Response.json([{name:'Ascendant',sign:'Aries'}, {name:'Moon',sign:'Virgo'}]);
    if (endpoint.endsWith('/current_vdasha')) return Response.json({major:{planet:'Jupiter',start:'1-1-2023',end:'31-12-2038'}});
    if (endpoint === 'https://api.anthropic.com/v1/messages') {
      const {system, messages} = JSON.parse(options.body);
      assert.ok(system.includes(astrologer.focus));
      assert.match(system, /Ascendant.*Aries/);
      assert.deepEqual(messages, [{role:'user', content:question}]);
      return Response.json({content:[{type:'text',text:`${astrologer.name} considers this a long-term theme.`}]});
    }
    if (endpoint.startsWith('https://api.elevenlabs.io/v1/text-to-speech/')) {
      const {language_code,text} = JSON.parse(options.body);
      const voiceId = new URL(url).pathname.split('/').at(-1);
      assert.equal(language_code,'en');
      voicesUsed.push(voiceId);
      const spoken = text.replace(/^\[[^\]]+\]\s*/u,'');
      if (spoken.startsWith('Hello')) greetings.push(spoken);
      return new Response(`ID3 ${voiceId}`,{headers:{'Content-Type':'audio/mpeg'}});
    }
    assert.fail(`Unexpected upstream endpoint ${endpoint}`);
  });
  const server = createServer();
  const request = (url, body) => new Promise(resolve => {
    const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : []);
    Object.assign(req, {method:body ? 'POST' : 'GET', url,
      headers:{'content-type':'application/json', cookie:`astrovaish_session=${session.token}`}});
    server.emit('request', req, {
      writeHead(status) { this.status = status; },
      end(body) { resolve({status:this.status, body}); }
    });
  });
  for (const [specialist, profile] of Object.entries(astrovaishAstrologers)) {
    astrologer = profile;
    const suffix = `?specialist=${specialist}`;
    const response = await request('/api/ai-chat', {birth, question, specialist, language:'en'});
    assert.equal(response.status, 200, String(response.body));
    const {reply} = JSON.parse(response.body);
    assert.match(reply, new RegExp(`^${profile.name} `));
    const history = await request(`/api/ai-chat/history${suffix}`);
    assert.equal(history.status, 200);
    assert.deepEqual(JSON.parse(history.body).messages, [{role:'user',content:question}, {role:'assistant',content:reply}]);
    if (specialist === 'meera') continue;
    const speech = await request(`/api/ai-chat/voice/reply${suffix}`, {question, reply, language:'en'});
    assert.equal(speech.status, 200);
    assert.equal(String(speech.body), `ID3 ${voiceIds[specialist]}`);
    const otherVoice = specialist === 'ananya' ? 'rishi' : 'ananya';
    const wrongSpeaker = await request(`/api/ai-chat/voice/reply?specialist=${otherVoice}`, {question, reply, language:'en'});
    assert.equal(wrongSpeaker.status, 409);
    const greeting = await request(`/api/ai-chat/voice/greeting${suffix}&language=en`);
    assert.equal(greeting.status, 200);
    assert.equal(String(greeting.body), `ID3 ${voiceIds[specialist]}`);
  }
  assert.deepEqual(voicesUsed,Object.values(voiceIds).flatMap(voiceId=>[voiceId,voiceId]));
  assert.equal(greetings.length,4);
  for (const greeting of greetings) assert.match(greeting,/^Hello, Astrologer\./);
});

test('Tamil, Hindi, Malayalam and Telugu calls use the selected language across transcription, greetings, cues, and replies', async t => {
  const settings={CLAUDE_API_KEY:'tamil-hindi-chat',ASTROLOGY_ACCESS_TOKEN:'test-chart',SARVAM_API_KEY:'sarvam-fixture',
    ELEVENLABS_API_KEY:'eleven-fixture',MEERA_VOICE_ID:'voice-fixture',MEERA_VOICE_PUBLIC:'true'};
  for(const [key,value] of Object.entries(settings)) {
    const previous=process.env[key];
    process.env[key]=value;
    t.after(()=>{if(previous===undefined)delete process.env[key];else process.env[key]=previous;});
  }
  const user=await registerUser({name:'Language Tester',email:'astrologer-voice-language@example.test',password:'local-test-password'});
  const session=await createSession(user.id);
  const requestVoice=createServer();
  const birth={day:15,month:3,year:1990,hour:10,min:0,lat:13,lon:80,tzone:5.5};
  const voiceTable={
    ta:{arjun:'gokul_ta_narration',lakshmi:'ishita',ananya:'priya',rishi:'vijay_ta_narration'},
    hi:{meera:'ishita_hi_social',arjun:'aditya_hi_conversational',lakshmi:'ritu_hi_customer_warm',
      ananya:'simran_hi_conversation',rishi:'ratan_hi_latenight_warm'},
    ml:{meera:'pooja',arjun:'shubh',lakshmi:'ritu_hi_customer_warm',ananya:'priya',rishi:'gokul_ta_narration'},
    te:{meera:'kavitha_te_conversation',arjun:'shubh',lakshmi:'pooja_te_conversation',ananya:'neha',rishi:'tarun_te_narration'}
  };
  const speechParts={ta:{script:/\p{Script=Tamil}/u,question:'என் ஜாதகத்தில் வேலை எப்படி இருக்கும்?',reply:'உங்கள் வேலைக்கு திட்டமிட்ட முயற்சி உதவும்.'},
    hi:{script:/\p{Script=Devanagari}/u,question:'मेरी कुंडली में काम के बारे में क्या दिखता है?',reply:'काम में योजनाबद्ध प्रयास आपके लिए मददगार रहेगा।'},
    ml:{script:/\p{Script=Malayalam}/u,question:'എന്റെ ജാതകത്തിൽ ജോലിയെക്കുറിച്ച് എന്താണ് കാണുന്നത്?',reply:'പത്താം ഭാവത്തിൽ ഗുരുവാണ്. ജോലിയിൽ ഒരു പുതിയ ചുമതലയെക്കുറിച്ച് ചോദിക്കൂ.'},
    te:{script:/\p{Script=Telugu}/u,question:'నా జాతకం ఉద్యోగం గురించి ఏం చెబుతోంది?',reply:'గురువు పదో భావంలో ఉన్నాడు. పనిలో కొత్త బాధ్యత గురించి అడిగి చూడండి.'}
  };
  const languagePrompt={ta:/natural, respectful spoken Tamil/,hi:/conversational Hindi as spoken in northern India/,
    ml:/conversational Malayalam as spoken in Kerala/,te:/conversational Telugu as spoken in Andhra Pradesh and Telangana/};
  const chartCue={ta:/ஜாதக/,hi:/कुंडली/,ml:/ജാതക/,te:/జాతక/};
  const elevenLabsVoices = {
    meera:settings.MEERA_VOICE_ID, arjun:'0DQ25G96RQLffyLzMyul', lakshmi:'7GwD65NoAsJJShugqiFp',
    ananya:'3ze0aLicNl581mxFuGeD', rishi:'Sxk6njaoa7XLsAFT7WcN'
  };
  let language, expectedSpeaker, expectedVoiceId, audioRequests;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    url=String(url);
    if(url.endsWith('/speech-to-text')) {
      assert.equal(options.body.get('language_code'),`${language}-IN`);
      return Response.json({transcript:speechParts[language].question});
    }
    if(url.endsWith('/planets')) return Response.json([{name:'Ascendant',sign:'Aries'},{name:'Moon',sign:'Virgo'}]);
    if(url.endsWith('/current_vdasha')) return Response.json({major:{planet:'Jupiter',start:'1-1-2023',end:'31-12-2038'}});
    const body=JSON.parse(options.body);
    if(url.endsWith('/messages')) {
      if(body.system.startsWith('Classify')) return Response.json({content:[{type:'text',text:'ASTROLOGY'}]});
      assert.match(body.system,languagePrompt[language]);
      return Response.json({content:[{type:'text',text:speechParts[language].reply}]});
    }
    if (url.startsWith('https://api.elevenlabs.io/')) {
      assert.ok(expectedVoiceId);
      assert.equal(new URL(url).pathname,`/v1/text-to-speech/${expectedVoiceId}`);
      assert.equal(body.language_code,language);
      assert.match(body.text,speechParts[language].script);
      if (audioRequests === 1) assert.match(body.text,chartCue[language]);
      if (audioRequests === 2) assert.doesNotMatch(body.text,chartCue[language]);
      audioRequests++;
      return new Response(`ID3 ${expectedSpeaker}`,{headers:{'Content-Type':'audio/mpeg'}});
    }
    assert.ok(url.endsWith('/text-to-speech'));
    assert.equal(expectedVoiceId,undefined);
    assert.equal(body.speaker,expectedSpeaker);
    assert.equal(body.language_code,`${language}-IN`);
    assert.equal(body.model,expectedSpeaker.includes('_')?'bulbul:v4-flash':'bulbul:v3');
    assert.equal(body.pace,undefined);
    assert.match(body.text,speechParts[language].script);
    if (audioRequests === 1) assert.match(body.text,chartCue[language]);
    if (audioRequests === 2) assert.doesNotMatch(body.text,chartCue[language]);
    audioRequests++;
    return Response.json({audios:[Buffer.from(`ID3 ${expectedSpeaker}`).toString('base64')]});
  });
  const request=(url,body,type='application/json')=>new Promise(resolve=>{
    const req=Readable.from(body?[Buffer.from(type==='application/json'?JSON.stringify(body):body)]:[]);
    Object.assign(req,{method:body?'POST':'GET',url,headers:{'content-type':type,'x-meera-language':language,
      cookie:`astrovaish_session=${session.token}`}});
    requestVoice.emit('request',req,{
      writeHead(status){this.status=status;},end(body){resolve({status:this.status,body});}
    });
  });
  for (const [locale,voices] of Object.entries(voiceTable)) {
    language=locale;
    for (const [specialist,speaker] of Object.entries(voices)) {
      expectedSpeaker=speaker;
      expectedVoiceId=elevenLabsVoices[specialist];
      audioRequests=0;
      const query=`?specialist=${specialist}&language=${locale}`;
      for (const line of ['greeting','checking','hold']) {
        const clip=await request('/api/ai-chat/voice/'+line+query);
        assert.equal(clip.status,200);
        assert.equal(String(clip.body),`ID3 ${speaker}`);
      }
      const transcribed=await request('/api/ai-chat/voice/transcribe'+query,'sample','audio/mp4');
      assert.equal(transcribed.status,200);
      const {question}=JSON.parse(transcribed.body);
      const answer=await request('/api/ai-chat',{birth,question,specialist,language:locale,voice:true});
      assert.equal(answer.status,200,String(answer.body));
      const {reply}=JSON.parse(answer.body);
      const audio=await request('/api/ai-chat/voice/reply'+query,{question,reply,language:locale});
      assert.equal(audio.status,200);
      assert.equal(String(audio.body),`ID3 ${speaker}`);
      assert.equal(audioRequests,4);
    }
  }
});
