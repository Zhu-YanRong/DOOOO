(() => {
  'use strict';
  const home=document.querySelector('.home'), bird=document.getElementById('bird');
  const hiddenBird=document.getElementById('hiddenBird'), hidePlane=document.getElementById('hidePlane');
  const api=window.DodoHome, {steps,timing:T}=window.DodoBehavior;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const assets=[...document.querySelectorAll('.forest-objects img')];
  Promise.all(assets.map(img=>new Promise((resolve,reject)=>{
    if(img.complete)return img.naturalWidth?resolve():reject(new Error(img.src));
    img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});
  }))).then(()=>home.classList.add('motion-ready')).catch(()=>{});
  // Per opening: perch -> warning -> flight -> hiding, with a separate peek/tail cycle.
  let mode='perch', taps=0, delivered=0, busy=false, pos=0, direction=1;
  let blinkTimer,hopTimer,clearBlink,peekTimer,blinkPeekTimer,retreatTimer,tailTimer;
  const delay=(a,b)=>a+Math.random()*(b-a);
  const points=[[-13,-4],[0,0],[13,4]];
  const setPos=(prefix,i)=>{bird.style.setProperty('--'+prefix+'-x',points[i+1][0]+'%');bird.style.setProperty('--'+prefix+'-y',points[i+1][1]+'%')};
  setPos('walk',0);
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
    const duration=reduced.matches?0:clicked?T.tapHop:T.idleHop;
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
  function stopPeek(){[peekTimer,blinkPeekTimer,retreatTimer,tailTimer].forEach(clearTimeout);hidePlane.classList.remove('peek-blink')}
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
    setTimeout(()=>{api.onPeekPrompt()},T.prompt);
  }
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
