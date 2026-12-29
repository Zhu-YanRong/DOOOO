'use strict';
const A=window.DodoAgent,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const cap=$('#capture'),agenda=$('#agenda'),detail=$('#detail'),speech=$('#speech'),textArea=$('#captureText');
const R=window.DodoRecords,T=window.DodoTime,G=window.DodoGarden,Backup=window.DodoBackup;
let state=R.load(),storageOK=true;
const story=window.DodoStory.mount();
function save(){R.sweep(state);storageOK=R.save(state);updateGardenLink();return storageOK}
function updateGardenLink(){$('#gardenLink').title=state.garden.unlockedAt?'花园':'完成第一件日程后开启花园'}
$('#preferences').onclick=openData;
$('#gardenLink').onclick=e=>{
 if(state.garden.unlockedAt)return;
 e.preventDefault();
 announce('花园','完成第一件日程，就能种下你的第一棵树。');
 const action=$('#speechAction');action.hidden=false;action.textContent='查看日程';action.onclick=()=>$('#openAgenda').click();
};
save();
const drafts=()=>R.activeDrafts(state);
let tab='tasks',query='',selected=null,autoTimer=null,returnToAgenda=false,urgentShown=false,lastSpeechAt=0,lastPromptCheck=0,goTaskId=null,goTimer=0;
function node(t,txt,cls){const n=document.createElement(t);if(txt!==null&&txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt,fn,cls='quiet-btn'){const b=node('button',txt,cls);b.type='button';b.onclick=fn;return b}
function format(v){if(!v)return '';let d=new Date(v.length===10?v+'T00:00':v);if(Number.isNaN(+d))return v;return new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',...(v.length>10?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{})}).format(d)}
function labelTask(t){
 const parts=[];
 if(!t.done&&state.garden.unlockedAt){const status=G.fruitState(t);if(status==='recovering')parts.push('补做截止 '+format(t.recovery.until));else if(status==='fallen')parts.push('落果 · 待处理')}
 if(t.due){parts.push('截止 '+format(t.due));if(t.start)parts.push(T.formatRange(t.start,t.end));else if(!t.done&&!t.recovery&&(!state.garden.unlockedAt||G.fruitState(t)==='growing'))parts.push('开始时间待定')}else if(t.start)parts.push(format(t.start)+(t.end?' – '+(t.start.slice(0,10)===t.end.slice(0,10)?t.end.slice(11,16):format(t.end)):''));else if(t.date)parts.push(format(t.date)+(t.fuzzy?' · 时段待确认':' · 全天 / 未设时间'));else parts.push('时间待确认');
 if(t.location)parts.push(t.location);if(t.demo)parts.push('演示');return parts.join(' · ');
}
function refreshDate(){const now=new Date();$('#today').textContent=new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric'}).format(now);$('#weekday').textContent=new Intl.DateTimeFormat('zh-CN',{weekday:'long'}).format(now)}
refreshDate();setInterval(refreshDate,60000);
function announce(type,msg,record=null){
 lastSpeechAt=Date.now();speech.hidden=false;$('#speechType').textContent=type;$('#speechText').textContent=msg;
 const action=$('#speechAction');action.hidden=!record;action.textContent=record?.type==='draft'?'查看草稿':'查看日程';action.onclick=()=>{openAgenda(record?.type==='draft'?'drafts':'tasks');if(record){setTimeout(()=>document.getElementById('row-'+record.id)?.scrollIntoView({block:'nearest'}),0)}};
 window.DodoStep?.offer(action,record,()=>{speech.hidden=true;openProduct(record)});
}
function askStart(t){
 const recent=state.tasks.find(x=>x.id===t.id);if(!recent||recent.done||recent.start||recent.startedAt||recent.recovery||!recent.due)return false;
 if(!A.logDeadlinePrompt(state,recent))return false;save();
 announce('DDL 提醒','「'+A.shortTitle(recent)+'」要在 '+format(recent.due)+' 前完成啦。你打算什么时候开始？',recent);
 const action=$('#speechAction');action.textContent='设定开始时间';action.onclick=()=>{const current=state.tasks.find(x=>x.id===recent.id);if(current)openSlotEditor(current,null)};
 return true;
}
function maybeDeadlinePrompt(){
 if(document.hidden||cap.open||agenda.open||detail.open||story.dialog.open||!$('#hidePrompt').hidden||Date.now()-lastSpeechAt<30000||Date.now()-lastPromptCheck<45000)return;
 const t=A.deadlinePrompt(state);if(!t)return;lastPromptCheck=Date.now();if(Math.random()<.55)askStart(t)
}
setInterval(maybeDeadlinePrompt,15000);
const B=window.DodoBehavior;
function urgency(rank=0,proactive=false){
 const ranked=B.rankUrgency(state.tasks),t=ranked[rank];
 if(!t){announce('紧迫提醒',rank?'目前没有第二件有明确日期的待办，先专注手头这一件吧！':'目前没有有明确日期的待办。先做一件让自己向前走的小事吧！',rank?ranked[0]:null);return}
 const now=new Date(),overdue=t.due?new Date(t.due.length===10?t.due+'T23:59:59':t.due)<now:t.start?new Date(t.start)<now:!!t.date&&t.date<A.dateKey(now);
 const title=A.shortTitle(t);
 if(proactive&&!overdue&&A.canDeadlinePrompt(state,t,now)){if(askStart(t))return}
 announce('紧迫提醒'+(t.demo?' · 演示':''),(rank===1?'接下来要关注：':overdue?'这件事已经到期，先处理它吧：':'现在先关注这件事：')+title+'。'+(t.due?' 截止 '+format(t.due)+'。':t.start?' 开始 '+format(t.start)+'。':t.date?' 日期 '+format(t.date)+'。':''),t);
}
function cancelAuto(){if(autoTimer){clearTimeout(autoTimer);autoTimer=null}}
function armAuto(){cancelAuto();if(urgentShown||document.hidden)return;autoTimer=setTimeout(()=>{autoTimer=null;if(!cap.open&&!agenda.open&&!detail.open&&!story.dialog.open&&!document.hidden){urgentShown=true;if(!state.garden.welcomeDone&&!state.garden.unlockedAt){state.garden.welcomeDone=true;save();announce('','嗨！我是 DODO。以后我们一起慢慢做想做的事！先记下一件今天要做的事吧。');const action=$('#speechAction');action.hidden=false;action.textContent='记下一件事';action.onclick=openCapture}else if(!maybeGardenNotice())urgency(0,true)}},2000)}
armAuto();document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAuto();else armAuto()});
window.DodoHome={
 onTrialStarted(t,started){
  if(t.id!==goTaskId)return;
  clearTimeout(goTimer);goTimer=setTimeout(()=>window.DodoHome.onTrialFinished(t),Math.max(0,started+300000-Date.now()));
 },
 onTrialStopped(t){
  if(t.id!==goTaskId)return;
  goTaskId=null;clearTimeout(goTimer);window.DodoMotion?.returnToBird();
 },
 onTrialFinished(t){
  if(t.id!==goTaskId)return;
  goTaskId=null;clearTimeout(goTimer);window.DodoMotion?.returnToBird();
  if(detail.open)detail.close();
  announce('DODO 回来了','五分钟已经迈出第一步啦。还没完成也没关系，想继续就继续，想歇一会儿也可以。',t);
 },
 beforeTap(){urgentShown=true;cancelAuto();speech.hidden=true},
 onStep(step){
  if(step==='urgent-first')urgency(0);
  else if(step==='urgent-second')urgency(1);
  else if(step==='important'){const v=A.importance({...state,drafts:R.planDrafts(state)},new Date());announce(v.type,v.text,v.record)}
  else if(step==='encourage')announce('','别犹豫了，快去做吧！');
  else if(step==='warning')announce('','再不行动我就不理你咯！');
 },
 onHideStart(){speech.hidden=true},
 onPeekPrompt(){ $('#hidePrompt').hidden=false; },
 onTail(){announce('','略略，如果你不行动起来，我就不和你说话！')},
 onTailEnd(){if($('#speechText').textContent==='略略，如果你不行动起来，我就不和你说话！')speech.hidden=true}
};
$('#goUrgent').onclick=()=>{
 $('#hidePrompt').hidden=true;speech.hidden=true;
 const task=B.rankUrgency(state.tasks)[0];
 goTaskId=task?.id||null;
 if(task)openProduct(task);else openAgenda();
};
$('#hideSpeech').onclick=()=>speech.hidden=true;
const celebrateLines=[
 '恭喜你完成了第一个任务！',
 '你真的很棒！',
 '我有个秘密要分享给你',
 '我为你找到了一片 花园！！',
 '只属于我们两个人的秘密基地！！',
 '我们可以在这里先栽下一棵树',
 '每当我们开启一个任务，树上就会长出一个果实！',
 '每当我们完成一个任务，那颗果实就会成熟，并永远挂在树上！'
];
function showGardenCelebration(){
 if(story.dialog.open)return;
 cancelAuto();urgentShown=true;returnToAgenda=false;
 if(detail.open)detail.close();if(agenda.open)agenda.close();if(cap.open)cap.close();
 speech.hidden=true;$('#hidePrompt').hidden=true;
 const finish=go=>{state.garden.celebrationDone=true;save();story.close();if(go)location.href='tree.html'};
 story.series(celebrateLines,()=>story.show('想和DODO一起去看看花园吗？',[{label:'稍后',secondary:true,action:()=>finish(false)},{label:'想！',action:()=>finish(true)}],{onCancel:()=>finish(false)}),{celebrate:true});
}
function maybeGardenNotice(){
 if(story.dialog.open||cap.open||agenda.open||detail.open||document.hidden)return false;
 const g=G.ensure(state);
 if(g.unlockedAt&&!g.celebrationDone){showGardenCelebration();return true}
 const active=G.active(state),oldTier=active?.notifiedTier;const result=G.deviation(state);if(active&&oldTier!==active.notifiedTier)save();
 if(result?.pending){G.noteTier(result);save();cancelAuto();urgentShown=true;speech.hidden=true;story.deviation(result,()=>location.href='tree.html?new=1');return true}
 return false;
}
function hideDialog(d){if(d.open)d.close()}
function openCapture(){cancelAuto();urgentShown=true;$('#captureTitle').textContent=state.garden.unlockedAt?'创建树叶':'记下想做的事';$('#captureForm button[type=submit]').textContent=state.garden.unlockedAt?'长叶子了':'记好啦';
 const select=$('#captureLink');select.replaceChildren(new Option('不关联',''));state.tasks.forEach(t=>select.add(new Option(A.shortTitle(t),t.id)));
 $('#captureLink').disabled=textArea.value.trim()&&R.classifyCapture(textArea.value,new Date(),$('#captureKind').value).kind==='task';cap.showModal();textArea.focus()}
$('#add').onclick=openCapture;
all('[data-close]').forEach(b=>b.onclick=()=>{let d=$('#'+b.dataset.close);hideDialog(d)});
for(const d of [cap,agenda,detail])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)d.close()});
textArea.addEventListener('input',()=>{const val=textArea.value.trim(),hint=$('#inputHint');if(!val){hint.textContent='随手记下来，剩下的交给 DODO。';$('#captureLink').disabled=false;return}
 const c=R.preview(state,val,{captureKind:$('#captureKind').value});hint.textContent=c.conflict?c.reason:c.kind==='task'?(c.due&&!c.start?'已识别截止日期 '+format(c.due)+' · 开始时间待定，直接加入日程。':'日期已确定 · 加入日程。'):c.reviewKind==='conditional'?'可能的未来计划 · 保留条件，放入草稿供你确认。':c.kind==='draft'?'可能是待办 · 先放入草稿，等你确认。':'可能是经验或想法 · 保留树叶，同时放入草稿供你纠正。';
 $('#captureLink').disabled=c.kind==='task';});
