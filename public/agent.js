/* DODO phase 1: browser-local, explainable rules. No model API and no external data. */
(function(root){
'use strict';
const pad=n=>String(n).padStart(2,'0');
const dateKey=(d)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const localISO=d=>dateKey(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
const dateFromKey=s=>new Date(s+'T00:00:00');
const clone=d=>new Date(+d);
const addDays=(d,n)=>{const v=clone(d);v.setDate(v.getDate()+n);return v};
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const validDate=(y,m,d)=>{const t=new Date(y,m-1,d);return t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d?t:null};
const chineseNum=s=>{if(/^\d+$/.test(s))return Number(s);let map={'零':0,'〇':0,'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};if(s==='十')return 10;if(s.includes('十')){let [a,b]=s.split('十');return (a?map[a]:1)*10+(b?map[b]:0)}return map[s]};
const n='[0-9零〇一二两三四五六七八九十]{1,3}';
const dayMap={'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'日':0,'天':0};
function datePart(text,now){
  let m=text.match(/(\d{4})[年\/-](\d{1,2})[月\/-](\d{1,2})日?/);
  if(m)return {date:validDate(+m[1],+m[2],+m[3]),explicit:true};
  m=text.match(/(\d{1,2})月(\d{1,2})[日号]?/);
  if(m){let d=validDate(now.getFullYear(),+m[1],+m[2]);if(d&&dateKey(d)<dateKey(now))d=validDate(now.getFullYear()+1,+m[1],+m[2]);return{date:d,explicit:true};}
  if((m=text.match(/(\d{1,2})[\/](\d{1,2})(?!\d)/))){let d=validDate(now.getFullYear(),+m[1],+m[2]);if(d&&dateKey(d)<dateKey(now))d=validDate(now.getFullYear()+1,+m[1],+m[2]);return{date:d,explicit:true}}
  // Shorthand MDD/MMDD is accepted only next to a deadline marker, e.g. 1228前.
  if((m=text.match(/(?:^|[^\d])([01]?\d)([0-3]\d)(?=\s*(?:日|号)?\s*(?:之?前|截止|前截止))/))||
     (m=text.match(/(?:截止|最迟|ddl|deadline)\s*[:：]?\s*([01]?\d)([0-3]\d)(?!\d)/i))){
    let d=validDate(now.getFullYear(),+m[1],+m[2]);if(d&&dateKey(d)<dateKey(now))d=validDate(now.getFullYear()+1,+m[1],+m[2]);if(d)return {date:d,explicit:true};
  }
  let relatives=[['大后天',3],['后天',2],['明天',1],['明日',1],['明早',1],['明晚',1],['今天',0],['今日',0],['今晚',0],['今早',0],['今晨',0],['今夜',0]];
  for(const [word,delta] of relatives)if(text.includes(word))return{date:addDays(now,delta),explicit:true};
  if((m=text.match(/(?:(下|本|这)(?:个)?)?(?:周|星期|礼拜)([一二三四五六日天])/))){let delta=(dayMap[m[2]]-now.getDay()+7)%7;if(m[1]==='下'){const monOffset=(now.getDay()+6)%7;delta=7-monOffset+(dayMap[m[2]]+6)%7} else if(m[1]==='本'||m[1]==='这'){delta=(dayMap[m[2]]+6)%7-(now.getDay()+6)%7}return{date:addDays(now,delta),explicit:true}}
  if((m=text.match(/(\d{1,2})[日号](?![时分])/))){let d=validDate(now.getFullYear(),now.getMonth()+1,+m[1]);if(d&&dateKey(d)<dateKey(now)){const next=new Date(now.getFullYear(),now.getMonth()+1,1);d=validDate(next.getFullYear(),next.getMonth()+1,+m[1])}return{date:d,explicit:true}}
  if((m=text.match(/(\d+)\s*(?:天|日)后/)))return{date:addDays(now,+m[1]),explicit:true};
  if(/(下周|下星期|下个星期)/.test(text))return{date:null,explicit:true};
  if(/(本周|这周|这星期|本月|下个月|月底|周末|下月)/.test(text))return{date:null,explicit:true};
  return {date:null,explicit:false};
}
function timePart(text){
  const found=[];const matcher=new RegExp('(?:(上午|下午|晚上|早上|凌晨|中午|傍晚|今晚|明晚|今早|明早|今晨|今夜)\\s*)?('+n+')\\s*[:：]\\s*(\\d{1,2})|(?:(上午|下午|晚上|早上|凌晨|中午|傍晚|今晚|明晚|今早|明早|今晨|今夜)\\s*)?('+n+')(?:点|时)(?:\\s*(半|一刻|三刻|'+n+'分?))?','g');
  let m;while((m=matcher.exec(text))){let segment=m[1]||m[4]||'', h=chineseNum(m[2]||m[5]), part=m[3]||m[6], min=part==='半'?30:part==='一刻'?15:part==='三刻'?45:part?chineseNum(part.replace('分','')):0;
    if(!segment)segment=text.slice(Math.max(0,m.index-10),m.index).match(/(下午|晚上|傍晚|今晚|明晚|今夜)$/)?.[0]||'';
    const midnight=h===12&&/晚上|今晚|明晚|今夜/.test(segment);if(midnight)h=0;else if(/下午|晚上|傍晚|今晚|明晚|今夜/.test(segment)&&h<12)h+=12;if(segment==='中午'&&h<11)h+=12;if(segment==='凌晨'&&h===12)h=0;
    if(h>=0&&h<=23&&min>=0&&min<=59)found.push({hour:h,minute:min,segment,midnight,index:m.index,last:matcher.lastIndex});
  }
  const range=found.length>1&&/[-—~～至到]/.test(text.slice(found[0].last,found[1].index));
  if(range&&!found[1].segment&&/下午|傍晚|晚上|今晚|明晚|今夜/.test(found[0].segment)&&found[1].hour<found[0].hour&&found[0].hour>=12&&found[1].hour<12&&found[1].hour+12>found[0].hour)found[1].hour+=12;
  return {time:found[0]||null,end:range?found[1]:null,explicit:found.length>0||/上午|下午|晚上|早上|凌晨|中午|傍晚|清晨/.test(text)};
}
function classify(raw,now=new Date()){
  const text=raw.trim();
  const dp=datePart(text,now),tp=timePart(text);
  const ddl=/(?:截止|最迟|最后期限|必须.{0,12}完成|ddl|deadline|(?:\d{3,4}|\d{1,2}月\d{1,2}[日号]?|\d{1,2}\/\d{1,2}|\d{4}-\d{1,2}-\d{1,2})\s*(?:之?前|以前)|(?:今天|明天|后天|周[一二三四五六日天]|\d+[号日点时]|\d{1,2}:\d{2})\s*(?:之?前|前完成|前提交)|(?:上午|下午|晚上|今晚|明晚).{0,8}前|[一二三四五六七八九十两]+(?:点|时)(?:半)?前)/i.test(text);
  const placeMatch=text.match(/(?:地点\s*[:：]\s*|(?:前往|去|在|到)\s*)([\u4e00-\u9fa5A-Za-z0-9]{0,22}?(?:图书馆|学校|教室|办公室|会议室|实验室|工作室|医院|超市|咖啡馆|书店|车站|机场|公司|体育馆|健身房|公园|美术馆|展馆|家|楼|室|馆|中心|广场|店|号线|地铁站))/);
  const matchedPlace=placeMatch?.[1];
  const location=(matchedPlace&&!/^(?:投递|申请|联系|面试|提交|参加|下载|查看|完成|准备)/.test(matchedPlace)?matchedPlace:'')||text.match(/地点\s*[:：]\s*([^，。；\n]+)/)?.[1]||'';
  const explicit=dp.explicit||tp.explicit||ddl||!!location;
  if(!explicit)return{type:'draft',text};
  let day=dp.date;if(day&&tp.time?.midnight)day=addDays(day,1);
  let start=null,end=null,due=null;
  if(day){const d=clone(day);d.setHours(tp.time?.hour??0,tp.time?.minute??0,0,0);
    if(ddl){if(!tp.time)d.setHours(23,59,0,0);due=localISO(d);}
    else if(tp.time){start=localISO(d);if(tp.end){const e=clone(day);e.setHours(tp.end.hour,tp.end.minute,0,0);if(e<=d)e.setDate(e.getDate()+1);end=localISO(e)}}
  }
  // Date without a clock stays an all-day item; vague time stays unassigned.
  return{type:'task',text,date:day?dateKey(day):null,start,end,due,location,ddl,fuzzy:(!day&&(dp.explicit||tp.explicit||ddl))||(tp.explicit&&!tp.time)};
}
function estimateMinutes(text,state){
  const custom=text.match(/(\d+(?:\.\d+)?)\s*(分钟|小时)/);if(custom)return Math.max(10,Math.min(240,Math.round(+custom[1]*(custom[2]==='小时'?60:1))));
  const type=topic(text), logs=state.tasks.filter(t=>!t.demo&&t.done&&topic(t.text)===type&&t.actualMinutes>=5&&t.actualMinutes<=240);
  if(logs.length>=2)return Math.round(logs.reduce((s,t)=>s+t.actualMinutes,0)/logs.length/5)*5;
  if(/会议|设计|论文|研究|复习|报告|建模|项目|写作/.test(text))return 60;
  if(/速写|练习|阅读|学习|跑步|运动|做饭|临摹/.test(text))return 30;
  if(/邮件|回复|电话|提醒|缴费|打印|买/.test(text))return 15;
  return 30;
}
function suggest(text,state,now=new Date()){
  const mins=estimateMinutes(text,state);
  const next=clone(now);next.setMinutes(Math.ceil(next.getMinutes()/15)*15,0,0);
  if(next<=now)next.setMinutes(next.getMinutes()+15);
  const collision=(a,b)=>state.tasks.some(t=>{if(t.done||!t.start)return false;const s=new Date(t.start), e=t.end?new Date(t.end):new Date(+s+estimateMinutes(t.text,state)*60000);return a<e&&b>s;});
  for(let i=0;i<14*24*4;i++){
    if(next.getHours()<9)next.setHours(9,0,0,0);
    if(next.getHours()>=21){next.setDate(next.getDate()+1);next.setHours(9,0,0,0)}
    const end=new Date(+next+mins*60000);
    if(end.getHours()>=21||dateKey(end)!==dateKey(next)){next.setDate(next.getDate()+1);next.setHours(9,0,0,0);continue}
    if(!collision(next,end))return{start:localISO(next),end:localISO(end),minutes:mins};
    next.setMinutes(next.getMinutes()+15)
  }
  const end=new Date(+next+mins*60000);return{start:localISO(next),end:localISO(end),minutes:mins};
}
// The original record text is kept intact; this is a presentation-only title.
function shortTitle(record){
 const original=String(record.text||'').trim();let title=original;
 const dateToken=String.raw`(?:\d{4}[年\/-]\d{1,2}[月\/-]\d{1,2}日?|\d{1,2}月\d{1,2}[日号]?|\d{1,2}[\/]\d{1,2}|\d{1,2}[日号]|大后天|后天|明天|明日|今天|今日|(?:下|本|这)?(?:个)?(?:周|星期|礼拜)[一二三四五六日天]|本周|这周|下周|周末|本月|下个月|下月|月底)`;
 const period=String.raw`(?:上午|下午|晚上|早上|凌晨|中午|傍晚|清晨|今晚|明晚|今早|明早|今晨|今夜)`;
 const clock=String.raw`(?:[0-9零〇一二两三四五六七八九十]{1,3}(?:[:：]\d{1,2}|(?:点|时)(?:半|一刻|三刻|[0-9零〇一二两三四五六七八九十]{1,3}分?)?))`;
 const temporal=new RegExp('^(?:(?:'+dateToken+'|'+period+'|'+clock+')(?:\\s*[-—~～至到]\\s*(?:'+period+')?'+clock+')?\\s*(?:之前|以前|前|的时候)?[\\s，,：:；;]*)+');
 const tail=new RegExp('[\\s，,（(]+(?:'+dateToken+'|'+period+'|'+clock+')(?:\\s*(?:'+dateToken+'|'+period+'|'+clock+'))*\\s*(?:之前|以前|前)?[）)\\s。]*$');
 title=title.replace(temporal,'').replace(tail,'').trim();
 if(!record.ddl&&['绘画与创作','音乐与语言','运动与健康'].includes(topic(original))){title=title.replace(/^(?:我想|想要|想|打算)(?=.{2,})/,'').trim();title=title.replace(/^(?:进行|练习|练一练)(?=.{2,})/,'').trim()}
 return title||original;
}
// The old daily list is migrated conservatively: an earlier question counts
// toward today's limit and, for a priority deadline, consumes the current band.
function deadlineBand(now){const h=now.getHours();return h>=8&&h<12?'morning':h>=12&&h<18?'afternoon':h>=18&&h<22?'evening':null}
function priorityDeadline(t,now){return Number(t.importance)===3&&t.due?.slice(0,10)===dateKey(addDays(now,1))}
function deadlineLog(state,now){const day=dateKey(now),old=state.deadlinePromptLog;
 if(old?.date!==day)return {date:day,entries:[]};
 if(Array.isArray(old.entries))return {date:day,entries:old.entries};
 return state.deadlinePromptLog={date:day,entries:[...new Set(old.ids||[])].map(id=>{const t=state.tasks.find(x=>x.id===id);return {id,priority:!!t&&priorityDeadline(t,now),band:deadlineBand(now)||'legacy'}})};
}
function canDeadlinePrompt(state,t,now=new Date()){
 if(!t||t.done||t.start||t.startedAt||t.recovery||!t.due||t.demo||!(new Date(t.due.length===10?t.due+'T23:59:59':t.due)>now))return false;
 const entries=deadlineLog(state,now).entries,own=entries.filter(e=>e.id===t.id);
 if(priorityDeadline(t,now)){
  const band=deadlineBand(now);
  return !!band&&own.length<3&&!own.some(e=>e.band===band);
 }
 return !own.length&&new Set(entries.filter(e=>!e.priority).map(e=>e.id)).size<2;
}
function deadlinePrompt(state,now=new Date(),random=Math.random){
 let options=state.tasks.filter(t=>canDeadlinePrompt(state,t,now));
 // Tomorrow's highest-importance task is entitled to one prompt per band,
 // regardless of the ordinary two-task daily cap.
 if(options.some(t=>priorityDeadline(t,now)))options=options.filter(t=>priorityDeadline(t,now));
 const weight=t=>Math.pow(2,Math.max(0,Math.min(3,Number(t.importance)||0))) * (1+Math.max(0,1-(+new Date(t.due)-+now)/(7*86400000)));
 if(!options.length)return null;let total=options.reduce((a,t)=>a+weight(t),0),r=random()*total;
 for(const t of options){r-=weight(t);if(r<0)return t}return options.at(-1);
}
function logDeadlinePrompt(state,t,now=new Date()){
 if(!canDeadlinePrompt(state,t,now))return false;
 const log=deadlineLog(state,now);
 log.entries.push({id:t.id,priority:priorityDeadline(t,now),band:deadlineBand(now)||'outside',at:now.toISOString()});
 state.deadlinePromptLog=log;return true;
}
function pendingSlot(task){return !task.done&&!task.start&&!task.due}
function conflicts(state,taskId,start,end){
 return state.tasks.some(t=>{if(t.id===taskId||t.done||!t.start)return false;
 const a=new Date(t.start),b=t.end?new Date(t.end):new Date(+a+estimateMinutes(t.text,state)*60000);
 return start<b&&end>a;
 });
}
// Propose within the user's stated day and part of day. Never silently move a
// dated record to another day just to find a free interval.
function suggestPending(task,state,now=new Date()){
 const text=task.text||'',minutes=estimateMinutes(text,state);
 const bands=[[/凌晨/,[0,6]],[/清晨/,[6,9]],[/早上|今早|明早|今晨/,[7,10]],[/上午/,[9,12]],[/中午/,[11,13]],[/下午/,[13,18]],[/傍晚/,[17,20]],[/晚上|今晚|明晚|今夜/,[18,21]]];
 const clock=timePart(text).time;
 const window=bands.find(([re])=>re.test(text))?.[1]||[9,21];
 let first,last;
 if(task.date){first=dateFromKey(task.date);last=clone(first);}
 else{
   first=new Date(now.getFullYear(),now.getMonth(),now.getDate());last=addDays(first,13);
   const created=task.createdAt?new Date(task.createdAt):now;
   const base=Number.isNaN(+created)?now:created;
   const monday=addDays(new Date(base.getFullYear(),base.getMonth(),base.getDate()),-((base.getDay()+6)%7));
   if(/下周|下星期|下个星期/.test(text)){first=addDays(monday,7);last=addDays(first,6)}
   else if(/本周|这周|这星期/.test(text)){first=monday;last=addDays(first,6)}
   else if(/周末/.test(text)){first=addDays(monday,5);last=addDays(first,1)}
   else if(/下个月|下月/.test(text)){first=new Date(base.getFullYear(),base.getMonth()+1,1);last=new Date(base.getFullYear(),base.getMonth()+2,0)}
   else if(/本月|月底/.test(text)){first=new Date(base.getFullYear(),base.getMonth(),1);last=new Date(base.getFullYear(),base.getMonth()+1,0);if(/月底/.test(text))first=addDays(last,-2)}
 }
 if(Number.isNaN(+first)||Number.isNaN(+last))return null;
 for(let day=clone(first);day<=last;day=addDays(day,1)){
  const lo=clone(day),hi=clone(day);lo.setHours(window[0],0,0,0);hi.setHours(window[1],0,0,0);
  if(!task.date&&clock){
    const preferred=clone(day);preferred.setHours(clock.hour,clock.minute,0,0);
    const end=new Date(+preferred+minutes*60000);
    if(preferred>now&&!conflicts(state,task.id,preferred,end))return {start:localISO(preferred),end:localISO(end),minutes};
    continue;
  }
  if(hi<=now)continue;
  const start=clone(lo);if(start<now){start.setTime(Math.ceil(+now/900000)*900000)}
  while(+start+minutes*60000<=hi){const end=new Date(+start+minutes*60000);
    if(!conflicts(state,task.id,start,end))return{start:localISO(start),end:localISO(end),minutes};
    start.setMinutes(start.getMinutes()+15)
  }
 }
 return null;
}
function urgencyRecord(tasks,now=new Date()){
  const today=dateKey(now);
  const candidates=tasks.filter(t=>!t.done&&(t.due&&t.due.slice(0,10)<=today||t.date&&t.date<=today||t.start&&t.start.slice(0,10)<=today));
  const key=t=>t.due||t.start||(t.date+'T23:59');
  return candidates.sort((a,b)=>key(a).localeCompare(key(b)))[0]||null;
}
const themes=[
 ['绘画与创作',/画画|绘画|速写|临摹|插画|素描|设计稿|绘制|画手|绘本|美术|手绘/],
 ['学习与研究',/研究|论文|学习|复习|课程|考试|文献|课题|实验|读书/],
 ['建筑与设计',/建筑|空间|rhino|grasshopper|建模|设计|综合体/i],
 ['运动与健康',/跑步|健身|瑜伽|运动|散步|锻炼/],
 ['职业与项目',/求职|简历|实习|面试|工作|项目|作品集/],
 ['阅读与写作',/写作|阅读|读书|小说|日记|读书笔记/],
 ['生活与烹饪',/做饭|食谱|料理|烹饪|买菜|菜谱/],
 ['音乐与语言',/音乐|钢琴|吉他|英语|日语|外语|口语/]
];
function topic(s){return themes.find(([,pattern])=>pattern.test(s))?.[0]||'其他事务'}
function infer(state){
  const usable=[...state.tasks,...state.drafts,...state.searches].filter(t=>!t.demo);
  const sources=usable.length?usable:[...state.tasks,...state.drafts,...state.searches].filter(t=>t.demo);
  const scores={};for(const t of sources){const k=topic(t.text);if(k==='其他事务')continue;scores[k]=(scores[k]||0)+(t.done?1.4:1)}
  const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]);let label=ranked[0]?.[0];if((ranked[0]?.[1]||0)<2)label=null;
  const realTasks=state.tasks.filter(t=>!t.demo), completed=realTasks.filter(t=>t.done);
  return{label,ranked,sourceCount:sources.length,demo:!usable.length&&sources.length>0,completed:completed.length,ddlRatio:realTasks.length?realTasks.filter(t=>t.ddl).length/realTasks.length:null,detailRatio:realTasks.length?realTasks.filter(t=>t.text.length>=20).length/realTasks.length:null}
}
function importance(state,now=new Date()){
 const inf=infer(state);const real=[...state.tasks,...state.drafts].filter(t=>!t.demo&&!t.done);
 const records=real.length?real:[...state.tasks,...state.drafts].filter(t=>!t.done);
 let match=inf.label?records.find(t=>topic(t.text)===inf.label):null;
 if(match)return{type:'重要提醒'+(match.demo?' · 演示':''),text:'最近你多次关注「'+inf.label+'」。把注意力留给这件事吧：'+match.text+'。',record:match};
 if(inf.label)return{type:'重要提醒'+(inf.demo?' · 演示':''),text:'从你记下和搜索过的内容来看，你最近比较关注「'+inf.label+'」。今天可以给它留一小段专注时间。'};
 let urgent=urgencyRecord(state.tasks,now);if(urgent)return{type:'重要提醒'+(urgent.demo?' · 演示':''),text:'我还在了解你真正重视的事情。先把已经承诺的这件事做好吧：'+urgent.text+'。',record:urgent};
 return{type:'重要提醒',text:'我还在慢慢了解你的目标。先记下一件你真正想做的事吧，之后我会从日程和搜索记录里发现你在意的方向。'}
}
root.DodoAgent={id,dateKey,localISO,addDays,classify,estimateMinutes,suggest,urgencyRecord,infer,importance,topic,shortTitle,pendingSlot,conflicts,suggestPending,deadlinePrompt,logDeadlinePrompt,canDeadlinePrompt,priorityDeadline,deadlineBand};
})(typeof window==='undefined'?globalThis:window);
