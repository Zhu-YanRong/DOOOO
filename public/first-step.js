// Loaded only by the local prototype. Trying a step never edits a task or a fruit.
(function(){
 'use strict';
 const ideas=[
  [/数据分析|分析数据|数据表|统计数据/,'打开数据表，看看第一行有哪些列。'],
  [/作品集/,'挑一张最喜欢的作品，放到空白页上。'],
  [/简历|投递|找实习|求职/,'打开一个心仪的岗位，圈出一条你做过的事。'],
  [/速写|画|素描|插画|写生/,'在纸上轻轻勾一个大轮廓，细节先放一放。'],
  [/论文|报告|笔记|文章|写作|文案|总结/,'打开文档，写下最想说的那一句，先不用改。'],
  [/复习|读书|阅读|看书|考试|学习/,'翻到上次停下的那一页，只读第一段。'],
  [/邮件|回复|联系|打电话/,'在草稿里写下想对对方说的第一句。'],
  [/跑步|运动|散步|健身/,'先把鞋子穿好，走到门口。'],
  [/整理|打扫|收拾/,'挑一件东西，把它放回该放的位置。']
 ];
 function suggest(text){
  return ideas.find(([pattern])=>pattern.test(text))?.[1]||'把这件事要用到的第一样东西放到手边。';
 }
 const canTry=t=>t?.type==='task'&&!t.done&&!t.startedAt&&DodoGarden.fruitState(t)==='growing';
 const key=t=>'dodo-try-'+t.id;
 const duration=300000;
 function clear(t){
  try{sessionStorage.removeItem(key(t))}catch{}
 }
 function trial(t){
  try{
   const value=JSON.parse(sessionStorage.getItem(key(t)));
   if(value&&Number.isFinite(value.started)&&typeof value.step==='string'&&value.started<=Date.now()&&Date.now()-value.started<86400000)return value;
  }catch{}
  clear(t);return null;
 }
 function offer(action,t,open){
  document.getElementById('tryStep')?.remove();
  if(!canTry(t))return;
  const link=btn(trial(t)?'查看倒计时':'怎么做？',open,'speech-action');
  link.id='tryStep';action.before(link);
 }
 function show(box,t,node=window.node,btn=window.btn,reopen=window.openProduct){
  if(!canTry(t)){clear(t);return}
  const previous=trial(t);
  const panel=node('section',null,'first-step');
  const title=node('strong','DODO 陪你迈出第一步');
  const suggestion=node('p',previous?.step||suggest(t.text));
  const note=node('small'),controls=node('div',null,'detail-actions');
  panel.append(title,suggestion,note,controls);box.append(panel);
  let started=previous?.started,timer=0;
  const dialog=box.closest('dialog');
  function remember(value){
   started=value;
   if(!value)return clear(t);
   try{sessionStorage.setItem(key(t),JSON.stringify({started,step:suggestion.textContent}))}catch{}
  }
  function stop(){
   window.DodoHome?.onTrialStopped(t);
   clearTimeout(timer);remember(0);ready();
   title.textContent='日程还在，随时可以继续。';
  }
  function tick(){
   if(!panel.isConnected||!dialog.open)return;
   const left=Math.ceil((started+duration-Date.now())/1000);
   if(left<=0){
    title.textContent='五分钟到了，已经迈出第一步啦。';
    note.textContent='可以先停在这里，也可以按自己的节奏继续。';
    controls.replaceChildren(btn('先到这里',stop,'quiet-btn secondary'));
    window.DodoHome?.onTrialFinished(t);
    return;
   }
   title.textContent='先试试 · '+String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
   timer=setTimeout(tick,1000);
  }
  function run(){
   note.textContent='这五分钟只陪你起步，不会自动完成日程。';
   controls.replaceChildren(btn('先到这里',stop,'quiet-btn secondary'));
   queueMicrotask(tick);
  }
  function ready(){
   title.textContent='怎么做？';
   note.textContent='只试一小会儿，随时可以停。';
   controls.replaceChildren(btn('先做 5 分钟',()=>{
    if(!canTry(t)){reopen(t);return}
    remember(Date.now());window.DodoHome?.onTrialStarted(t,started);run();
   }));
   if(document.documentElement.dataset.ai!=='deepseek')return;
   const ask=btn('请 AI 换个建议',async()=>{
    ask.disabled=true;note.textContent='DODO 正在想…';
    try{
     const {step}=await DodoSync.request('step',{text:t.text,now:DodoAgent.localISO(new Date())});
     if(!ask.isConnected||!dialog.open)return;
     suggestion.textContent=step;note.textContent='DeepSeek 建议 · 只做你愿意试的部分。';
    }catch{if(ask.isConnected)note.textContent='暂时没连上，仍然可以试试上面的建议。'}
    finally{ask.disabled=false}
   },'quiet-btn secondary');
   controls.append(ask);
   note.textContent='点「请 AI 换个建议」才会把这条日程和本地时间发给配置的 DeepSeek 网关。';
  }
  if(started)run();else ready();
 }
 window.DodoStep={offer,show,clear};
})();