$('#captureKind').onchange=()=>textArea.dispatchEvent(new Event('input'));
attachDodoAI(textArea,$('#captureKind'),$('#inputHint'));
$('#captureForm').onsubmit=e=>{
 e.preventDefault();const val=textArea.value.trim();if(!val)return;
 const rec=R.create(state,val,{importance:$('#captureImportance').value,tags:$('#captureTags').value,taskId:$('#captureLink').value,semantic:$('#captureKind').dataset.semantic,captureKind:$('#captureKind').value});
 if(!save()){return}cap.close();
 if(rec.type==='task')announce(state.garden.unlockedAt?'果实已长成':'待办已记录','记好啦！'+A.shortTitle(rec)+'。'+(rec.due?'截止 '+format(rec.due)+(rec.start?'。':'，开始时间先留空。'):rec.start?'安排在 '+format(rec.start)+'。':rec.date?'已放入 '+format(rec.date)+' 的日程。':'时间待确认。'),rec);
 else{const d=state.drafts.find(t=>t.id===rec.id);announce(state.garden.unlockedAt?'树叶已长出':'记录已保存',d?.reviewKind==='plan'?'我先把它放到草稿里，等你确认再安排。':'我帮你留住了这片叶子。草稿里也能确认它是不是待办。',d)}
 textArea.value='';$('#captureKind').value='';textArea.dispatchEvent(new Event('input'));$('#captureImportance').value='';$('#captureTags').value='';$('#captureLink').disabled=false;$('#inputHint').textContent='随手记下来，剩下的交给 DODO。';renderAgenda();if(state.garden.unlockedAt)setTimeout(maybeGardenNotice,1000);
};
function setTab(t){tab=t;query='';renderAgenda()}
function openAgenda(t='tasks'){R.sweep(state);save();cancelAuto();urgentShown=true;setTab(t);if(!agenda.open)agenda.showModal()}
$('#openAgenda').onclick=()=>openAgenda();
all('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function proposedLabel(t,s){
 if(!s)return (t.date?format(t.date)+' · ':'')+'未找到合适的空闲时段 · 待确认';
 return '建议 '+format(s.start)+' – '+s.end.slice(11,16)+' · 待确认'+(t.location?' · '+t.location:'')+(t.demo?' · 演示':'');
}
function commitSlot(t,s){
 s.end=R.normalizeRange(s.start,s.end);const start=new Date(s.start),end=new Date(s.end);
 if(Number.isNaN(+start)||Number.isNaN(+end)||end<=start)return '结束时间需要晚于开始时间。';
 if(A.conflicts(state,t.id,start,end))return '与已安排的日程存在重叠，请选择其他时间。';
 t.date=s.start.slice(0,10);t.start=s.start;t.end=s.end;t.fuzzy=false;save();return '';
}
function taskRow(t){
 const row=node('div','','record-row'+(t.done?' done':''));row.id='row-'+t.id;
 const c=btn(t.done?'✓':'',()=>{toggleTask(t);renderAgenda()},'check');c.setAttribute('aria-label',t.done?'恢复未完成':'标记完成');c.setAttribute('aria-pressed',String(t.done));
 const main=node('div','','record-main'),info=btn('',()=>openProduct(t),'record-info');
 const pending=A.pendingSlot(t),slot=pending?A.suggestPending(t,state):null;
 info.append(node('strong',A.shortTitle(t)),node('small',pending?proposedLabel(t,slot):labelTask(t)));
 main.append(info);
 if(t.due&&!t.start&&!t.startedAt&&!t.done&&!t.recovery&&new Date(t.due)>new Date()){
  const actions=node('div','','pending-actions');actions.append(btn('设定开始时间',()=>openSlotEditor(t,null),'quiet-btn secondary'));main.append(actions);
 }
 if(pending){
  const actions=node('div','','pending-actions'),error=node('p','','slot-error');error.setAttribute('role','status');error.hidden=true;
  const confirm=btn('确认此时段',()=>{if(!slot)return;const message=commitSlot(t,slot);if(message){error.textContent=message;error.hidden=false;return}renderAgenda()},'quiet-btn slot-confirm');
  confirm.disabled=!slot;actions.append(confirm,btn('我要改时间',()=>openSlotEditor(t,slot),'quiet-btn secondary'));
  main.append(actions,error);
 }
 row.append(c,main);return swipeRow(row,t);
}
function detailConfirm(title,message,confirmLabel,onConfirm,onCancel){
 returnToAgenda=agenda.open||returnToAgenda;if(agenda.open)agenda.close();
 $('#detailTitle').textContent=title;const box=$('#detailContent');box.replaceChildren(node('p',message,'detail-main'));
 const status=node('p','','slot-error');status.setAttribute('role','status');const actions=node('div','','detail-actions');
 const cancel=btn('取消',onCancel,'quiet-btn secondary'),ok=btn(confirmLabel,()=>{ok.disabled=true;const err=onConfirm();if(err){status.textContent=err;ok.disabled=false}});
 actions.append(cancel,ok);box.append(actions,status);if(!detail.open)detail.showModal();
}
function deleteSchedule(t){
 const id=t.id,current=state.tasks.find(x=>x.id===id);if(!current)return;
 if((!current.done&&state.garden.unlockedAt&&!G.canComplete(state,current))||current.recovery){openProduct(current);return}
 detailConfirm('删除日程','删除「'+A.shortTitle(current)+'」？对应果实也会消失，关联树叶会保留并解除关联。','确认删除',()=>{R.deleteTask(state,id);save();detail.close();renderAgenda()},()=>{const c=state.tasks.find(x=>x.id===id);if(c)openProduct(c);else detail.close()});
}
function confirmFallen(t,action){
 const id=t.id,restore=()=>{const cur=state.tasks.find(x=>x.id===id);if(cur)openProduct(cur);else detail.close()};
 const revival=action==='revive';
 detailConfirm(revival?'开启补做':'放弃补做',revival?'消耗 1 个演示生命点，开启七天补做期限。当前余额 '+state.lifePoints+' 点。':'这颗果实将化成土壤养分，只保留简短经验摘录。确认后不能撤回。',revival?'确认补做 · 1 点':'确认放弃',()=>{
  const current=state.tasks.find(x=>x.id===id);
  if(!current)return '这颗果实已经处理，请返回日程查看。';
  if(revival){if(state.lifePoints<1)return '生命点不足，无法开启补做。';if(!G.reviveFruit(state,current))return '果实已被处理或超过期限，请返回查看。';save();openProduct(current);return}
  const n=G.compost(state,current,new Date(),'主动放弃');if(!n)return '当前果实已不处于落果状态。';save();detail.close();renderAgenda();announce('花园','这颗果实已经化成土壤养分，可在花园根系查看。');
 },restore)
}
function swipeRow(row,t){
 const shell=node('div','','swipe-shell'),remove=btn('删除',()=>deleteSchedule(t),'swipe-delete');
 remove.setAttribute('aria-label','删除 '+A.shortTitle(t));remove.tabIndex=-1;
 shell.append(remove,row);
 let active=null,dx=0,revealed=false,dragged=false;
 function setOpen(open){revealed=open;shell.classList.toggle('revealed',open);row.style.transform=open?'translateX(-84px)':'';remove.tabIndex=open?0:-1;remove.setAttribute('aria-hidden',String(!open))}
 setOpen(false);
 row.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;active={id:e.pointerId,x:e.clientX,y:e.clientY,base:revealed?-84:0};dragged=false;dx=0});
 row.addEventListener('pointermove',e=>{if(!active||e.pointerId!==active.id)return;const x=e.clientX-active.x,y=e.clientY-active.y;if(!dragged){if(Math.abs(y)>10&&Math.abs(y)>Math.abs(x)){active=null;return}if(Math.abs(x)<9||Math.abs(x)<Math.abs(y)*1.3)return;dragged=true;row.setPointerCapture(e.pointerId);row.classList.add('swiping')}dx=Math.min(0,Math.max(-130,active.base+x));row.style.transform='translateX('+dx+'px)';e.preventDefault()});
 function end(e){if(!active||e.pointerId!==active.id)return;active=null;row.classList.remove('swiping');if(dragged){setOpen(dx<-45);setTimeout(()=>dragged=false,100)}}
 row.addEventListener('pointerup',end);row.addEventListener('pointercancel',end);row.addEventListener('click',e=>{if(dragged){e.preventDefault();e.stopImmediatePropagation();return}if(revealed){e.preventDefault();e.stopImmediatePropagation();setOpen(false)}},true);
 return shell;
}
function openSlotEditor(t,slot){
 t=state.tasks.find(x=>x.id===t.id);if(!t)return;
 if(state.garden.unlockedAt&&!t.done&&(!G.canComplete(state,t)||t.recovery)){openProduct(t);return}
 returnToAgenda=agenda.open||returnToAgenda;if(agenda.open)agenda.close();const box=$('#detailContent');box.replaceChildren();$('#detailTitle').textContent='调整时间';
 box.append(node('h2',A.shortTitle(t),'edit-task-title'));
 T.mount(box,t,state,{slot,onSave:()=>{save();openProduct(t)}});box.append(btn('取消',()=>openProduct(t),'quiet-btn secondary'));
 if(!detail.open)detail.showModal();
}
function toggleTask(t){
 t=state.tasks.find(x=>x.id===t.id);if(!t)return false;
 if(!t.done){if(!G.canComplete(state,t)){openProduct(t);return false}const first=G.markDone(state,t,new Date());if(!t.done)return false;save();if(first){returnToAgenda=false;setTimeout(showGardenCelebration,0)}}
 else{t.done=false;delete t.completedAt;delete t.actualMinutes;delete t.startedAt;save()}
 window.DodoStep?.clear(t);
 return true;
}
function reviewLabel(t){
 if(t.due)return (t.reviewDecision==='schedule-draft'?'已确认为日程 · ':'')+'清楚的截止日期 · '+format(t.due)+' · 开始时间待定';
 if(t.reviewKind==='idea')return 'DODO 建议：经验或想法 · 尚未分类确认';
 if(t.reviewKind==='conditional')return 'DODO 建议：条件计划 · 暂不安排时间';
 const s=t.suggestion,prefix=t.reviewDecision==='schedule-draft'?'已确认为日程 · ':'';return prefix+(s?'建议 '+format(s.start)+' – '+s.end.slice(11,16)+' · '+s.minutes+' 分钟 · 未加入日程':'时间待定 · 未加入日程');
}
function dismissReview(t){const l=R.dismissDraft(state,t.id);if(l){save();renderAgenda();if(detail.open)detail.close();announce('树叶已保存','好啦，这不是日程。我会把原文保留为经验或想法。')}}
function correctDraft(t){const current=R.markDraftPlan(state,t.id);if(!current){announce('草稿','这片叶子已不在待确认列表。');renderAgenda();return}save();renderAgenda();openProduct(current)}
function draftRow(t){
 const card=node('article','','draft-card');card.id='row-'+t.id;card.append(node('h3',A.shortTitle(t)),node('p',reviewLabel(t)+(t.demo?' · 演示':'')+(t.deferredAt?' · 已暂缓':'')));
 const actions=node('div','','draft-actions');
 actions.append(btn(t.reviewKind==='plan'?'确认安排':'这是日程',()=>t.reviewKind==='plan'?openProduct(t):correctDraft(t)),btn('再等等',()=>{const current=state.drafts.find(x=>x.id===t.id);if(!current)return;current.deferredAt=new Date().toISOString();if(current.reviewKind==='plan'&&!current.due)current.suggestion=R.draftSuggestion(state,current,new Date(Date.now()+86400000));save();renderAgenda();announce('草稿已保留','好呀，先留着，准备好了再安排。')},'quiet-btn secondary'),btn('这不是日程',()=>dismissReview(t),'quiet-btn secondary'));
 if(t.reason?.includes('时段已有安排'))card.append(node('p',t.reason));card.append(actions);return card;
}
function renderTasks(content,items=state.tasks){if(!items.length){content.append(node('div','还没有日程。点击首页的圆形按钮，随手添加一件事。','empty'));return}
 const sortKey=t=>t.due||t.start||(t.date&&(A.pendingSlot(t)?A.suggestPending(t,state)?.start:null))||(t.date?t.date+'T23:59':'9999');
 const keys=new Map(items.map(t=>[t.id,sortKey(t)]));
 const sorted=[...items].sort((a,b)=>(a.done-b.done)||keys.get(a.id).localeCompare(keys.get(b.id)));
 const groups=new Map();for(const t of sorted){const day=t.date||t.due?.slice(0,10)||t.start?.slice(0,10);const k=t.done?'已完成':!day?'待确认时间':day===A.dateKey(new Date())?'今天':day<A.dateKey(new Date())?'之前未完成':format(day);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t)}
 for(const [k,ts] of groups){content.append(node('h2',k,'group-heading'));for(const t of ts)content.append(taskRow(t))}
}
function renderSearch(content){
 const form=node('form','','search-form'),input=node('input');input.type='search';input.placeholder='搜索日程、想法或兴趣';input.value=query;input.setAttribute('aria-label','搜索记录');
 const b=node('button','搜索','quiet-btn');b.type='submit';form.append(input,b);form.onsubmit=e=>{e.preventDefault();query=input.value.trim();if(query){state.searches.push({text:query,at:new Date().toISOString(),demo:false});save()}renderAgenda()};content.append(form);
 content.append(node('p','搜索只在本应用中进行，DODO 会从你的本地搜索和待办内容发现关注方向。','search-help'));
 if(query){
 const q=query.toLowerCase();const matches=t=>[t.text,...(t.tags||[])].join(' ').toLowerCase().includes(q),tasks=state.tasks.filter(matches),foundDrafts=drafts().filter(matches),foundLeaves=state.leaves.filter(t=>t.kind!=='draft'&&[t.text,...t.tags].join(' ').toLowerCase().includes(q));
 if(!tasks.length&&!foundDrafts.length&&!foundLeaves.length)content.append(node('p','没有找到本地记录；已保留这次搜索。','empty'));
 else{if(tasks.length)renderTasks(content,tasks);if(foundDrafts.length){content.append(node('h2','草稿','group-heading'));foundDrafts.forEach(t=>content.append(draftRow(t)))}if(foundLeaves.length){content.append(node('h2','树叶','group-heading'));foundLeaves.forEach(t=>{const a=node('a',t.text.slice(0,60),'leaf-search');if(state.garden.unlockedAt)a.href='tree.html?leaf='+encodeURIComponent(t.id);else a.setAttribute('aria-disabled','true');content.append(a)})}}
 }
 const inf=A.infer({...state,drafts:R.planDrafts(state)});content.append(node('h2','DODO 的观察'+(inf.demo?' · 演示':''),'group-heading'));
 content.append(node('p',inf.label?'近期关注：'+inf.label+'（由记录与搜索频次推断，可随新内容变化）。':'还没有足够重复的记录来推断关注方向。','search-help'));
 const count=state.tasks.filter(t=>!t.demo).length;
 content.append(node('p',count>=3?'已记录 '+count+' 条真实待办，其中 '+Math.round(inf.ddlRatio*100)+'% 含截止时间、'+Math.round(inf.detailRatio*100)+'% 为较长描述。已完成 '+inf.completed+' 条。':'还需积累更多真实待办，才能进一步观察截止时间和计划详细程度的习惯。','search-help'));
}
function renderAgenda(){
 const content=$('#agendaContent');content.replaceChildren();all('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('#draftCount').textContent=drafts().length?'('+drafts().length+')':'';
 if(tab==='tasks')renderTasks(content);else if(tab==='drafts'){
 if(!drafts().length)content.append(node('div','没有待分流的草稿。已经确认的日程和经验会各自保留。','empty'));else {content.append(node('p','今天新记下的叶子会先在这里待确认。DODO 的建议可以纠正。','search-help'));[...drafts()].sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).forEach(t=>content.append(draftRow(t)))};
 }else renderSearch(content);
 const demo=$('#demoBar');demo.replaceChildren();demo.className='demo-bar';const hasDemo=[...state.tasks,...state.drafts,...state.searches].some(t=>t.demo);
 demo.append(node('span',(hasDemo?'含演示数据 · ':'')+(storageOK?(DodoSync.active?'已连接私人花园':'本机记录'):'本次数据未能存入浏览器')));
 const syncButton=btn('开启同步',openData,'data-link');DodoSync.decorate(syncButton);demo.append(syncButton,btn('数据迁移',openData,'data-link'));
 if(hasDemo)demo.append(btn('清除演示数据',()=>{state.tasks=state.tasks.filter(t=>!t.demo);state.drafts=state.drafts.filter(t=>!t.demo);state.searches=state.searches.filter(t=>!t.demo);state.leaves=state.leaves.filter(t=>!t.demo);state.demoOff=true;save();renderAgenda()},''));
}
function downloadBackup(raw){
 const blob=new Blob([raw],{type:'application/json'}),url=URL.createObjectURL(blob),a=node('a');
 a.href=url;a.download='DODO-'+A.dateKey(new Date())+'-备份.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function openData(){
 returnToAgenda=agenda.open||returnToAgenda;if(agenda.open)agenda.close();
 const box=$('#detailContent');box.replaceChildren();$('#detailTitle').textContent='数据迁移';
 const status=node('p','','detail-note');status.setAttribute('role','status');
 const summary=s=>{const n=Backup.summary(s);return n.tasks+' 条日程 · '+n.leaves+' 片树叶 · '+n.drafts+' 个草稿 · '+(n.unlocked?'花园已开启（'+n.trees+' 棵树）':'花园未开启')};
 box.append(node('p',summary(state),'detail-main'));DodoSync.panel(box,state);

 const actions=node('div','','detail-actions draft-alternatives');
 actions.append(btn('导出当前备份',()=>{try{downloadBackup(Backup.encode(state));status.textContent='已请求下载备份文件，请确认文件已保存。'}catch{status.textContent='导出失败，请在正式网页重试。'}}));
  actions.append(btn('导出 CSV',()=>{try{const blob=new Blob(['\ufeff'+Backup.csv(state)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='DODO-'+A.dateKey(new Date())+'-记录.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='CSV 已导出。'}catch{status.textContent='CSV 导出失败，请重试。'}}));
 const file=node('input');file.type='file';file.accept='.json,application/json';file.hidden=true;if(!DodoSync.active)actions.append(btn('导入另一端备份',()=>file.click(),'quiet-btn secondary'),file);
 box.append(actions,node('p',DodoSync.active?'导出文件包含私人记录。导入只在本机模式开放，不会通过导入覆盖云端。':'导出包含日程、树叶、草稿、花园与生命点。文件含私人记录，请妥善保管。导入会替换当前数据，不会自动合并。','detail-note'));
 const preview=node('div');box.append(preview,status);
 function showImport(raw){
  try{
   const imported=Backup.decode(raw);preview.replaceChildren(node('p','待导入：'+summary(imported),'detail-main'),node('p','确定后才会替换。当前数据会先保存在本浏览器的恢复备份中；建议也下载一份。','detail-note'));
   preview.append(btn('确认导入并替换',()=>{try{const next=Backup.replace(raw,state,localStorage);state=next;updateGardenLink();renderAgenda();openData();$('#detailContent').append(node('p','导入成功。当前花园与记录已恢复。','detail-note'))}catch(e){status.textContent=e.message}},'main-btn'),btn('取消导入',()=>{preview.replaceChildren();status.textContent='已取消，原数据不变。'},'quiet-btn secondary'));
  }catch(e){preview.replaceChildren();status.textContent=e.message}
 }
 file.onchange=async()=>{const f=file.files?.[0];if(!f)return;try{if(f.size>Backup.MAX_BYTES)throw Error('备份文件过大，请检查文件。');showImport(await f.text())}catch(e){status.textContent=e.message||'无法读取文件。'}finally{file.value=''}};
 try{const prior=localStorage.getItem(Backup.PREVIOUS);if(prior){const restore=node('div','','detail-actions draft-alternatives');if(!DodoSync.active)restore.append(btn('恢复上次导入前的数据',()=>showImport(prior),'quiet-btn secondary'));restore.append(btn('下载上次恢复备份',()=>downloadBackup(prior),'quiet-btn secondary'));box.append(restore)}}catch{}
 if(!detail.open)detail.showModal();
}
function openProduct(t){
 const id=t.id,type=t.type;R.sweep(state);save();t=(type==='draft'?state.drafts:state.tasks).find(x=>x.id===id);if(!t){announce(type==='draft'?'草稿':'花园',type==='draft'?'这个草稿已经处理，可以返回记录查看。':'这颗落果已经化作土壤养分啦，可以去花园的根系看看。');if(detail.open)detail.close();renderAgenda();return}
 selected=t;if(!detail.open)returnToAgenda=agenda.open;if(agenda.open)agenda.close();const box=$('#detailContent');box.replaceChildren();$('#detailTitle').textContent=t.type==='draft'?'确认安排':'日程详情';
 box.append(node('p',t.text,'detail-main'));
 if(t.type==='draft'){
 const form=node('form'),start=node('input'),end=node('input');start.type=end.type='datetime-local';
 const knownDue=t.due||null,s=t.suggestion||(!knownDue?R.draftSuggestion(state,t):null);
 start.value=knownDue?'':s?.start||'';end.value=knownDue||s?.end||'';
 const startLabel=node('label','开始时间（可选）','time-field'),endLabel=node('label','结束／截止时间（可选）','time-field');startLabel.append(start);endLabel.append(end);
 form.append(node('p',reviewLabel(t),'detail-note'),startLabel,endLabel,node('p','两个时间都留空也能加入日程，果实默认挂在今天的位置。','detail-note'));
 const error=node('p','','detail-note');error.setAttribute('role','status');const fix=T.connectRange(start,end,error);const b=node('button','确认并加入日程','main-btn');b.type='submit';form.append(error,b);
 form.append(btn('不设时间，直接加入日程',()=>{
  const task=R.promote(state,t,null,null,{due:null,date:A.dateKey(new Date())});
  if(!task){error.textContent='这条草稿暂时无法加入日程，请先检查记录。';return}
  save();returnToAgenda=false;detail.close();announce('日程已创建','「'+A.shortTitle(task)+'」已经放在今天，时间以后再定也可以。',task);
 },'quiet-btn secondary'));
 form.onsubmit=e=>{e.preventDefault();fix();
 if(start.value&&(!end.value||+new Date(end.value)<=+new Date(start.value))){error.textContent='结束时间需要晚于开始时间。';return}
 if(start.value&&A.conflicts(state,t.id,new Date(start.value),new Date(end.value))){error.textContent='与已安排的日程存在重叠，请选择其他时间。';return}
 const task=R.promote(state,t,start.value,start.value?end.value:null,{due:end.value||null,date:A.dateKey(new Date())});if(!task){error.textContent='该草稿已处理或时间不合法。';return}
 save();returnToAgenda=false;detail.close();announce('安排已确认','好啦，已将「'+A.shortTitle(task)+'」加入日程。'+(task.start?' 开始 '+format(task.start)+'。':task.due?' 截止 '+format(task.due)+'，开始时间待定。':'今天先留一个位置，时间可以稍后再定。'),task);setTimeout(maybeGardenNotice,1000)};
 const pending=btn('暂不定时间，保留日程草稿',()=>{const d=R.markDraftPlan(state,t.id);if(!d)return;save();detail.close();renderAgenda();announce('日程草稿','好啦，我知道这是日程。时间先留着，等你准备好了再安排。',d)},'quiet-btn secondary');
 const alternatives=node('div','','detail-actions draft-alternatives');alternatives.append(pending,btn('这不是日程',()=>dismissReview(t),'quiet-btn secondary'));box.append(form,alternatives);
 }else{
 const status=state.garden.unlockedAt?G.fruitState(t):'growing';
 if(status==='fallen'||status==='recovering'){
  box.append(node('p',labelTask(t),'detail-note'),node('p',status==='fallen'?'这颗果实已经落地。补做需消耗 1 个生命点（演示），放弃或超过七天未处理会化成土壤养分。':'已消耗 1 个生命点；请在补做截止前完成，果实才会回到原来的枝头。','detail-note'));
  if(status==='fallen'){const revive=btn('补做 · 1 生命点',()=>confirmFallen(t,'revive'));revive.disabled=state.lifePoints<1;box.append(revive,node('p','当前生命点：'+state.lifePoints+'（演示）'+(state.lifePoints<1?' · 余额不足':''),'detail-note'))}
  if(status==='recovering')box.append(btn('标记补做完成',()=>{if(toggleTask(t))detail.close()}));
  box.append(btn('放弃补做',()=>confirmFallen(t,'abandon'),'quiet-btn secondary'));
  if(!detail.open)detail.showModal();return;
 }
 const time=btn('',()=>openSlotEditor(t,A.pendingSlot(t)?A.suggestPending(t,state):null),'detail-meta time-edit-button');time.append(node('span',labelTask(t)),node('span','调整时间','edit-time-action'));box.append(time,node('p',t.done?'已完成':'未完成','detail-note'));
 if(t.tags?.length)box.append(node('p',t.tags.map(tag=>'#'+tag).join('  '),'detail-note'));
 window.DodoStep?.show(box,t);
 const actions=node('div','','detail-actions');if(!t.done&&!t.startedAt)actions.append(btn('开始任务',()=>{t.startedAt=new Date().toISOString();save();openProduct(t)}));if(t.startedAt&&!t.done)box.append(node('p','正在记录任务用时 · 完成后用于学习同类任务耗时。','detail-note'));actions.append(btn(t.done?'恢复未完成':'标记完成',()=>{if(toggleTask(t))detail.close()}));actions.append(btn('删除日程',()=>deleteSchedule(t),'quiet-btn secondary danger-text'));box.append(actions);const linked=state.leaves.filter(l=>l.taskId===t.id);if(linked.length){box.append(node('h3','关联树叶','group-heading'));linked.forEach(l=>{const a=node('a',l.text.slice(0,65),'leaf-search');if(state.garden.unlockedAt)a.href='tree.html?leaf='+encodeURIComponent(l.id);else a.setAttribute('aria-disabled','true');box.append(a)})}
 }
 if(!detail.open)detail.showModal();
}
detail.addEventListener('close',()=>{if(returnToAgenda){returnToAgenda=false;renderAgenda();if(!story.dialog.open)agenda.showModal()}else setTimeout(maybeGardenNotice,200)});
agenda.addEventListener('close',()=>setTimeout(maybeGardenNotice,200));
renderAgenda();

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!detail.open&&!cap.open){state=R.load();save();renderAgenda();maybeGardenNotice()}});
window.addEventListener('dodo-updated',()=>{state=R.load();updateGardenLink();renderAgenda();maybeGardenNotice()});
window.addEventListener('storage',e=>{if(e.key===R.KEY&&!detail.open&&!cap.open){state=R.load();updateGardenLink();renderAgenda();maybeGardenNotice()}});
setInterval(()=>{if(!cap.open&&!detail.open&&!story.dialog.open){const before=state.tasks.length;R.sweep(state);if(before!==state.tasks.length){save();renderAgenda()}}},60000);
setTimeout(()=>{if(!document.querySelector('dialog[open]'))maybeGardenNotice()},500);
const requested=new URLSearchParams(location.search);if(requested.has('task')||requested.has('draft')){const t=state.tasks.find(t=>t.id===requested.get('task'))||drafts().find(t=>t.id===requested.get('draft'));if(t){cancelAuto();urgentShown=true;openProduct(t)}}
