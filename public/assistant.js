// A model can suggest a classification. Only an explicit click applies it.
(function(){
 const labels={action:'行动计划',experience:'经验与感悟',idea:'即时想法',conditional:'条件计划',uncertain:'需要再确认'};
 window.attachDodoAI=(text,kind,hint)=>{
  const mode=document.documentElement.dataset.ai,sample=mode==='sample';
  if(!['on','deepseek','sample'].includes(mode))return;
  const area=document.createElement('div'),ask=document.createElement('button'),copy=document.createElement('p'),use=document.createElement('button');
  area.className='interpret';ask.type=use.type='button';ask.textContent='请 DODO 帮我读懂这句话';
  use.textContent='采用分类';area.append(ask,copy,use);hint.after(area);
  if(sample)ask.textContent='回放这句的分类结果';
  let turn=0,adopted=false;
  function reset(){
   turn++;ask.disabled=false;use.hidden=true;
   area.hidden=!!kind.value||!text.value.trim()||(sample&&text.value.trim()!=='如果周末不下雨，就去公园写生');
   copy.textContent=sample?'离线示例 · 回放已验证的结果，不请求模型。':'点击后仅将这条文字和本地时间发送给'+(mode==='deepseek'?'配置的 DeepSeek 网关':' OpenAI ')+'分析。';
  }
  // Discard model choices on text edits, while keeping explicit manual choices.
  text.addEventListener('input',()=>{
   if(adopted)kind.value='';
   adopted=false;delete kind.dataset.semantic;
  },true);
  kind.addEventListener('change',()=>{adopted=false;delete kind.dataset.semantic},true);
  reset();text.addEventListener('input',reset);kind.addEventListener('change',reset);
  ask.onclick=async()=>{
   const source=text.value.trim(),id=++turn;
   if(!source||kind.value)return;
   use.hidden=true;ask.disabled=true;copy.textContent='DODO 正在读…';
   try{
    const answer=await DodoSync.request('interpret',{text:source,now:DodoAgent.localISO(new Date())});
    if(id!==turn||!text.isConnected||text.value.trim()!==source||kind.value)return;
    const {intent,title,reason,condition,timeEvidence}=answer;
    if(!labels[intent])throw Error();
    copy.textContent=[labels[intent]+' · '+title,reason,condition&&'条件「'+condition+'」',timeEvidence&&'时间原文「'+timeEvidence+'」'].filter(Boolean).join('\n');
    use.hidden=intent==='uncertain';
    use.onclick=()=>{
     if(id!==turn||kind.value||text.value.trim()!==source)return;
     kind.value=intent==='action'?'plan':'idea';
     kind.dispatchEvent(new Event('change'));
     adopted=true;
     if(intent==='conditional'){
      kind.dataset.semantic=intent;
      hint.textContent='已采用「条件计划」。先保留为树叶，放入草稿等你确认。';
     }else hint.textContent='已采用「'+labels[intent]+'」。'+hint.textContent;
    }
   }catch{if(id===turn)copy.textContent='暂时无法分析。仍可直接记录，或手动选择记录类型。'}
   finally{if(id===turn)ask.disabled=false}
  };
 };
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
