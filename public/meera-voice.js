(() => {
  const panel = document.querySelector('#meera-voice');
  const iosAudioRouting = /AstrovaishIOS\/|iPhone|iPad|iPod/.test(navigator.userAgent);
  const nativeWebVoice = /AstrovaishAndroid\/[45]\b/.test(navigator.userAgent);
  const nativeHandsFree = nativeWebVoice || /AstrovaishAndroid\/3\b/.test(navigator.userAgent);
  const nativeRecording = nativeHandsFree || /AstrovaishAndroid\/2\b/.test(navigator.userAgent);
  const VoiceAudioContext = window.AudioContext || window.webkitAudioContext;
  const handsFree = nativeHandsFree || (!nativeRecording && Boolean(VoiceAudioContext));
  const canDetectSpeech = (!nativeRecording || nativeWebVoice) && Boolean(VoiceAudioContext &&
    window.AudioWorkletNode && navigator.mediaDevices?.getUserMedia);
  if (!panel || (!nativeRecording && (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== 'function'))) return;
  const start = document.querySelector('#meera-voice-start');
  const cancel = document.querySelector('#meera-voice-cancel');
  const status = document.querySelector('#meera-voice-status');
  const callPanel = document.querySelector('#meera-call');
  const callButton = document.querySelector('#meera-call-start');
  const callLabel = callButton.querySelector('span');
  const callIndicator = document.querySelector('#meera-call-indicator');
  const callState = document.querySelector('#meera-call-state');
  const callTimer = document.querySelector('#meera-call-timer');
  const resumeCall = document.querySelector('#meera-call-resume');
  const sendCall = document.querySelector('#meera-call-send');
  const callError = document.querySelector('#meera-call-error');
  let callTimerInterval;
  function stopCallTimer() {
    clearInterval(callTimerInterval);
    callTimerInterval = undefined;
    callTimer.hidden = true;
    callTimer.textContent = '';
  }
  function startCallTimer() {
    stopCallTimer();
    const connectedAt = performance.now();
    const update = () => {
      const seconds = Math.floor((performance.now()-connectedAt)/1000);
      const minutes = String(Math.floor(seconds/60)).padStart(2,'0');
      callTimer.textContent = `${minutes}:${String(seconds%60).padStart(2,'0')}`;
    };
    callTimer.setAttribute('aria-label',{en:'Elapsed call time',ta:'அழைப்பு நேரம்',hi:'कॉल का समय',ml:'കോൾ സമയം',te:'కాల్ సమయం'}[session.language]);
    update();
    callTimer.hidden = false;
    callTimerInterval = setInterval(update,1000);
  }
  const callSpecialist = () => session?.specialist ?? chatSpecialist;
  const callAstrologer = () => chatAstrologers.get(callSpecialist()) ?? activeAstrologer();
  const astrologerName = () => appLanguage.t(callAstrologer().name);
  const voiceUrl = (path = '', params = {}) => '/api/ai-chat/voice' + path + '?' +
    new URLSearchParams({specialist:callSpecialist(),...params});
  const callStates = {
    microphone:['Opening microphone','மைக்ரோஃபோன் திறக்கிறது','माइक्रोफ़ोन खुल रहा है','മൈക്രോഫോൺ തുറക്കുന്നു','మైక్రోఫోన్ తెరుచుకుంటోంది'],
    calling:[() => 'Calling ' + astrologerName(), 'அழைப்பு இணைகிறது','कॉल जुड़ रही है','കോൾ ബന്ധിപ്പിക്കുന്നു','కాల్ కలుస్తోంది'],
    listening:['Listening','கேட்கிறேன்','सुन रहे हैं','കേൾക്കുന്നു','వింటున్నాను'],
    checking:['Checking your chart','ஜாதகத்தைப் பார்க்கிறார்','कुंडली देख रहे हैं','ജാതകം നോക്കുന്നു','జాతకం చూస్తున్నాను'],
    preparing:['Preparing your reply','பதில் தயாராகிறது','जवाब तैयार हो रहा है','മറുപടി തയ്യാറാക്കുന്നു','సమాధానం సిద్ధమవుతోంది'],
    speaking:[() => astrologerName() + ' is speaking', 'பேசுகிறார்','बोल रहे हैं','സംസാരിക്കുന്നു','మాట్లాడుతున్నారు'],
    paused:['Ready to resume','தொடரத் தயார்','कॉल फिर शुरू करें','കോൾ തുടരാം','కాల్ కొనసాగించండి'],
    retry:['Question on hold','கேள்வி காத்திருக்கிறது','सवाल रुका हुआ है','ചോദ്യം കാത്തിരിക്കുന്നു','ప్రశ్న వేచి ఉంది'],
    playback:['Reply ready','பதில் தயார்','जवाब तैयार है','മറുപടി തയ്യാറാണ്','సమాధానం సిద్ధంగా ఉంది']
  };
  function setCallState(state, error='') {
    const locale = {en:0,ta:1,hi:2,ml:3,te:4}[session?.language] ?? 0;
    const label = callStates[state];
    callIndicator.hidden = !label;
    resumeCall.hidden = !['paused','retry','playback'].includes(state);
    resumeCall.textContent = (state==='retry' ? ['Retry answer','மீண்டும் முயல்க','फिर कोशिश करें','വീണ്ടും ശ്രമിക്കുക','మళ్లీ ప్రయత్నించండి']
      : state==='playback' ? ['Play reply','பதிலைக் கேட்க','जवाब सुनें','മറുപടി കേൾക്കുക','సమాధానం వినండి']
        : ['Resume call','அழைப்பைத் தொடர்க','कॉल जारी रखें','കോൾ തുടരുക','కాల్ కొనసాగించండి'])[locale];
    sendCall.hidden = state!=='listening';
    const sendLabel = ['Send question','கேள்வியை அனுப்புக','सवाल भेजें','ചോദ്യം അയയ്ക്കുക','ప్రశ్న పంపండి'][locale];
    sendCall.setAttribute('aria-label',sendLabel);
    sendCall.title = sendLabel;
    callIndicator.dataset.state = state ?? '';
    const localizedLabel = label?.[locale];
    callState.textContent = typeof localizedLabel === 'function' ? localizedLabel() : localizedLabel ?? '';
    callError.textContent = error;
    callError.hidden = !error;
    callPanel.hidden = !state && !error;
  }
  const ring = new Audio('/audio/meera-ringback.wav');
  ring.preload = 'none';
  const holdUrl = '/audio/astrovaish-call-hold.mp3?v=2';
  const holdFadeSeconds = 0.12;
  const endOfSpeechPauseMs = 5000;
  const speechFrameMs = 20;
  let connecting;
  let callDisplay;

  function setVoiceAudioMode(type) {
    if (!iosAudioRouting) return;
    try {
      const audio = navigator.audioSession;
      if (audio && audio.type!==type) audio.type=type;
    } catch { /* WebKit may not expose audio routing in every environment. */ }
  }

  function sendCallDisplayState(keepAwake) {
    try { window.astrovaishVoicePort?.postMessage(JSON.stringify({type:keepAwake ? 'voice-call-start' : 'voice-call-end'})); }
    catch { /* The Android page may be disconnecting. */ }
    try { window.webkit?.messageHandlers?.astrovaishCallDisplay?.postMessage(keepAwake); }
    catch { /* The iOS page may be disconnecting. */ }
  }

  function requestCallWakeLock(display) {
    if (!navigator.wakeLock || document.hidden || display.requesting || display.lock) return;
    display.requesting = true;
    navigator.wakeLock.request('screen').then(lock=>{
      if (callDisplay !== display || document.hidden) return lock.release();
      if (lock.released) return;
      display.lock = lock;
      lock.addEventListener('release',()=>{ if (display.lock === lock) display.lock = null; },{once:true});
    }).catch(()=>{ /* A native app can still keep its display awake. */ })
      .finally(()=>{ display.requesting = false; });
  }

  function keepCallDisplayAwake(keepAwake) {
    if (keepAwake && !document.hidden) {
      if (!callDisplay) callDisplay = {requesting:false,lock:null};
      sendCallDisplayState(true);
      requestCallWakeLock(callDisplay);
    } else if (callDisplay) {
      const {lock} = callDisplay;
      callDisplay = null;
      sendCallDisplayState(false);
      lock?.release().catch(()=>{});
    }
  }

  function markCall(active) {
    keepCallDisplayAwake(active);
    callButton.toggleAttribute('data-call-active',active);
    document.body.classList.toggle('chat-call-active',active);
    updateCallLabel(active);
    if (!active) {
      stopCallTimer();
      setCallState();
    }
  }

  function updateCallLabel(active = callButton.hasAttribute('data-call-active')) {
    callLabel.textContent = appLanguage.t(active ? 'End call' : 'Call');
    const label = active ? callLabel.textContent : appLanguage.t('Call {name}', {name:localizedAstrologerName()});
    callButton.title = label;
    callButton.setAttribute('aria-label', label);
  }
  updateCallLabel();
  document.addEventListener('astrovaish-display-language', () => updateCallLabel());

  const idleLabel = start.textContent;
  const owner = () => currentUser?.id;
  const onChat = () => location.pathname === '/chat' && owner() &&
    (!chatReportId() || activeProfileReport?.id === chatReportId());
  let active;
  let capability;
  let session;

  if (handsFree) {
    const field = document.querySelector('.ai-question-field');
    field.append(panel);
    field.after(status);
    status.classList.add('meera-voice-status');
    panel.classList.add('meera-voice-hands-free');
    start.setAttribute('aria-label','Start voice chat with ' + astrologerName());
    start.title = 'Start voice chat';
    start.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6"/></svg>';
    cancel.setAttribute('aria-label','End voice chat');
    cancel.title = 'End voice chat';
    cancel.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  }

  function releaseTurnMicrophone(turn,keepSession) {
    const stream = turn?.stream;
    if (!stream) return;
    turn.stream = null;
    if (keepSession && stream===session?.microphone) {
      for (const track of stream.getAudioTracks()) track.enabled=false;
    } else {
      if (stream===session?.microphone) session.microphone=null;
      for (const track of stream.getTracks()) track.stop();
    }
  }

  function requestMicrophone() {
    return navigator.mediaDevices.getUserMedia({
      audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false,channelCount:1},video:false
    });
  }

  function rememberMicrophone(opening,stream) {
    opening.microphone = stream;
    opening.usedMicrophone = true;
    for (const track of stream.getAudioTracks()) {
      track.addEventListener('ended',()=>{
        if (session!==opening || opening.microphone!==stream) return;
        opening.microphone = null;
        for (const remaining of stream.getTracks()) remaining.stop();
        if (opening.paid) endPaidCall(appLanguage.t('The microphone couldn’t start. Check that it’s on and available.'));
        else if (active?.stream===stream || !active) pauseForMicrophone();
      },{once:true});
    }
  }

  function stopSessionMicrophone() {
    const stream = session?.microphone;
    if (!stream) return;
    session.microphone=null;
    for (const track of stream.getTracks()) track.stop();
  }

  function pauseForMicrophone() {
    const inCall = Boolean(session?.call);
    const message = appLanguage.t(inCall ? 'Microphone paused. Tap Resume call to reconnect.'
      : 'Microphone paused. Tap the microphone to reconnect.');
    stopTurn(inCall);
    status.textContent = message;
    if (inCall) setCallState('paused',message);
  }

  function stopTurn(keepSession = false) {
    const turn = active;
    active = null;
    clearTimeout(turn?.timer);
    clearInterval(turn?.meter);
    turn?.controller.abort();
    stopHold(turn);
    if (turn?.port) {
      turn.port.removeEventListener('message', turn.receive);
      sendNativeCommand(turn,'voice-cancel');
    }
    if (turn?.recorder?.state === 'recording') turn.recorder.stop();
    releaseTurnMicrophone(turn,keepSession);
    if (!keepSession) {
      stopSessionMicrophone();
      setVoiceAudioMode('auto');
    } else if (!session?.microphone) {
      setVoiceAudioMode('playback');
    }
    turn?.audio?.pause();
    if (turn?.audioSource) {
      turn.audioSource.stop();
      turn.audioSource.disconnect();
    }
    if (turn?.url) URL.revokeObjectURL(turn.url);
    turn?.showReply?.();
    if (!keepSession) {
      websiteWallet.endCall();
      connecting?.abort();
      connecting = null;
      ring.pause();
      ring.currentTime = 0;
      markCall(false);
      session?.callAudio?.abort();
      session?.context?.close().catch(()=>{});
      session = null;
    }
    if (!handsFree) start.textContent = idleLabel;
    else {
      start.setAttribute('aria-label','Start voice chat with ' + astrologerName());
      start.title = 'Start voice chat';
      panel.classList.remove('meera-voice-speaking');
    }
    start.hidden = false;
    start.disabled = false;
    cancel.hidden = true;
    if (keepSession && session?.call) setCallState('paused');
  }

  function belongs(turn) {
    return active === turn && onChat() && owner() === turn.owner;
  }

  async function refresh() {
    if (!onChat()) {
      stopTurn();
      capability = null;
      panel.hidden = true;
      callPanel.hidden = true;
      callButton.hidden = true;
      status.textContent = '';
      return;
    }
    if (active && active.owner !== owner()) {
      stopTurn();
      status.textContent = '';
    }
    const user = owner();
    const specialist = chatSpecialist;
    if (capability?.user === user && capability.specialist === specialist) {
      panel.hidden = !capability.enabled;
      callButton.hidden = !capability.enabled;
      return;
    }
    const check = {user,specialist};
    capability = check;
    panel.hidden = true;
    callPanel.hidden = true;
    callButton.hidden = true;
    try {
      const {enabled} = await requestJson(voiceUrl());
      if (capability === check && onChat() && owner() === user) {
        check.enabled = enabled;
        panel.hidden = !enabled;
        callButton.hidden = !enabled;
      }
    } catch {
      if (capability === check) capability = null;
    }
  }

  function sendNativeCommand(turn,type) {
    try { turn.port.postMessage(JSON.stringify({type,id:turn.id})); }
    catch { return false; }
    return true;
  }

  function showListening() {
    if (session.call) setCallState('listening');
    if (!handsFree) {
      start.textContent = 'Send recording';
      start.disabled = false;
    }
    status.textContent = {ta:'தமிழில் பேசுங்கள்…',en:'Listening…',hi:'हिन्दी में बोलिए…',ml:'മലയാളത്തിൽ സംസാരിക്കൂ…',te:'తెలుగులో మాట్లాడండి…'}[session.language];
  }

  function watchForSpeech(turn) {
    const context = session.context;
    // The greeting and the microphone can acquire different Android audio routes.
    // Keep the context running when switching from playback to microphone input.
    if (context.state!=='running') context.resume().catch(()=>{});
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    const input = context.createMediaStreamSource(turn.stream);
    if (session.call && session.worklet && session.detector) {
      const opening = session;
      turn.recorder.addEventListener('stop',()=>turn.speechMeter?.release(),{once:true});
      Promise.all([opening.worklet,opening.detector]).then(([worklet,detector])=>{
        if (!belongs(turn) || turn.recorder.state!=='recording' || !worklet || !detector || lastSpeech) return;
        if (listenForSpeech(turn,input,detector)) {
          callPanel.dataset.recorder='web-speech';
          clearInterval(turn.meter);
          releaseAnalyser();
        }
      });
    }
    const silent = context.createGain();
    silent.gain.value = 0;
    input.connect(analyser);
    analyser.connect(silent);
    silent.connect(context.destination);
    const samples = new Float32Array(analyser.fftSize);
    const started = performance.now();
    let noise = .003;
    let consecutive = 0;
    let lastSpeech = 0;
    let speechLevel = 0;
    let steadySince = started;
    let previousLevel = 0;
    turn.meter = setInterval(() => {
      if (!belongs(turn) || turn.recorder.state!=='recording') return;
      analyser.getFloatTimeDomainData(samples);
      let power = 0;
      for (const sample of samples) power += sample * sample;
      const now = performance.now();
      const level = Math.sqrt(power/samples.length);
      // Let the floor catch up to a steady fan or road noise, while retaining
      // the changing levels of a spoken phrase.
      if (Math.abs(level-previousLevel)>Math.max(.0015,previousLevel*.16)) steadySince=now;
      previousLevel=level;
      const threshold = lastSpeech ? Math.max(.008,noise*2,speechLevel*.26) : Math.max(.013,noise*2.8);
      const steady = now-steadySince >= 640;
      if (level >= threshold && !steady) {
        if (++consecutive >= 2) {
          lastSpeech = now;
          speechLevel = speechLevel ? speechLevel*.94+level*.06 : level;
        }
      } else {
        consecutive = 0;
        noise += (Math.max(.001,level)-noise)*(steady ? .24 : .12);
      }
      if (lastSpeech && now-lastSpeech >= endOfSpeechPauseMs) turn.recorder.stop();
      if (!lastSpeech && now-started >= 12_000) {
        const keepCall=Boolean(session.call);
        stopTurn(keepCall);
        status.textContent = keepCall ? 'Resume the call when you’re ready to speak.'
          : 'Voice chat ended after a pause.';
      }
    },80);
    let analyserConnected=true;
    function releaseAnalyser() {
      if (!analyserConnected) return;
      analyserConnected=false;
      input.disconnect(analyser);
      analyser.disconnect();
      silent.disconnect();
    }
    turn.recorder.addEventListener('stop',releaseAnalyser,{once:true});
  }

  function listenForSpeech(turn,input,detector) {
    const context=session.context;
    let capture, handle, framePointer;
    try {
      const frameLength=Math.round(context.sampleRate*speechFrameMs/1000);
      const sourceRate=context.sampleRate;
      const sampleCount=320;
      handle=detector._fvad_new();
      framePointer=detector._malloc(sampleCount*2);
      if (!handle || !framePointer || detector._fvad_set_sample_rate(handle,16000)!==0 ||
          detector._fvad_set_mode(handle,3)!==0) throw new Error('Speech detector unavailable');
      capture=new window.AudioWorkletNode(context,'meera-interruption',{numberOfOutputs:0});
      input.connect(capture);
      const release=()=>{
        input.disconnect(capture);
        capture.port.onmessage=null;
        capture.port.close();
        capture.disconnect();
        detector._free(framePointer);
        detector._fvad_free(handle);
        turn.speechMeter=null;
      };
      turn.speechMeter={release};
      let speech=0, quiet=0, frames=0, spoke=false;
      capture.port.onmessage=({data})=>{
        if (!belongs(turn) || turn.recorder.state!=='recording' || data.length!==frameLength) return;
        // Average each group of input samples as it is resampled to 16 kHz.
        const pcm=detector.HEAP16;
        const offset=framePointer>>1;
        for (let i=0;i<sampleCount;i++) {
          const from=Math.floor(i*sourceRate/16000);
          const to=Math.min(data.length,Math.max(from+1,Math.floor((i+1)*sourceRate/16000)));
          let sum=0;
          for (let j=from;j<to;j++) sum+=data[j];
          pcm[offset+i]=Math.max(-32768,Math.min(32767,Math.round(sum*32768/(to-from))));
        }
        const voiced=detector._fvad_process(handle,framePointer,sampleCount)===1;
        frames++;
        if (voiced) {
          if (++speech>=5) {
            spoke=true;
            quiet=0;
          }
        } else {
          speech=0;
          quiet++;
        }
        if (spoke && quiet*speechFrameMs>=endOfSpeechPauseMs) turn.recorder.stop();
        else if (!spoke && frames>=600) {
          stopTurn(true);
          status.textContent='Resume the call when you’re ready to speak.';
        }
      };
      return true;
    } catch {
      capture?.disconnect();
      capture?.port.close();
      if (framePointer) detector._free(framePointer);
      if (handle) detector._fvad_free(handle);
      return false;
    }
  }

  function onReplyEnded(turn) {
    if (!belongs(turn)) return;
    turn.audioSource?.disconnect();
    turn.audioSource = null;
    status.textContent = '';
    const continueCall = handsFree || session?.call;
    stopTurn(continueCall);
    if (continueCall && !document.hidden && !aiSend.disabled) startTurn();
    else if (!session?.call) stopTurn();
  }

  function beginNativeRecording(turn) {
    const port = window.astrovaishVoicePort;
    if (!port) throw new Error('Recorder unavailable');
    turn.id = crypto.randomUUID();
    turn.port = port;
    if (session.call) callPanel.dataset.recorder='android';
    turn.receive = event => {
      const result = JSON.parse(event.data);
      if (result.id !== turn.id || !belongs(turn)) return;
      if (result.type === 'started') {
        turn.recording = true;
        if (session.call) turn.timer=setTimeout(sendRecording,27_000);
        showListening();
      } else if (result.type === 'recorded') {
        turn.recording = false;
        const bytes = Uint8Array.from(atob(result.value), char => char.charCodeAt(0));
        finish(turn,new Blob([bytes],{type:'audio/mp4'}));
      } else if (result.type === 'error') {
        const messages = {
          permission:'Allow microphone access in Android settings for Astrovaish.',
          short:'Record for a moment before sending.',
          silence:'Voice chat ended after a pause.'
        };
        const keepCall=Boolean(session.call);
        stopTurn(keepCall);
        status.textContent = messages[result.value] || 'The phone couldn’t record. Check that microphone access is on and try again.';
        if (keepCall && result.value!=='silence') setCallState('paused',status.textContent);
      }
    };
    port.addEventListener('message',turn.receive);
    port.start();
    if (!sendNativeCommand(turn,handsFree ? 'voice-listen' : 'voice-start')) throw new Error('Recorder unavailable');
  }

  function stopHold(turn) {
    stopHoldMusic(turn);
    if (turn?.holdSource) {
      const source=turn.holdSource;
      turn.holdSource=null;
      try { source.stop(); } catch {}
      source.disconnect();
    }
    if (turn?.holdAudio) {
      turn.holdAudio.pause();
      turn.holdAudio=null;
    }
    if (turn?.holdUrl) {
      URL.revokeObjectURL(turn.holdUrl);
      turn.holdUrl=null;
    }
  }

  async function holdForReply(turn, opening) {
    const {signal}=turn.controller;
    const context=opening.context;
    const cue = opening.cues[turn.followup ? 'hold' : 'checking'];
    const buffer=await cue.buffer;
    if (!belongs(turn) || turn.replyReady) return;
    if (buffer && context?.state==='running') {
      turn.cuePlaying = new Promise(resolve=>{
        const source=context.createBufferSource();
        source.buffer=buffer;
        source.connect(context.destination);
        const done=()=>{
          clearTimeout(timeout);
          signal.removeEventListener('abort',done);
          stopHold(turn);
          turn.cuePlaying=null;
          resolve();
        };
        const timeout=setTimeout(done,5000);
        turn.holdSource=source;
        source.addEventListener('ended',done,{once:true});
        signal.addEventListener('abort',done,{once:true});
        setCallState('speaking');
        source.start();
      });
      await turn.cuePlaying;
      if (!belongs(turn) || turn.replyReady) return;
    } else {
      const clip=await cue.clip;
      if (!belongs(turn) || turn.replyReady) return;
      if (clip) {
        turn.holdUrl=URL.createObjectURL(clip);
        const line=new Audio(turn.holdUrl);
        turn.holdAudio=line;
        turn.cuePlaying = new Promise(resolve=>{
          const timeout=setTimeout(()=>done(),5000);
          const done=()=>{
            clearTimeout(timeout);
            signal.removeEventListener('abort',done);
            turn.cuePlaying=null;
            resolve();
          };
          line.addEventListener('playing',()=>{if(belongs(turn)&&!turn.replyReady)setCallState('speaking');},{once:true});
          line.addEventListener('ended',done,{once:true});
          line.addEventListener('error',done,{once:true});
          signal.addEventListener('abort',done,{once:true});
          line.play().catch(done);
        });
        await turn.cuePlaying;
        stopHold(turn);
      }
    }
    await playHoldMusic(turn,opening);
  }

  function stopHoldMusic(turn,fade=false) {
    const music=turn?.holdMusic;
    if (!music) return;
    turn.holdMusic=null;
    if (music.audio) {
      music.audio.pause();
      return;
    }
    const {context,source,gain}=music;
    const now=context.currentTime;
    if (fade && context.state==='running') {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,holdFadeSeconds/5);
      source.stop(now+holdFadeSeconds);
      return holdFadeSeconds;
    }
    source.stop();
    return 0;
  }

  async function playHoldMusic(turn,opening) {
    const buffer=await opening.holdBuffer;
    if (!belongs(turn) || turn.replyReady) return;
    setCallState(turn.followup ? 'preparing' : 'checking');
    const context=opening.context;
    if (buffer && context?.state==='running') {
      const source=context.createBufferSource();
      const gain=context.createGain();
      source.buffer=buffer;
      source.loop=true;
      source.connect(gain);
      gain.connect(context.destination);
      gain.gain.setValueAtTime(0,context.currentTime);
      gain.gain.linearRampToValueAtTime(1,context.currentTime+0.18);
      source.addEventListener('ended',()=>{source.disconnect();gain.disconnect();},{once:true});
      source.start();
      turn.holdMusic={context,source,gain};
      return;
    }
    const audio=new Audio(holdUrl);
    audio.loop=true;
    turn.holdMusic={audio};
    await audio.play().catch(()=>{});
  }

  function finish(turn,clip) {
    clearTimeout(turn.timer);
    clearInterval(turn.meter);
    if (!belongs(turn) || turn.finishing) return;
    releaseTurnMicrophone(turn,true);
    // iOS keeps the approved track muted between turns. Changing audio sessions here can interrupt it.
    if (!session?.microphone) setVoiceAudioMode('playback');
    turn.finishing=true;
    turn.clip=clip;
    turn.question=null;
    turn.reply=null;
    turn.file=null;
    return answerTurn(turn);
  }

  async function answerTurn(turn) {
    if (!belongs(turn) || turn.processing) return;
    turn.processing=true;
    start.disabled = true;
    status.textContent = 'Understanding your question…';
    const opening=session;
    turn.replyReady=false;
    if (opening.call) {
      turn.followup ??= opening.answered;
      setCallState(turn.followup ? 'preparing' : 'checking');
      if (!turn.acknowledged && turn.clip?.size) {
        turn.acknowledged=true;
        holdForReply(turn,opening).catch(()=>stopHold(turn));
      } else playHoldMusic(turn,opening).catch(()=>{});
    }
    try {
      const language = opening.language;
      if (!turn.question) {
        const {question}=await requestJson(voiceUrl('/transcribe'),{
          method:'POST',headers:{'X-Meera-Language':language,...websiteWallet.sessionHeaders(true)},body:turn.clip,
          signal:AbortSignal.any([turn.controller.signal,AbortSignal.timeout(25_000)])
        });
        if (!belongs(turn)) return;
        if (typeof question!=='string' || !question.trim()) throw new Error('I didn’t catch that. Please try again.');
        turn.question=question;
        turn.clip=null;
      }
      if (!turn.reply) {
        status.textContent = astrologerName() + ' is preparing your reply…';
        const signal=AbortSignal.any([turn.controller.signal,AbortSignal.timeout(90_000)]);
        turn.reply=await sendAiQuestion(turn.question,language,true,signal,reveal => {
          turn.showReply = reveal;
        });
        if (!belongs(turn)) return;
        if (!turn.reply) throw new Error('The answer was unavailable. Please try again.');
        opening.answered=true;
      }
      if (!turn.file) {
        const response = await fetch(voiceUrl('/reply'),{
          method:'POST',headers:{'Content-Type':'application/json',...websiteWallet.sessionHeaders(true)},
          body:JSON.stringify({question:turn.question,reply:turn.reply,language,reportId:opening.reportId}),
          signal:AbortSignal.any([turn.controller.signal,AbortSignal.timeout(35_000)])
        });
        if (!response.ok) {
          const details=await response.json().catch(()=>null);
          throw new Error(details?.error || 'Audio is unavailable. You can read the reply in Chat.');
        }
        turn.file=await response.blob();
        if (!turn.file.size) {
          turn.file=null;
          throw new Error('The recording was empty. You can read the reply in Chat.');
        }
      }
      turn.replyReady=true;
      await turn.cuePlaying;
      if (!belongs(turn)) return;
      if (session.context) {
        try {
          const context = session.context;
          if (context.state!=='running') await context.resume();
          const buffer = await context.decodeAudioData(await turn.file.arrayBuffer());
          if (!belongs(turn)) return;
          const source = context.createBufferSource();
          source.buffer = buffer;
          // Keep the microphone closed while playing a reply so speaker echo
          // cannot interrupt the astrologer or change the device audio route.
          source.connect(context.destination);
          source.addEventListener('ended',()=>onReplyEnded(turn),{once:true});
          const fade=stopHoldMusic(turn,true) ?? 0;
          if (fade) await new Promise(resolve=>setTimeout(resolve,fade*1000));
          if (!belongs(turn)) { source.disconnect(); return; }
          turn.audioSource = source;
          showSpeaking();
          source.start();
          return;
        } catch {
          if (!belongs(turn)) return;
        }
      }
      stopHold(turn);
      turn.url = URL.createObjectURL(turn.file);
      turn.audio = new Audio(turn.url);
      turn.audio.addEventListener('ended',()=>onReplyEnded(turn),{once:true});
      if (handsFree || session.call) {
        turn.audio.addEventListener('error',() => {
          if (!belongs(turn)) return;
          turn.showReply?.();
          if (session.call) {
            URL.revokeObjectURL(turn.url);
            turn.url=null;
            turn.audio=null;
            turn.file=null;
            setCallState('retry','The audio couldn’t play. The reply is in Chat.');
          } else {
            stopTurn();
            status.textContent = 'The audio couldn’t play. The reply is in Chat.';
          }
        },{once:true});
        await turn.audio.play();
        if (belongs(turn)) showSpeaking();
        return;
      }
      start.textContent = 'Play reply';
      start.disabled = false;
      try {
        await turn.audio.play();
        if (belongs(turn)) {
          start.textContent = 'Pause reply';
          status.textContent = '';
        }
      } catch {
        if (belongs(turn)) status.textContent = 'Tap Play reply to listen.';
      }
    } catch (error) {
      turn.replyReady=true;
      await turn.cuePlaying;
      if (!belongs(turn)) return;
      stopHold(turn);
      turn.showReply?.();
      const problem=error.name==='TimeoutError' ? astrologerName() + ' took too long to respond. Please try again.'
        : error.message || 'Voice is temporarily unavailable.';
      if (session?.call) {
        if (turn.audio) {
          setCallState('playback','Tap Play reply to listen.');
          start.hidden=false;
          start.disabled=false;
          start.setAttribute('aria-label','Play reply');
          start.title='Play reply';
        } else if (problem.startsWith('You have reached today’s')) {
          stopTurn(true);
          setCallState('paused',problem);
          resumeCall.hidden=true;
          start.disabled=true;
        } else if (!turn.question && (!turn.clip?.size || problem.includes('didn’t catch that'))) {
          stopTurn(true);
          setCallState('paused',problem);
        } else {
          setCallState('retry',problem);
        }
        status.textContent=problem;
        return;
      }
      status.textContent = problem;
      stopTurn();
    } finally {
      turn.processing=false;
    }
  }

  function showSpeaking() {
    if (session?.call) setCallState('speaking');
    status.textContent = astrologerName() + ' is speaking…';
    start.hidden = false;
    start.disabled = false;
    start.setAttribute('aria-label','Interrupt and speak');
    start.title = 'Interrupt and speak';
    if (!handsFree && session?.call) start.textContent = 'Interrupt and speak';
    panel.classList.add('meera-voice-speaking');
  }

  async function openSession(call=false) {
    const preferred = aiLanguage.value==='auto' ? accountPreferences?.language ?? activeProfileReport?.language ?? appLanguage.current : aiLanguage.value;
    const language = ['en','ta','hi','ml','te'].includes(preferred) ? preferred : 'ta';
    const opening = session = {language,call,answered:false,specialist:chatSpecialist,reportId:activeProfileReport?.id};
    setVoiceAudioMode('playback');
    if (VoiceAudioContext && (call || (handsFree && !nativeRecording) || (canDetectSpeech && nativeWebVoice))) {
      try {
        opening.context = new VoiceAudioContext();
        if (canDetectSpeech && opening.context.audioWorklet) {
          opening.worklet = opening.context.audioWorklet.addModule('/meera-interruption.js?v=1')
            .then(()=>true,()=>false);
          if (call) {
            opening.detector=import('/vendor/fvad.js').then(({default:load})=>load()).catch(()=>null);
          }
        }
        await opening.context.resume();
      } catch {
        if (session !== opening) return false;
        if (!nativeRecording) {
          stopTurn();
          status.textContent = 'Couldn’t start voice chat. Please try again.';
          return false;
        }
        session?.context?.close().catch(()=>{});
        if (session) {
          session.context = null;
          opening.worklet = null;
        }
      }
    }
    return session === opening && Boolean(onChat());
  }

  function ringDelay(signal) {
    return new Promise(resolve=>{
      const done=()=>{clearTimeout(timeout);signal.removeEventListener('abort',done);resolve();};
      const timeout=setTimeout(done,2050);
      if(signal.aborted) done();
      else signal.addEventListener('abort',done,{once:true});
    });
  }

  const endPaidCall = error=>{
    stopTurn();
    status.textContent = error;
    setCallState(null,error);
  };

  callButton.addEventListener('click',startCall);

  async function startCall() {
    if (!onChat()) return;
    if (session?.call || connecting) {
      stopTurn();
      status.textContent = '';
      return;
    }
    if (session || active || aiSend.disabled) return;
    const specialist = chatSpecialist;
    let approval;
    try {
      approval = await websiteWallet.approveCall(specialist);
    } catch (error) {
      endPaidCall(error.message);
      return;
    }
    if (!approval || !onChat() || specialist!==chatSpecialist || session || connecting) return;
    const controller = new AbortController();
    connecting = controller;
    status.textContent = 'Calling ' + astrologerName() + '…';
    markCall(true);
    const ready = openSession(true);
    if (session) setCallState('calling');
    if (!session || controller.signal.aborted) return;
    ring.currentTime=0;
    ring.play().catch(()=>{});
    const {signal}=controller;
    const opening=session;
    opening.callAudio=new AbortController();
    const callAudioSignal=opening.callAudio.signal;
    const promptQuery = {v:opening.specialist==='ananya' ? '10' : '6',language:opening.language};
    if (opening.reportId) promptQuery.report = opening.reportId;
    const greeting = fetch(voiceUrl('/greeting',promptQuery),{signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])})
      .then(response=>response.ok?response.blob():null,()=>null);
    opening.cues = Object.fromEntries(['checking','hold'].map(line => {
      const clip = fetch(voiceUrl('/'+line,promptQuery),{signal:AbortSignal.any([callAudioSignal,AbortSignal.timeout(8500)])})
        .then(response=>response.ok?response.blob():null,()=>null);
      const buffer = Promise.all([ready,clip]).then(([opened,file])=>opened && file && opening.context
        ? file.arrayBuffer().then(bytes=>opening.context.decodeAudioData(bytes)) : null).catch(()=>null);
      return [line,{clip,buffer}];
    }));
    if (opening.context) opening.holdBuffer=fetch(holdUrl,{signal:AbortSignal.any([callAudioSignal,AbortSignal.timeout(5000)])})
      .then(response=>response.ok?response.arrayBuffer():null)
      .then(bytes=>bytes && opening.context?opening.context.decodeAudioData(bytes):null).catch(()=>null);
    try {
      const [opened,clip] = await Promise.all([ready,greeting,ringDelay(signal)]);
      if (signal.aborted || session!==opening) return;
      if (!opened || !clip?.size) throw new Error('The greeting is unavailable.');
      ring.pause();
      const context = opening.context;
      const buffer = context ? await context.decodeAudioData(await clip.arrayBuffer()) : null;
      if (signal.aborted || session!==opening) return;
      try {
        if (!approval.free) {
          setCallState('microphone');
          setVoiceAudioMode('play-and-record');
          const stream = await requestMicrophone();
          if (signal.aborted || session!==opening) {
            for (const track of stream.getTracks()) track.stop();
            return;
          }
          const tracks = stream.getAudioTracks();
          if (!tracks.some(track=>track.readyState==='live')) {
            for (const track of stream.getTracks()) track.stop();
            throw new Error(appLanguage.t('The microphone couldn’t start. Check that it’s on and available.'));
          }
          for (const track of tracks) track.enabled = false;
          opening.paid = true;
          rememberMicrophone(opening,stream);
        }
        if (!await websiteWallet.connectCall(approval,signal,endPaidCall)) {
          if (session===opening) stopTurn();
          return;
        }
      } catch (error) {
        if (session===opening) {
          endPaidCall(error.name==='NotAllowedError'
            ? appLanguage.t('The browser couldn’t open the microphone. Check site and device permissions.') : error.message);
        }
        return;
      }
      if (signal.aborted || session!==opening) return;
      connecting = null;
      const turn = {owner:owner(),controller,chunks:[]};
      active = turn;
      cancel.hidden = false;
      status.textContent = astrologerName() + ' answered…';
      if (context) {
        const source=context.createBufferSource();
        source.buffer=buffer;
        source.connect(context.destination);
        turn.audioSource=source;
        source.addEventListener('ended',()=>onReplyEnded(turn),{once:true});
        source.start();
        startCallTimer();
        showSpeaking();
      } else {
        turn.url=URL.createObjectURL(clip);
        turn.audio=new Audio(turn.url);
        turn.audio.addEventListener('ended',()=>onReplyEnded(turn),{once:true});
        await turn.audio.play();
        if (belongs(turn)) {
          startCallTimer();
          showSpeaking();
        }
      }
    } catch (error) {
      if(signal.aborted) return;
      stopTurn();
      status.textContent = astrologerName() + ' could not answer the call. Please try again.';
    }
  }

  start.addEventListener('click',async () => {
    if (!onChat() || connecting) return;
    if ((handsFree || session?.call) && (active?.audioSource || (active?.audio && !active.audio.paused))) {
      stopTurn(true);
      startTurn({reconnect:true});
      return;
    }
    if (active?.audio) {
      const turn = active;
      if (turn.audio.paused) {
        try {
          await turn.audio.play();
          if (belongs(turn)) {
            if (handsFree || session.call) showSpeaking();
            else {
              start.textContent = 'Pause reply';
              status.textContent = '';
            }
          }
        } catch {
          if (belongs(turn)) {
            status.textContent = 'Couldn’t play the reply.';
            if (session.call && turn.audio) setCallState('playback',status.textContent);
          }
        }
      } else {
        turn.audio.pause();
        start.textContent = 'Play reply';
      }
      return;
    }
    if (sendRecording()) return;
    if (!active && session && !aiSend.disabled) {
      startTurn({reconnect:true});
      return;
    }
    if (!active && !session && !aiSend.disabled) {
      if (websiteWallet.isCallBilled()) {
        await startCall();
        return;
      }
      if (!await openSession()) return;
      if (session && onChat() && !active) startTurn();
      else stopTurn();
    }
  });

  function sendRecording() {
    const turn=active;
    if (!turn || turn.finishing) return false;
    if (turn.recorder?.state === 'recording') turn.recorder.stop();
    else if (turn.recording) {
      start.disabled = true;
      if (!sendNativeCommand(turn,'voice-finish')) {
        const keepCall=Boolean(session.call);
        stopTurn(keepCall);
        status.textContent = 'The recording was interrupted. Try speaking again.';
        if (keepCall) setCallState('paused',status.textContent);
        return true;
      }
      turn.recording=false;
    } else return false;
    if (session.call && !turn.finishing) setCallState(session.answered ? 'preparing' : 'checking');
    return true;
  }

  async function startTurn({reconnect=false}={}) {
    const opening = session;
    if (!opening) return;
    const retained = opening.microphone?.getAudioTracks().some(track=>track.readyState==='live');
    if (opening.usedMicrophone && !retained && !reconnect) {
      pauseForMicrophone();
      return;
    }
    const turn = {owner:owner(),controller:new AbortController(),chunks:[]};
    active = turn;
    start.disabled = true;
    start.hidden = handsFree;
    cancel.hidden = false;
    status.textContent = handsFree ? 'Opening microphone…' : 'Allow microphone access to speak.';
    if (opening.call) setCallState('microphone');
    // Current Android WebViews can detect pauses from the same noise-suppressed
    // stream they record. Older builds keep their native microphone bridge.
    const useWebRecorder = !nativeRecording || (session.context &&
      navigator.mediaDevices?.getUserMedia && typeof MediaRecorder === 'function');
    try {
      if (!useWebRecorder) {
        beginNativeRecording(turn);
        return;
      }
      setVoiceAudioMode('play-and-record');
      const stream = retained ? opening.microphone : await requestMicrophone();
      if (!belongs(turn) || session!==opening) {
        if (!retained) for (const track of stream.getTracks()) track.stop();
        return;
      }
      turn.stream = stream;
      if (!retained && iosAudioRouting && (opening.call || handsFree)) rememberMicrophone(opening,stream);
      for (const track of stream.getAudioTracks()) track.enabled = true;
      const formats = iosAudioRouting
        ? ['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus']
        : ['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
      const preferred = formats
        .find(type => MediaRecorder.isTypeSupported(type));
      try {
        turn.recorder = new MediaRecorder(turn.stream,{mimeType:preferred,audioBitsPerSecond:32000});
      } catch {
        turn.recorder = new MediaRecorder(turn.stream);
      }
      const recorder=turn.recorder;
      recorder.addEventListener('dataavailable',event => { if (turn.recorder===recorder && event.data.size) turn.chunks.push(event.data); });
      recorder.addEventListener('stop',() => {
        if (turn.recorder!==recorder) return;
        const type = recorder.mimeType || turn.chunks[0]?.type;
        finish(turn,new Blob(turn.chunks,{type}));
      },{once:true});
      recorder.addEventListener('error',() => {
        if (!belongs(turn) || turn.recorder!==recorder) return;
        const keepCall=Boolean(session.call);
        stopTurn(keepCall);
        status.textContent = 'Couldn’t record the question.';
        if (keepCall) setCallState('paused',status.textContent);
      });
      recorder.start();
      if (session.call) callPanel.dataset.recorder='web';
      if (session.call || handsFree) watchForSpeech(turn);
      // Leave room for recorder padding below the transcription service limit.
      turn.timer = setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); },28_000);
      showListening();
    } catch (error) {
      if (!belongs(turn)) return;
      if (useWebRecorder && nativeRecording && window.astrovaishVoicePort) {
        clearInterval(turn.meter);
        const recorder=turn.recorder;
        turn.recorder=null;
        if (recorder?.state==='recording') recorder.stop();
        turn.stream?.getTracks().forEach(track=>track.stop());
        turn.chunks.length=0;
        try {
          beginNativeRecording(turn);
          return;
        } catch {
          // The bridge may have been disconnected while the WebView started.
        }
      }
      status.textContent = !useWebRecorder ? 'The recorder is unavailable. Reopen Chat and try again.'
        : turn.stream ? 'This browser couldn’t record audio. You can still type your question.'
          : error.name === 'NotAllowedError' ? nativeWebVoice
            ? 'Allow microphone access for Astrovaish in Android Settings, then try again.'
            : /AstrovaishIOS\//.test(navigator.userAgent)
              ? 'Allow microphone access for Astrovaish in iPhone Settings, then try again.'
              : 'The browser couldn’t open the microphone. Check site and device permissions.'
            : 'The microphone couldn’t start. Check that it’s on and available.';
      stopTurn();
    }
  }

  resumeCall.addEventListener('click',()=>{
    if (!onChat() || !session?.call) return;
    if (active?.audio?.paused) start.click();
    else if (active && (active.clip || active.question)) answerTurn(active);
    else if (!active && !aiSend.disabled) startTurn({reconnect:true});
  });
  sendCall.addEventListener('click',sendRecording);
  cancel.addEventListener('click',() => { stopTurn(); status.textContent = ''; });
  document.addEventListener('astrovaish-astrologer-change',() => { stopTurn(); status.textContent = ''; });
  document.addEventListener('astrovaish-astrologer-selected',() => {
    markCall(false);
    start.setAttribute('aria-label','Start voice chat with ' + astrologerName());
    refresh();
  });
  document.addEventListener('astrovaish-report-context-change',() => {
    stopTurn();
    status.textContent = '';
    refresh();
  });
  document.addEventListener('meera-typed-turn',() => { if (session) { stopTurn(); status.textContent = ''; } });
  aiLanguage.addEventListener('change',() => {
    if (session) { stopTurn(); status.textContent = ''; }
    refresh();
  });
  document.addEventListener('predictions-account',() => { capability = null; refresh(); });
  document.addEventListener('predictions-route',refresh);
  window.addEventListener('astrovaish-voice-port-ready',()=>{
    if (callDisplay && onChat() && !document.hidden) sendCallDisplayState(true);
  });
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && (connecting || session?.call || (active && (handsFree || active.recorder || active.recording)))) {
      stopTurn();
      status.textContent = '';
    }
    if (callDisplay && !document.hidden) requestCallWakeLock(callDisplay);
  });
  window.addEventListener('pagehide',()=>stopTurn());
  window.addEventListener('astrovaish-chat-background',() => {
    stopTurn();
    status.textContent = '';
  });
  refresh();
})();
