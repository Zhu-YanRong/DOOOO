/* Shared, browser-local model for home, agenda and experience tree. */
(function(root){
'use strict';
const A=root.DodoAgent,KEY=root.DodoSync?.key||'dodo-home-v1',WEEK=7*86400000,LEVELS=['不重要','一般','重要','非常重要'],RESCUE_COST=1;
const empty=()=>({tasks:[],drafts:[],leaves:[],searches:[],demoOff:false,lifePoints:3});
function demoState(now=new Date()){
 const today=A.dateKey(now),tomorrow=A.dateKey(A.addDays(now,1));
 return {...empty(),tasks:[
 {id:'demo1',type:'task',text:'今天 18:00 前提交研究笔记',date:today,due:today+'T18:00',start:null,end:null,ddl:true,location:'',done:false,demo:true},
 {id:'demo2',type:'task',text:'明天下午三点练习人物速写',date:tomorrow,start:tomorrow+'T15:00',end:tomorrow+'T15:30',ddl:false,location:'',done:false,demo:true}],
 searches:[{text:'人物速写练习方法',demo:true},{text:'手绘插画构图',demo:true}]};
}
function seedLeaves(s,now){
 if(s.demoLeafSeeded||s.demoOff||!s.tasks.some(t=>t.demo))return s;
 s.demoLeafSeeded=true;
 const old=new Date(+now-8*86400000).toISOString();
 s.leaves.push({id:'demo-leaf-fallen',type:'leaf',kind:'idea',text:'想观察清晨的光影，把它画下来。',createdAt:old,hungAt:old,importance:0,importanceSource:'rule',taskId:null,tags:['演示','光影'],fallen:true,demo:true});
 const target=s.tasks.find(t=>t.id==='demo2');
 if(target)s.leaves.push({id:'demo-leaf-linked',type:'leaf',kind:'idea',text:'画人物时可以先捕捉动作的大轮廓。',createdAt:now.toISOString(),hungAt:now.toISOString(),importance:1,importanceSource:'user',taskId:target.id,tags:['演示','速写'],fallen:false,demo:true});
 return s;
}
function migrate(s,now=new Date()){
 if(!s||!Array.isArray(s.tasks)||!Array.isArray(s.drafts)||!Array.isArray(s.searches))return seedLeaves(demoState(now),now);
 if(!Array.isArray(s.leaves))s.leaves=[];
 if(!Number.isInteger(s.lifePoints)||s.lifePoints<0)s.lifePoints=3;
 for(const d of s.drafts){if(!s.leaves.some(l=>l.id===d.id)){
   const createdAt=d.createdAt||now.toISOString();
   s.leaves.push({...d,type:'leaf',kind:'draft',createdAt,hungAt:createdAt,importance:inferImportance(d.text),tags:[],taskId:null,fallen:false});
 }}
 for(const l of s.leaves){l.tags=Array.isArray(l.tags)?l.tags:[];l.hungAt=l.hungAt||l.createdAt||now.toISOString();l.createdAt=l.createdAt||l.hungAt;l.importance=Number.isInteger(l.importance)?l.importance:inferImportance(l.text);if(l.taskId&&!s.tasks.some(t=>t.id===l.taskId))l.taskId=null}
 // Old drafts retain their IDs and original text. Refresh only the suggestion/classification,
 // never silently promote or discard a user's record.
 for(const d of s.drafts){const l=s.leaves.find(x=>x.id===d.id);if(!d.reviewKind){const c=classifyCapture(d.text,new Date(d.createdAt||now));d.reviewKind=c.kind==='task'?'plan':c.reviewKind||'plan';d.reason=c.reason;d.due=c.due||null;if(d.reviewKind!=='plan')d.suggestion=null}if(d.reviewKind==='plan'&&!d.due&&(!d.suggestion||+new Date(d.suggestion.start)<+now))d.suggestion=draftSuggestion(s,d,now);if(l&&!d.treeId)d.treeId=l.treeId}
 for(const l of s.leaves){if(!l.demo&&!l.fallen&&!l.reviewResolved&&!s.drafts.some(d=>d.id===l.id)&&A.dateKey(new Date(l.createdAt))===A.dateKey(now)){const c=classifyCapture(l.text,new Date(l.createdAt));queueLeaf(s,l,c,now)}}
 return seedLeaves(s,now);
}
function sweep(s,now=new Date()){
 for(const l of s.leaves){if(l.kind!=='draft'&&(l.taskId||l.rootNoduleId||l.importance>=2)){l.fallen=false;continue}
 if(+now-+new Date(l.hungAt)>=WEEK)l.fallen=true;}
 s.drafts=s.drafts.filter(d=>{const l=s.leaves.find(x=>x.id===d.id);if(l?.kind==='idea'&&+now-+new Date(l.hungAt)>=WEEK){l.reviewResolved='expired';return false}return !!l});
 root.DodoGarden?.ensure(s,now);root.DodoGarden?.sweepSoil(s,now);
 return s;
}
function load(now=new Date()){
 try{
  const saved=root.DodoSync?root.DodoSync.read():JSON.parse(localStorage.getItem(KEY));
  if(saved!==null&&(!saved||!['tasks','drafts','searches'].every(k=>Array.isArray(saved[k]))||('leaves' in saved&&!Array.isArray(saved.leaves))))throw Error('invalid record');
  const s=migrate(saved,now);
  root.DodoBackup?.validate(s);
  return sweep(s,now)
 }catch(e){root.DodoSync?.protect();throw Error('原记录无法读取，已停止写入。',{cause:e})}
}
function save(s){
 try{if(root.DodoSync)root.DodoSync.write(s);else localStorage.setItem(KEY,JSON.stringify(s));return true}
 catch{root.DodoSync?.protect(s);return false}
}
function inferImportance(text){
 const s=String(text||'');
 const concrete=/(?:完成|写完|画了|画完|读完|读了|练习了|做了|做完|整理了|参加了|访问了|去了|看了|参观了|记录了|听了|解决了|提交了|学习了|尝试了|进行了|讨论了|分析了|遇到|观察了|和.{1,10}(?:交流|讨论|聊天)|(?:制作|设计|修改|阅读|绘制|研究|完成|撰写|练习|去了|参观|参加)[\u4e00-\u9fa5]{2,})/;
 const emotion=/(开心|高兴|快乐|难过|伤心|失落|感动|激动|兴奋|满意|后悔|遗憾|沮丧|烦恼|害怕|焦虑|紧张|放松|愉快|幸福|惊喜|庆幸|自豪|感慨|喜欢|讨厌|感到|感觉|感受|欣慰|震撼|触动|感激|感慨|温暖|佩服)/;
 if(Array.from(s).length>100&&concrete.test(s)&&emotion.test(s)){return ((s.match(/[!！]/g)||[]).length>=2||/天哪|哇[！!，,]|太棒了|太好了|好感动|竟然|真的太/.test(s))?2:1}
 return 0;
}
function classifyCapture(raw,now=new Date(),override=''){
 const text=String(raw).trim(),c=A.classify(text,now);
 const result=(kind,reason,reviewKind=kind)=>({type:'leaf',kind,text,reason,reviewKind,location:c.location||'',suggestedContext:c});
 if(override==='idea')return result('idea','你选择了经验或想法','idea');
 // Action intent is not the same as vocabulary about actions. Evaluate context first.
 const retrospect=/(昨天|前天|去年|上周|上个月|刚才|刚刚|曾经|以前|原来|我(?:发现|觉得|认为|意识到|明白|学到|感到|领悟)|(?:完成|做完|参加|经历|学到|看|写完|去)了|改变了我|改变了.*认知)/.test(text);
 const principle=/(?:的时候|时)[^。！？]{0,18}(?:不要|不必|别|应该|要注意|尽量|最好|可以|务必)|(?:不要|不必|别)[^。！？]{2,}?(?:也不要|而是|都比|就好|更好)|(?:都比|远比).{1,}(?:更好|要好|重要)|(?:经验|教训|感悟|心得|意味着|说明了|之所以|每当|其实|原来|是一种|是因为|这让我|我希望|应该先|不妨|值得)/.test(text);
 const conditional=/^(?:如果|假如|倘若|要是|万一|等到|等.{1,25}后再|看情况)/.test(text)&&/(?:就|再|则|那么|才|的话|可以)/.test(text);
 const intent=/(?:我要|我得|我需要|我计划|我打算|我准备|打算|计划去|计划在|提醒我|记得|务必|必须|待办[:：]|预约|约好|想去|想做|想练习|想学|想观察)/i.test(text);
 const lead=/^(?:请|想(?:要)?|打算|计划|准备|需要|记得|先|再|今天|今日|今晚|今早|明天|明日|明早|明晚|大后天|后天|下周|(?:周|星期|礼拜)[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]?|\d{1,2}\/\d{1,2}|[\d一二两三四五六七八九十]+点|[\d:：]+|[上下午晚早中凌晨]+|\s|[，,])*\s*(?:下载|上传|安装|配置|备份|导出|导入|收集|获取|抓取|跑(?:通|完|一?下|实验|数据|模型|代码|结果)|测试|检查|验证|调研|分析|处理|制作|开发|部署|发布|上线|投递|申请|投简历|约|问|找|申请|预约|做|写|画|读|看|学|整理|提交|练习|复习|阅读|速写|临摹|研究|买|去|跑步|运动|打电话|回复|设计|完成|修改|开会|会议|面试|报名|缴费|联系|打印|记录|参加|上课|考试|聚餐|吃饭|交|取|出发|见面)/.test(text);
 const clearDate=!!(c.date||c.start||c.due);
 const actionWord=/(?:交付|内测|上线|截止|发布|下载|实验|完成|提交|开会|面试|练习|速写|临摹|上课|复习|考试|聚餐|吃饭|旅行|散步|运动|跑步|健身|约会|买|取|缴费|联系|回复|投递|去|参加|整理|写|读|画|做|听|学习|工作|打印|见面|讨论|出发)/.test(text);
 const commitment=intent||lead||((clearDate||c.ddl)&&actionWord);
 if(override!=='plan'){
  if(conditional)return result('idea','这是尚未确定是否执行的条件计划','conditional');
  if(principle||retrospect||(!intent&&/(?:想通了|意识到了|发现了|学会了|体会到|让我明白|才明白)/.test(text)))return result('idea','更像经验、观察或一般建议，而不是一次待执行的行动','idea');
 }
 if(clearDate&&(override==='plan'||commitment||c.ddl))return {...c,kind:'task',reason:c.due&&!c.start?'明确截止日期，开始时间待定':'有明确时间的行动'};
 if(override==='plan'||commitment)return result('draft','待执行的行动，但没有确定的时间','plan');
 return result('idea','暂时判断为想法或经验，可在草稿中纠正','idea');
}
function tagsOf(text){return [...new Set(String(text||'').split(/[\s,，;；、#]+/).filter(Boolean).map(s=>s.slice(0,24)))].slice(0,12)}
function preview(s,text,opts={},now=new Date()){
 const parsed=classifyCapture(text,now,opts.captureKind);
 if(opts.semantic==='conditional'&&opts.captureKind==='idea')parsed.reviewKind='conditional';
 if(parsed.kind==='task'&&parsed.start){
  const a=new Date(parsed.start),b=parsed.end?new Date(parsed.end):new Date(+a+A.estimateMinutes(text,s)*60000);
  if(A.conflicts(s,null,a,b))return {type:'leaf',kind:'draft',text:parsed.text,reviewKind:'plan',reason:'这个时段已有安排，先保留为草稿。',conflict:true,location:parsed.location};
 }
 return parsed;
}
function create(s,text,opts={},now=new Date()){
 root.DodoGarden?.ensure(s,now);const c=preview(s,text,opts,now),createdAt=now.toISOString(),id=A.id();
 const explicit=opts.importance!==''&&opts.importance!==undefined&&opts.importance!==null&&Number.isInteger(+opts.importance)&&+opts.importance>=0&&+opts.importance<=3;
 const meta={id,text:c.text,createdAt,tags:tagsOf(opts.tags),importance:explicit?+opts.importance:inferImportance(c.text),importanceSource:explicit?'user':'rule',done:false,demo:false};
 if(c.kind==='task'){
   const rec={...c,...meta,type:'task'};s.tasks.push(rec);root.DodoGarden?.registerTask(s,rec,now);return rec;
 }
 const taskId=s.tasks.some(t=>t.id===opts.taskId)?opts.taskId:null;
 const leaf={...meta,type:'leaf',kind:c.kind,taskId,hungAt:createdAt,fallen:false};
 s.leaves.push(leaf);root.DodoGarden?.registerLeaf(s,leaf,now);
 if(c.kind==='idea'&&c.reviewKind!=='conditional'&&(/(?:曾经|以前|原来|我(?:发现|觉得|意识到|明白|感到)|改变了.*认知|想通了)/.test(c.text)||opts.captureKind==='idea')){
  leaf.reviewResolved='experience';
 }else queueLeaf(s,leaf,c,now);
 return leaf;
}
function queueLeaf(s,leaf,c,now=new Date()){
 const reviewKind=c.kind==='task'?'plan':c.reviewKind||(c.kind==='draft'?'plan':'idea'),due=c.due||null;
 const d={id:leaf.id,text:leaf.text,createdAt:leaf.createdAt,treeId:leaf.treeId,importance:leaf.importance,importanceSource:leaf.importanceSource,tags:[...(leaf.tags||[])],demo:!!leaf.demo,type:'draft',reviewKind,reason:c.reason||'',due,location:c.location||'',suggestion:null};
 if(reviewKind==='plan'&&!due)d.suggestion=draftSuggestion(s,d,now);
 const i=s.drafts.findIndex(x=>x.id===leaf.id);if(i>=0)s.drafts[i]=d;else s.drafts.push(d);delete leaf.reviewResolved;return d;
}
function activeDrafts(s){return s.drafts.filter(d=>{const l=s.leaves.find(l=>l.id===d.id);return l&&!l.fallen&&!l.reviewResolved})}
function planDrafts(s){return activeDrafts(s).filter(d=>!d.reviewKind||d.reviewKind==='plan')}
function dismissDraft(s,id){
 const leaf=s.leaves.find(l=>l.id===id);if(!leaf||!s.drafts.some(d=>d.id===id))return null;
 leaf.kind='idea';leaf.reviewResolved='not-schedule';leaf.reviewDecision='not-schedule';s.drafts=s.drafts.filter(d=>d.id!==id);return leaf;
}
function draftSuggestion(s,d,now=new Date()){
 if(d.due)return null;
 const c=A.classify(d.text,new Date(d.createdAt||now));
 if(c.start&&+new Date(c.start)>=+now){
  const end=c.end||A.localISO(new Date(+new Date(c.start)+A.estimateMinutes(d.text,s)*60000));
  if(!A.conflicts(s,d.id,new Date(c.start),new Date(end)))return {start:c.start,end,minutes:Math.round((+new Date(end)-+new Date(c.start))/60000)};
 }
 return A.suggestPending({...d,date:c.date||null},s,now);
}
function markDraftPlan(s,id,now=new Date()){
 const d=s.drafts.find(d=>d.id===id),l=s.leaves.find(l=>l.id===id);
 if(!d||!l||l.fallen)return null;
 const c=classifyCapture(l.text,new Date(l.createdAt||now),'plan');
 l.kind='draft';l.reviewDecision='schedule-draft';delete l.reviewResolved;
 d.reviewKind='plan';d.reviewDecision='schedule-draft';d.reason='用户已确认这是日程';d.due=c.due||null;d.location=c.location||d.location||'';
 d.suggestion=draftSuggestion(s,d,now);delete d.deferredAt;return d;
}
function promote(s,d,start,end,options={}){
 const current=s.drafts.find(x=>x.id===d.id);if(!current||!s.leaves.some(l=>l.id===d.id&&!l.fallen))return null;
 root.DodoGarden?.ensure(s);const leaf=s.leaves.find(l=>l.id===d.id),due=Object.hasOwn(options,'due')?options.due||null:current.due||null;
 const task={...current,...(leaf?{tags:leaf.tags,importance:leaf.importance,importanceSource:leaf.importanceSource}:{}),type:'task',date:(due||start||options.date||'').slice(0,10)||null,start:start||null,end:start?end||null:null,due,ddl:!!due,source:'draft',reviewDecision:'schedule',fuzzy:false};
 if(!task.date||start&&(!end||+new Date(end)<=+new Date(start))||start&&due&&+new Date(end)>+new Date(due))return null;
 for(const k of ['suggestion','fallen','kind','taskId','reviewKind','reason','deferredAt'])delete task[k];
 s.drafts=s.drafts.filter(r=>r.id!==d.id);s.leaves=s.leaves.filter(r=>r.id!==d.id);s.tasks.push(task);root.DodoGarden?.registerTask(s,task,new Date(),leaf?.treeId||d.treeId);return task;
}
function deleteTask(s,id){s.tasks=s.tasks.filter(t=>t.id!==id);for(const l of s.leaves){if(l.taskId===id)l.taskId=null}return sweep(s)}
function forget(s,id){s.leaves=s.leaves.filter(l=>l.id!==id);s.drafts=s.drafts.filter(d=>d.id!==id)}
function rescue(s,id,now=new Date()){
 const l=s.leaves.find(l=>l.id===id);if(!l||!l.fallen||s.lifePoints<RESCUE_COST)return false;
 s.lifePoints-=RESCUE_COST;l.fallen=false;l.hungAt=now.toISOString();return true;
}
function updateLeaf(s,l,opts,now=new Date()){
 const changed=typeof opts.text==='string'&&opts.text.trim()&&opts.text.trim()!==l.text;
 if(changed)l.text=opts.text.trim();
 l.taskId=s.tasks.some(t=>t.id===opts.taskId)?opts.taskId:null;l.tags=tagsOf(opts.tags);
 if(opts.importance!==''&&Number.isInteger(+opts.importance)&&+opts.importance>=0&&+opts.importance<=3){l.importance=+opts.importance;l.importanceSource='user'}else{l.importance=inferImportance(l.text);l.importanceSource='rule'}
 const d=s.drafts.find(d=>d.id===l.id);
 if(opts.captureKind==='idea'){if(d)dismissDraft(s,l.id);else{l.kind='idea';l.reviewResolved='not-schedule'}}
 else if(opts.captureKind==='plan'||changed&&(d||!l.reviewResolved)){
  const c=classifyCapture(l.text,changed?now:new Date(l.createdAt),opts.captureKind==='plan'||l.reviewDecision==='schedule-draft'?'plan':'');
  l.kind=c.kind==='idea'?'idea':'draft';queueLeaf(s,l,c,now);if(opts.captureKind==='plan'||l.reviewDecision==='schedule-draft')markDraftPlan(s,l.id,now);
 }else if(d){d.text=l.text;d.tags=[...l.tags];d.importance=l.importance;d.importanceSource=l.importanceSource}
 root.DodoGarden?.ensure(s,now);sweep(s,now);return l;
}
function normalizeRange(start,end){
 const a=new Date(start),b=new Date(end);
 if(!start||Number.isNaN(+a))return end;
 return !end||Number.isNaN(+b)||b<=a?A.localISO(new Date(+a+3600000)):end;
}
root.DodoRecords={KEY,WEEK,LEVELS,RESCUE_COST,empty,demoState,migrate,sweep,load,save,inferImportance,classifyCapture,preview,tagsOf,create,activeDrafts,planDrafts,dismissDraft,queueLeaf,markDraftPlan,draftSuggestion,promote,deleteTask,forget,rescue,updateLeaf,normalizeRange};
})(typeof window==='undefined'?globalThis:window);
