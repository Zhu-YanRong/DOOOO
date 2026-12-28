/* A minimal shared dialogue shell; callers provide state, navigation and copy. */
(function(root){
'use strict';
function mount(){
 const dialog=document.createElement('dialog');dialog.className='garden-story';dialog.id='gardenStory';dialog.setAttribute('aria-label','DODO 对话');
 dialog.innerHTML='<div class="story-bird-stage"><span class="story-bird"><span class="story-wing rear" aria-hidden="true"><img src="dodo.webp" alt="" draggable="false"></span><span class="story-body"><img src="dodo.webp" alt="DODO" draggable="false"><span class="story-eyelid" aria-hidden="true"></span></span><span class="story-wing front" aria-hidden="true"><img src="dodo.webp" alt="" draggable="false"></span></span></div><div class="story-name">DODO</div><p class="story-copy" aria-live="polite"></p><div class="story-extra"></div><div class="story-actions"></div>';
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s);const copy=q('.story-copy'),extra=q('.story-extra'),actions=q('.story-actions'),bird=q('.story-bird');
 let cancel=null,turn=0;
 const poses=['pose-toe','pose-blink','pose-flap','pose-toe','pose-blink','pose-flap'];
 const motionClasses=['celebrating',...poses];
 bird.addEventListener('animationend',e=>{if(e.target===bird)bird.classList.remove(...motionClasses)});
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(cancel)cancel()});
 function close(){if(dialog.open)dialog.close();document.body.classList.remove('garden-story-active');bird.classList.remove(...motionClasses);turn=0}
 dialog.addEventListener('close',()=>document.body.classList.remove('garden-story-active'));
 function show(message,choices=[],opts={}){
  cancel=opts.onCancel||null;
  copy.textContent=message;extra.replaceChildren();actions.replaceChildren();
  if(opts.extra)extra.append(opts.extra);
  for(const c of choices){const b=document.createElement('button');b.type='button';b.textContent=c.label;if(c.secondary)b.className='secondary';b.onclick=c.action;actions.append(b)}
  const opening=!dialog.open;
  if(opening){document.body.classList.add('garden-story-active');dialog.showModal()}
  bird.classList.remove(...motionClasses);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   void bird.offsetWidth;
   bird.classList.add(opening&&opts.celebrate?'celebrating':opts.pose||poses[turn++%poses.length]);
  }
 }
 function series(messages,finish,opts={}){
  let i=0;const next=()=>{if(i>=messages.length)return finish();const index=i++;show(messages[index],[{label:'继续',action:next}],{celebrate:opts.celebrate&&index===0,pose:opts.celebrate?['pose-flap','pose-toe','pose-blink','pose-flap','pose-toe','pose-blink','pose-flap','pose-toe'][index%8]:poses[index%poses.length],onCancel:opts.onCancel})};next();
 }
 function goalInput(onSave,onSkip,initial=''){
  const form=document.createElement('div');form.className='story-form';const input=document.createElement('textarea');input.maxLength=50;input.rows=3;input.placeholder='例如：成为伟大画手';input.setAttribute('aria-label','我最想实现的目标，50 字以内');input.value=initial;
  const count=document.createElement('div');count.className='story-count';const update=()=>{count.textContent=Array.from(input.value).length+' / 50'};input.oninput=update;update();form.append(input,count);
  show('别纠结，就按你的第一反应，那就是答案！',[{label:'暂时不确定',secondary:true,action:onSkip},{label:'种下这棵树',action:()=>onSave(input.value.trim())}],{extra:form,onCancel:onSkip});
 }
 function deviation(result,onNew,onClose){
  const names={1:'最近，我们记下的事有些偏离「'+result.tree.goal+'」了。想想看，接下来哪件事更接近你想成为的人？',2:'我们的精力已经偏离主线啦。不是说其他事不重要，只是我想问问你，要继续吗？',3:'嘿，你最近还好吗？先停一小会儿吧。我们一起看看最近把精力花在了哪里，要不要调整方向，开启一棵新的树？'};
  const meta=document.createElement('p');meta.className='story-meta';meta.textContent='近期 '+result.n+' 件日程 · 主线 '+result.main+' 件（'+Math.round(result.ratio*100)+'%）';
  const closeIt=()=>{close();onClose?.()};
  const choices=result.tier===1?[{label:'我知道啦',action:closeIt}]:[{label:result.tier===2?'继续当前方向':'先留在这里',secondary:true,action:closeIt},{label:result.tier===2?'调整方向':'开启新的树',action:()=>{close();onNew()}}];
  show(names[result.tier],choices,{extra:meta,onCancel:closeIt});
 }
 return {dialog,show,series,close,goalInput,deviation};
}
root.DodoStory={mount};
})(window);
