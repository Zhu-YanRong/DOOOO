(() => {
  'use strict';
  const home=document.querySelector('.home'), bird=document.getElementById('bird');
  const hiddenBird=document.getElementById('hiddenBird'), hidePlane=document.getElementById('hidePlane');
  const speech=document.getElementById('speech'), hidePrompt=document.getElementById('hidePrompt');
  const api=window.DodoHome, {steps,timing:T}=window.DodoBehavior;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const assets=[...document.querySelectorAll('.forest-objects img')];
  Promise.all(assets.map(img=>new Promise((resolve,reject)=>{
    if(img.complete)return img.naturalWidth?resolve():reject(new Error(img.src));
    img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});
  }))).then(()=>home.classList.add('motion-ready')).catch(()=>{});
  // Per opening: perch -> warning -> flight -> hiding, with a separate peek/tail cycle.
  let mode='perch', taps=0, delivered=0, busy=false, pos=0, direction=1;
  let blinkTimer,hopTimer,clearBlink,peekTimer,blinkPeekTimer,retreatTimer,tailTimer,promptTimer;
  const delay=(a,b)=>a+Math.random()*(b-a);
  const points=[[-13,-4],[0,0],[13,4]];
  const setPos=(prefix,i)=>{bird.style.setProperty('--'+prefix+'-x',points[i+1][0]+'%');bird.style.setProperty('--'+prefix+'-y',points[i+1][1]+'%')};
  setPos('walk',0);
  // Track the visible head, including the perch and hiding leaf's gentle sway.
  let bubbleFrame=0;
  function placeBubble(bubble,headX,headY,behind){
    const bounds=home.getBoundingClientRect(),width=bubble.offsetWidth,height=bubble.offsetHeight;
    const x=headX-bounds.left,y=headY-bounds.top,pad=bounds.width<350?10:14;
    const left=Math.max(pad,Math.min(bounds.width-width-pad,x-width*(behind?.45:.67)));
    const top=Math.max(8,y-height-(behind?10:14));
    bubble.style.left=left+'px';bubble.style.top=top+'px';
    bubble.style.setProperty('--tail-x',Math.max(19,Math.min(width-33,x-left-9))+'px');
  }
  function trackBubbles(){
    bubbleFrame=0;
    if(document.hidden)return;
    const showSpeech=!speech.hidden,showPrompt=!hidePrompt.hidden&&!showSpeech;
    if(!showSpeech&&!showPrompt)return;
    const behind=home.classList.contains('dodo-hidden');
    const head=behind?hiddenBird.getBoundingClientRect():bird.getBoundingClientRect();
    const x=head.left+head.width*(behind?.45:.3);
    const y=head.top+head.height*(behind?.16:.23);
    if(showSpeech)placeBubble(speech,x,y,behind);
    if(showPrompt)placeBubble(hidePrompt,x,y,true);
    bubbleFrame=requestAnimationFrame(trackBubbles);
  }
  function startBubbleTracking(){if(!bubbleFrame&&!document.hidden&&(!speech.hidden||!hidePrompt.hidden))bubbleFrame=requestAnimationFrame(trackBubbles)}
  const bubbleObserver=new MutationObserver(startBubbleTracking);
  [speech,hidePrompt].forEach(el=>bubbleObserver.observe(el,{attributes:true,attributeFilter:['hidden']}));
  document.addEventListener('visibilitychange',startBubbleTracking);
  startBubbleTracking();
  function stopIdle(){[blinkTimer,hopTimer,clearBlink].forEach(clearTimeout);bird.classList.remove('is-blinking')}
  function canIdle(){return mode==='perch'&&!busy&&taps===delivered&&!document.hidden&&!reduced.matches&&!document.querySelector('dialog[open]')}
  function blink(){
    if(mode!=='perch'||document.hidden||reduced.matches)return;
    if(!busy){bird.classList.add('is-blinking');clearBlink=setTimeout(()=>bird.classList.remove('is-blinking'),210)}
    blinkTimer=setTimeout(blink,delay(2300,5300));
  }
  function idleSchedule(){
    clearTimeout(hopTimer);
    if(mode!=='perch'||document.hidden||reduced.matches)return;
    hopTimer=setTimeout(()=>{
      if(!canIdle()){idleSchedule();return}
      if(pos===1)direction=-1;if(pos===-1)direction=1;
      performHop(pos+direction,false);
    },delay(1550,2550));
  }
  function performHop(target,clicked){
    busy=true;clearTimeout(hopTimer);
    setPos('from',pos);setPos('to',target);
    bird.classList.remove('is-hopping','is-tap-hopping');
    const duration=reduced.matches?0:clicked?440:T.idleHop;
    if(duration){void bird.offsetWidth;bird.classList.add(clicked?'is-tap-hopping':'is-hopping')}
    setTimeout(()=>{
      pos=target;setPos('walk',pos);bird.classList.remove('is-hopping','is-tap-hopping');
      busy=false;
      if(clicked){
        delivered++;api.onStep(steps[delivered-1]);
        if(delivered===steps.length){mode='warning';stopIdle();setTimeout(fly,T.warning);return}
      }
      processQueue();
    },duration);
  }
  function processQueue(){
    if(mode!=='perch'||busy)return;
    if(taps>delivered){performHop(pos,true);return}
    idleSchedule();
  }
  bird.addEventListener('click',()=>{
    if(mode!=='perch'||taps>=steps.length)return;
    taps++;api.beforeTap();processQueue();
  });
  function fly(){
    if(mode!=='warning')return;
    mode='flight';bird.disabled=true;api.onHideStart();bird.classList.add('is-flying');
    setTimeout(()=>{
      bird.hidden=true;bird.classList.remove('is-flying');startHiding();
    },reduced.matches?0:T.flight);
  }
  function stopPeek(){[peekTimer,blinkPeekTimer,retreatTimer,tailTimer,promptTimer].forEach(clearTimeout);hidePlane.classList.remove('peek-blink')}
  function setPeek(state){hidePlane.dataset.pose=state}
  function peek(wait){
    peekTimer=setTimeout(()=>{
      if(mode!=='hidden')return;
      setPeek('peek');
      blinkPeekTimer=setTimeout(()=>hidePlane.classList.add('peek-blink'),T.peekBlink);
      retreatTimer=setTimeout(()=>{
        hidePlane.classList.remove('peek-blink');setPeek('beak');
        peek(T.peekInterval-T.peekRetreat);
      },T.peekRetreat);
    },wait);
  }
  function startHiding(){
    mode='hidden';home.classList.add('dodo-hidden');hidePlane.setAttribute('aria-hidden','false');hiddenBird.tabIndex=0;
    setPeek('beak');peek(T.peekInterval);
    promptTimer=setTimeout(()=>{if(mode==='hidden')api.onPeekPrompt()},T.prompt);
  }
  window.DodoMotion={returnToBird(){
    if(mode!=='hidden'&&mode!=='tail')return;
    stopPeek();mode='perch';taps=0;delivered=0;busy=false;pos=0;
    home.classList.remove('dodo-hidden');hidePlane.setAttribute('aria-hidden','true');hiddenBird.tabIndex=-1;
    bird.hidden=false;bird.disabled=false;setPos('walk',0);schedule();
  }};
  hiddenBird.addEventListener('click',()=>{
    if(mode!=='hidden')return;
    stopPeek();mode='tail';setPeek('tail');api.onTail();
    tailTimer=setTimeout(()=>{mode='hidden';api.onTailEnd();setPeek('beak');peek(T.peekInterval)},T.tail);
  });
  function schedule(){
    stopIdle();
    if(mode!=='perch'||document.hidden||reduced.matches)return;
    blinkTimer=setTimeout(blink,delay(1400,3400));idleSchedule();
  }
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener?.('change',schedule);
  schedule();
})();
