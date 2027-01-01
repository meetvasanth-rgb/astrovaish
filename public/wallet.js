const websiteWallet = (() => {
  const dialog = document.querySelector('#wallet-dialog');
  const consent = document.querySelector('#wallet-session-consent');
  const panel = document.querySelector('#account-wallet');
  const button = document.querySelector('#chat-wallet');
  const state = document.querySelector('#wallet-status');
  const balance = document.querySelector('#wallet-balance');
  const activity = document.querySelector('#wallet-activity');
  const packs = document.querySelector('#wallet-packs');
  const meter = document.querySelector('#chat-wallet-meter');
  const meterTitle = document.querySelector('#chat-wallet-countdown-label');
  const meterCountdown = document.querySelector('#chat-wallet-countdown');
  const meterDeduction = document.querySelector('#chat-wallet-deduction');
  const meterBalance = document.querySelector('#chat-wallet-balance');
  const endChatButton = document.querySelector('#end-chat-session');
  const endChatStatus = document.querySelector('#end-chat-status');
  const callWallet = document.querySelector('#meera-call-wallet');
  let endingChat;
  let endedMeterKey;
  let meterKey;
  let meterRequest;
  let meterReading;
  let meterTimer;
  let active = false;
  let callsBilled = false;
  let paying = false;
  let chat;
  let call;
  let selectedTopup;
  let askPromise;
  const localeAmount = paise=>new Intl.NumberFormat(appLanguage.current,{style:'currency',currency:'INR',
    minimumFractionDigits:0,maximumFractionDigits:2}).format(paise/100);
  const post = (path,data,options={})=>requestJson(path,{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(data),...options});

  function setMeterText(element,text) {
    if (element.textContent!==text) element.textContent=text;
  }

  function chatSessionId() {
    return chat && chat.owner+'|'+chat.specialist===meterKey ? chat.id : meterReading?.sessionId;
  }

  function drawChatMeter() {
    clearTimeout(meterTimer);
    meter.hidden = !meterKey;
    if (!meterKey) return;
    endChatButton.hidden = !chatSessionId();
    endChatButton.disabled = endingChat?.key===meterKey;
    const endLabel = appLanguage.t('End chat');
    endChatButton.title = endLabel;
    endChatButton.setAttribute('aria-label',endLabel);
    const elapsed=Math.max(0,(meterReading?.elapsedSeconds??0)+Math.floor((performance.now()-(meterReading?.loadedAt??performance.now()))/1000));
    const seconds = Math.max(0,Math.ceil(((meterReading?.until ?? 0)-performance.now())/1000));
    meterCountdown.hidden = seconds===0;
    const title = seconds ? 'Time left this minute' : endedMeterKey===meterKey ? 'Chat ended'
      : meterReading ? 'No active minute' : 'Checking chat time…';
    setMeterText(meterTitle,(chatSessionId()?`${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')} · `:'')+appLanguage.t(title));
    if (seconds) {
      setMeterText(meterCountdown,`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`);
      if (!document.hidden) meterTimer = setTimeout(drawChatMeter,250);
    }
    meterDeduction.hidden = !Number.isInteger(meterReading?.deducted);
    if (!meterDeduction.hidden) {
      setMeterText(meterDeduction,appLanguage.t('Last deduction {amount}',{amount:localeAmount(meterReading.deducted)}));
    }
    meterBalance.hidden = !Number.isInteger(meterReading?.balance);
    if (!meterBalance.hidden) {
      const low=meterReading.balance<(astrologerRates?.[chatSpecialist]?.chatPaise??0)&&!(chatSpecialist==='meera'&&meterReading.bonusMinutes>0);
      meterBalance.classList.toggle('wallet-low-balance',low);
      setMeterText(meterBalance,appLanguage.t('Wallet balance {amount}',{amount:localeAmount(meterReading.balance)})+(low?' · '+appLanguage.t('Wallet balance is too low. Add credits to continue.'):''));
    }
  }

  function refreshChatMeter({reload=false,replace=false}={}) {
    const key = active && currentUser && location.pathname==='/chat'
      ? currentUser.id+'|'+chatSpecialist : null;
    const changed = key!==meterKey;
    if (changed || replace) {
      meterRequest?.abort();
      meterRequest = null;
    }
    if (changed) {
      meterKey = key;
      endedMeterKey = null;
      meterReading = null;
      setMeterText(meterDeduction,'');
      setMeterText(meterBalance,'');
    }
    drawChatMeter();
    if (!key || document.hidden || meterRequest || (!changed && !reload)) return;
    const controller = new AbortController();
    meterRequest = controller;
    const params = new URLSearchParams({specialist:chatSpecialist});
    requestJson('/api/wallet/chat-window?'+params,{signal:controller.signal}).then(reading=>{
      if (meterKey!==key || controller.signal.aborted) return;
      if (reading.sessionId) endedMeterKey = null;
      meterReading = {...reading,loadedAt:performance.now(),until:performance.now()+reading.remainingMs};
      drawChatMeter();
    }).catch(()=>{
      if (meterKey===key && !controller.signal.aborted && !meterReading) {
        meter.hidden=true;
      }
    }).finally(()=>{
      if (meterRequest===controller) meterRequest=null;
    });
  }

  async function endChat() {
    const id = chatSessionId();
    if (!id || !meterKey || endingChat) return;
    const ending = endingChat = {key:meterKey};
    setMeterText(endChatStatus,'');
    drawChatMeter();
    try {
      await post('/api/wallet/sessions/end',{id},{keepalive:true});
      if (chat?.id===id) chat = null;
      if (meterKey===ending.key) {
        endedMeterKey = meterKey;
        meterReading = {...meterReading,sessionId:null,until:0};
        setMeterText(endChatStatus,appLanguage.t('Chat ended'));
        refreshChatMeter({reload:true,replace:true});
      }
    } catch {
      if (meterKey===ending.key) message(aiMessage,appLanguage.t('Couldn’t end chat. Try again.'),'error');
    } finally {
      endingChat = null;
      drawChatMeter();
    }
  }

  function watchChatMeter() {
    if (!active) return;
    refreshChatMeter();
    const key = meterKey;
    const timer = setInterval(()=>{
      if (key!==meterKey || (meterReading?.until ?? 0)>performance.now()+2000) clearInterval(timer);
      else refreshChatMeter({reload:true});
    },1200);
    return ()=>{
      clearInterval(timer);
      if (key===meterKey) refreshChatMeter({reload:true,replace:true});
    };
  }

  function showWallet() {
    return withVerifiedAccount(async ()=>{
      if (!active) return;
      if (!dialog.open) dialog.showModal();
      message(state);
      await updateWallet();
    });
  }

  async function updateWallet() {
    const owner = currentUser;
    if (!owner) return;
    try {
      const wallet = await requestJson('/api/wallet');
      if (owner!==currentUser) return;
      balance.textContent = appLanguage.t('Wallet balance {amount}',{amount:localeAmount(wallet.balance)})+(wallet.bonusMinutes? ' · '+(window.AstrovaishLaunch?.bonusLabel(wallet.bonusMinutes)??`${wallet.bonusMinutes} Meera text-chat minutes included`):'');
      packs.replaceChildren(...wallet.packs.map(amount=>{
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = appLanguage.t('Add {amount}',{amount:localeAmount(amount)});
        button.disabled = paying;
        button.addEventListener('click',()=>buy(amount));
        return button;
      }));
      activity.replaceChildren(...wallet.activity.map(entry=>{
        const line = document.createElement('li');
        const label = document.createElement('span');
        const {name} = chatAstrologers.get(entry.specialist) ?? {};
        const bonus=entry.kind==='chat'&&entry.delta===0&&entry.specialist==='meera';
        const kind = {topup:'Credits added',refund:'Credits refunded',chat:'Chat with {name}',call:'Call with {name}'}[entry.kind];
        label.textContent = bonus ? (window.AstrovaishLaunch?.bonusLabel(1)??'Included Meera chat minute') : appLanguage.t(kind,{name:name ? appLanguage.t(name) : ''});
        const amount = document.createElement('strong');
        amount.textContent = (entry.delta>0 ? '+' : '')+localeAmount(entry.delta);
        const date = document.createElement('time');
        date.dateTime = entry.createdAt;
        date.textContent = new Intl.DateTimeFormat(appLanguage.current,{dateStyle:'medium',timeStyle:'short'}).format(new Date(entry.createdAt));
        line.append(label,amount,date);
        if(entry.kind==='topup'&&/^credit:[a-f0-9-]{36}$/i.test(entry.reference??'')){const receipt=document.createElement('a');receipt.href='/api/wallet/topups/'+entry.reference.slice(7)+'/receipt';receipt.target='_blank';receipt.rel='noopener';receipt.textContent=appLanguage.t('Payment receipt');line.append(receipt);}
        return line;
      }));
    } catch (error) {
      if (owner===currentUser) message(state,error.message,'error');
    }
  }

  async function buy(amount) {
    if (paying || !currentUser) return;
    paying = true;
    for (const button of packs.querySelectorAll('button')) button.disabled = true;
    const owner = currentUser;
    const key = 'astrovaish:wallet-order:'+owner.id+':'+amount;
    try {
      try { selectedTopup = JSON.parse(localStorage.getItem(key)) ?? selectedTopup; } catch {}
      if (selectedTopup?.owner!==owner.id || selectedTopup.amount!==amount) {
        selectedTopup = {id:crypto.randomUUID(),owner:owner.id,amount};
        try { localStorage.setItem(key,JSON.stringify(selectedTopup)); } catch {}
      }
      message(state,appLanguage.t('Preparing wallet checkout…'));
      let result = await post('/api/wallet/topups',{id:selectedTopup.id,amount});
      if (owner!==currentUser) return;
      const path = '/api/wallet/topups/'+selectedTopup.id;
      if (result.status==='checkout') {
        dialog.close();
        result = await openRazorpayCheckout(result,{path,status:state});
        if (owner!==currentUser) return;
        dialog.showModal();
      }
      if (result?.status==='payment_pending') {
        result = await requestJson(path);
      }
      if (result?.status==='credited' || result?.status==='refunded') {
        selectedTopup = null;
        try { localStorage.removeItem(key); } catch {}
      }
      message(state,appLanguage.t(result?.status==='credited' ? 'Credits added to your wallet.'
        : result?.status==='refunded' ? 'This payment was refunded.'
        : result ? 'Payment confirmation is pending. Select the same amount to check again.'
        : 'Checkout closed. Select the same amount to resume.'));
    } catch (error) {
      if (owner===currentUser) {
        if (!dialog.open) dialog.showModal();
        message(state,error.message,'error');
      }
    } finally {
      paying = false;
      if (owner===currentUser) {
        await updateWallet();
        refreshChatMeter({reload:true,replace:true});
      }
    }
  }

  function confirmRate(kind,specialist,rate) {
    if (askPromise) return askPromise;
    const key = kind==='call' ? 'Calls cost {amount} per started minute until you hang up.'
      : 'A chat minute starts when you send a message. Only minutes with a message are charged at {amount}.';
    document.querySelector('#wallet-consent-copy').textContent = appLanguage.t(key,{amount:localeAmount(rate)})+(kind==='chat'&&specialist==='meera'?' '+(window.AstrovaishLaunch?.bonusConsent()??'Included report minutes are used first, then your wallet is charged.'):'');
    document.querySelector('#wallet-consent-astrologer').textContent = appLanguage.t(chatAstrologers.get(specialist).name);
    consent.returnValue = 'cancel';
    consent.showModal();
    askPromise = new Promise(resolve=>consent.addEventListener('close',()=>{
      const choice = consent.returnValue;
      askPromise = null;
      if (choice==='wallet') showWallet();
      resolve(choice==='start');
    },{once:true}));
    return askPromise;
  }

  async function authorizeChat(specialist) {
    if (!active) return true;
    const owner = currentUser?.id;
    if (endingChat?.key===owner+'|'+specialist) return false;
    if (chat?.owner===owner && chat.specialist===specialist && Date.now()-chat.seen<14*60_000) return true;
    const rate = astrologerRates?.[specialist]?.chatPaise;
    if (!Number.isInteger(rate)) throw new Error(appLanguage.t('The rate for this service is unavailable.'));
    if (!await confirmRate('chat',specialist,rate) || owner!==currentUser?.id || chatSpecialist!==specialist) return false;
    const result = await post('/api/wallet/sessions',{id:crypto.randomUUID(),kind:'chat',specialist,expectedRate:rate});
    if (owner!==currentUser?.id || chatSpecialist!==specialist) {
      post('/api/wallet/sessions/end',{id:result.sessionId},{keepalive:true}).catch(()=>{});
      return false;
    }
    chat = {id:result.sessionId,owner,specialist,seen:Date.now()};
    endedMeterKey = null;
    refreshChatMeter({reload:true,replace:true});
    return true;
  }

  async function approveCall(specialist) {
    if (!active || !callsBilled) return {free:true};
    const rate = astrologerRates?.[specialist]?.callPaise;
    if (!Number.isInteger(rate)) throw new Error(appLanguage.t('The rate for this service is unavailable.'));
    const owner = currentUser?.id;
    if (!owner || !await confirmRate('call',specialist,rate) || owner!==currentUser?.id || chatSpecialist!==specialist) return null;
    const wallet = await requestJson('/api/wallet');
    if (owner!==currentUser?.id || chatSpecialist!==specialist) return null;
    if (wallet.balance<rate) throw new Error(appLanguage.t('Wallet balance is too low. Add credits to continue.'));
    return {owner,rate,specialist};
  }

  function endCall() {
    const ended = call;
    call = null;
    callWallet.hidden = true;
    if (!ended) return;
    clearTimeout(ended.timer);
    post('/api/wallet/sessions/end',{id:ended.id},{keepalive:true}).catch(()=>{});
  }

  async function connectCall(approval,signal,onEnded) {
    if (approval.free) return true;
    const {owner,rate,specialist} = approval;
    if (signal?.aborted || owner!==currentUser?.id || chatSpecialist!==specialist) return false;
    const result = await post('/api/wallet/sessions',{id:crypto.randomUUID(),kind:'call',specialist,expectedRate:rate});
    if (signal?.aborted || owner!==currentUser?.id || chatSpecialist!==specialist) {
      post('/api/wallet/sessions/end',{id:result.sessionId},{keepalive:true}).catch(()=>{});
      return false;
    }
    const current = call = {owner,id:result.sessionId};
    function updateCallWallet(reading) {
      const deduction = appLanguage.t('Call deduction {amount}',{amount:localeAmount(reading.rate)});
      const walletBalance = appLanguage.t('Wallet balance {amount}',{amount:localeAmount(reading.balance)});
      const elapsed=Math.max(0,Math.floor((Date.now()-Date.parse(reading.startedAt??new Date()))/1000));
      setMeterText(callWallet,`${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')} · `+deduction+' · '+walletBalance+(reading.balance<reading.rate?' · '+appLanguage.t('Wallet balance is too low. Add credits to continue.'):''));
      callWallet.hidden = false;
      current.timer = setTimeout(tick,Math.min(4000,Math.max(120,reading.remainingMs+30)));
    }
    const tick = async ()=>{
      if (call!==current) return;
      if (document.hidden || owner!==currentUser?.id) {
        endCall();
        onEnded(appLanguage.t('Call ended.'));
        return;
      }
      try {
        const reading = await post('/api/wallet/sessions/heartbeat',{id:current.id,specialist});
        if (call===current) updateCallWallet(reading);
      } catch (error) {
        if (call===current) {
          endCall();
          onEnded(error.message);
        }
      }
    };
    updateCallWallet(result);
    return true;
  }

  function sessionHeaders(voice) {
    const session = voice ? call : chat;
    if (!active || session?.owner!==currentUser?.id || !session?.id) return {};
    return {'X-Astrovaish-Session':session.id};
  }

  function noteChatSuccess() {
    if (chat?.owner===currentUser?.id && chat) chat.seen = Date.now();
  }

  function reset() {
    chat = null;
    endCall();
    if (dialog.open) dialog.close();
    if (consent.open) consent.close();
  }

  endChatButton.addEventListener('click',endChat);
  document.querySelectorAll('[data-open-wallet]').forEach(button=>button.addEventListener('click',showWallet));
  document.addEventListener('predictions-account',()=>{
    if (chat?.owner!==currentUser?.id) chat = null;
    if (call && call.owner!==currentUser?.id) endCall();
    if (!currentUser) reset();
    refreshChatMeter();
  });
  document.addEventListener('astrovaish-astrologer-selected',()=>refreshChatMeter());
  document.addEventListener('predictions-route',()=>refreshChatMeter());
  document.addEventListener('visibilitychange',()=>refreshChatMeter({reload:true,replace:true}));

  return {setActive(value,billCalls){
    active = value===true;
    callsBilled = active && billCalls===true;
    panel.hidden = button.hidden = !active;
    refreshChatMeter();
  },async canUseTrial(){
    if (!active) return false;
    const {trial} = await requestJson('/api/wallet/chat-trial');
    if (trial==='pending') throw new Error(appLanguage.t('Your free answer is in progress. Try again shortly.'));
    return trial==='available';
  },watchChatMeter,isActive:()=>active,isCallBilled:()=>callsBilled, authorizeChat,approveCall,connectCall,endCall,sessionHeaders,noteChatSuccess,
  forgetChat(){chat=null;}};
})();
