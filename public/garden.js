/* Garden data and layout, independent of rendering. All clocks use elapsed real time. */
(function(root){
'use strict';
const DAY=86400000, A=root.DodoAgent;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const stamp=(v,endOfDay=false)=>{if(!v)return NaN;return +new Date(String(v).length===10?v+(endOfDay?'T23:59:59.999':'T00:00:00'):v)};
const makeTree=(now,goal='')=>({id:A.id(),plantedAt:now.toISOString(),goal:cleanGoal(goal),introDone:false,notifiedTier:0});
const cleanGoal=v=>Array.from(String(v||'').trim()).slice(0,50).join('');
function ensure(s,now=new Date()){
 if(!s.garden){
  const completed=s.tasks.filter(t=>t.done).map(t=>t.completedAt||t.createdAt||now.toISOString()).sort()[0];
  s.garden={unlockedAt:completed||null,celebrationDone:false,welcomeDone:s.tasks.some(t=>!t.demo),createdCount:s.tasks.filter(t=>!t.demo).length,trees:[],activeTreeId:null};
 }
 const g=s.garden;
 if(!Array.isArray(g.trees))g.trees=[];
 if(!Number.isInteger(g.createdCount))g.createdCount=s.tasks.filter(t=>!t.demo).length;
 if(g.unlockedAt&&!g.trees.length){const planted=new Date(g.unlockedAt);g.trees.push(makeTree(Number.isFinite(+planted)?planted:now));g.activeTreeId=g.trees[0].id;}
 if(g.trees.length&&!g.trees.some(t=>t.id===g.activeTreeId))g.activeTreeId=g.trees[0].id;
 for(const t of g.trees){if(!Array.isArray(t.branches))t.branches=[];if(!Array.isArray(t.nodules))t.nodules=[];}
 if(g.trees.length){
  const first=g.trees[0].id,valid=id=>g.trees.some(t=>t.id===id);
  for(const t of s.tasks)if(!valid(t.treeId))t.treeId=first;
  for(const l of s.leaves||[]){const parent=s.tasks.find(t=>t.id===l.taskId);if(parent)l.treeId=parent.treeId;else if(!valid(l.treeId))l.treeId=first}
  for(const d of s.drafts||[]){const leaf=(s.leaves||[]).find(l=>l.id===d.id);d.treeId=leaf?.treeId|| (valid(d.treeId)?d.treeId:first)}
 }
 return g;
}
const active=s=>{const g=ensure(s);return g.trees.find(t=>t.id===g.activeTreeId)||null};
function nickname(goal){
 const v=cleanGoal(goal);if(!v)return '潜力树';
 const brand=v.match(/\bDODO\b/i)||v.match(/(?:——|：|:)[\s]*([A-Za-z][A-Za-z0-9_-]{1,15})/);
 if(brand)return (brand[1]||brand[0]).toUpperCase()+' 树';
 const groups=[[/画手|画家|绘画|插画|美术/,'画手'],[/建筑|建筑师|空间设计/,'建筑'],[/科研|研究|论文/,'研究'],[/音乐|钢琴|吉他/,'音乐'],[/创业|公司/,'创业'],[/写作|作家/,'写作'],[/跑步|马拉松|健身/,'运动'],[/应用|app|软件|agent/i,'应用']];
 const g=groups.find(([re])=>re.test(v));if(g)return g[1]+'树';
 return (v.replace(/^我想|^成为|^做一个|^做一名|^实现|^完成/,'').replace(/[！!。]+$/,'').slice(0,10)||'潜力')+'树';
}
const name=t=>t?.nickname||nickname(t?.goal);
function rename(tree,value){const n=Array.from(String(value||'').trim()).slice(0,16).join('');if(!n)return false;tree.nickname=n;return true}

function unlock(s,now=new Date()){
 const g=ensure(s,now);if(g.unlockedAt)return false;
 g.unlockedAt=now.toISOString();g.celebrationDone=false;ensure(s,now);return true;
}
function registerTask(s,t,now=new Date(),preferred){
 const g=ensure(s,now);if(!t.demo)g.createdCount++;
 if(g.trees.length)t.treeId=preferred&&g.trees.some(x=>x.id===preferred)?preferred:g.activeTreeId;
 return t;
}
function registerLeaf(s,l,now=new Date()){
 const g=ensure(s,now);if(g.trees.length){const parent=s.tasks.find(t=>t.id===l.taskId);l.treeId=parent?.treeId||g.activeTreeId}
}
function addTree(s,goal,now=new Date()){
 const g=ensure(s,now);if(!g.unlockedAt)return null;
 const tree=makeTree(now,goal);tree.introDone=true;g.trees.push(tree);g.activeTreeId=tree.id;return tree;
}
function selectTree(s,id){const g=ensure(s);if(g.trees.some(t=>t.id===id)){g.activeTreeId=id;return true}return false}
const relatedGroups=[
 [/画手|画家|绘画|美术|插画|漫画|绘本|速写|素描|临摹|画画|手绘|绘制|人物画|水彩|油画/,/画手|画家|绘画|美术|插画|漫画|绘本|速写|素描|临摹|画画|手绘|绘制|人物画|水彩|油画|画稿|练画/],
 [/建筑|空间设计|建筑师|城市规划|综合体/,/建筑|空间|rhino|grasshopper|建模|城市规划|综合体|场地|设计图/i],
 [/研究|学术|论文|科研|博士|研究生|硕士/,/研究|论文|学术|文献|实验|课题|科研|读书笔记/],
 [/音乐|钢琴|吉他|歌手|作曲/,/音乐|钢琴|吉他|唱歌|声乐|作曲|乐理|练琴/],
 [/英语|日语|语言|外语/,/英语|日语|语言|外语|单词|口语|听力|雅思|托福/],
 [/运动|跑步|健身|马拉松|运动员/,/运动|跑步|健身|瑜伽|训练|马拉松|散步/],
 [/职业|求职|创业|公司|工作|实习/,/求职|简历|面试|创业|公司|工作|实习|项目|作品集/],
 [/阅读|作家|写作|小说/,/阅读|读书|写作|小说|文学|日记|书稿/]
];
function mainline(t,tree){
 if(!tree?.goal)return false;
 if(t.mainlineOverride===true||t.mainlineOverride===false)return t.mainlineOverride;
 if(t.branchId||supportCategory(t,tree))return false;
 const goal=tree.goal.toLowerCase(),text=[t.text,...(t.tags||[])].join(' ').toLowerCase();
 if(/dodo|陪伴式|自律.*应用|agent/i.test(goal)&&/dodo|自律应用|花园|经验树|待办系统|产品需求|日程功能/i.test(text))return true;
 if(relatedGroups.some(([g,p])=>g.test(goal)&&p.test(text)))return true;
 const stripped=goal.replace(/成为|伟大|优秀|一个|一名|实现|我的|人生|目标|想要|我想|努力|能够|坚持|能够|做好|成功|完成|学会|的人|提升|最想/g,'').trim();
 return stripped.length>=2&&text.includes(stripped);
}
function setGoal(s,tree,value){
 const initial=!tree.introDone;
 tree.goal=cleanGoal(value);tree.introDone=true;tree.notifiedTier=0;
 if(initial)for(const t of s.tasks)if(t.treeId===tree.id)delete t.gardenAnchor;
}
const tasksIn=(s,tree)=>s.tasks.filter(t=>t.treeId===tree?.id);
function deviation(s,tree=active(s)){
 if(!tree?.goal)return null;
 // A rolling count of user-created formal tasks, not inferred hours or demo data.
 const items=[...tasksIn(s,tree),...(tree.nodules||[]).flatMap(n=>n.contributions.map(c=>({...c,text:c.title,mainlineOverride:c.mainline})))].filter(t=>!t.demo).map((t,i)=>({t,i})).sort((a,b)=>(b.t.createdAt||'').localeCompare(a.t.createdAt||'')||b.i-a.i).slice(0,20).map(v=>v.t);
 const n=items.length,main=items.filter(t=>mainline(t,tree)).length,ratio=n?main/n:0;
 const tier=n<5?0:ratio<.15?3:ratio<.30?2:ratio<.50?1:0;
 if(tier<(tree.notifiedTier||0))tree.notifiedTier=tier;
 return {tree,n,main,ratio,tier,pending:tier>(tree.notifiedTier||0)};
}
function growth(tree,now=new Date()){
 const days=Math.max(0,(+now-stamp(tree?.plantedAt))/DAY||0),m=days/30;
 const width=m<1?.10+.10*m:.30-.10*Math.pow(.5,m-1);
 const height=m<1?1+.08*m:1.16-.08*Math.pow(.5,m-1);
 return {days:Math.floor(days),width,height};
}
function fruitState(t,now=new Date()){
 if(t.done)return 'ripe';
 if(t.recovery)return +now>=stamp(t.recovery.until)?'composted':'recovering';
 const due=stamp(t.due,true);return Number.isFinite(due)&&+now>due?(+now>=due+7*DAY?'composted':'fallen'):'growing';
}
function fruitRadius(t,now=new Date()){
 const when=t.done&&t.completedAt?stamp(t.completedAt):+now;
 const due=stamp(t.due,true);if(!Number.isFinite(due))return 23;
 const remaining=Math.max(0,due-when);
 return 19+15*(1-clamp(remaining/(7*DAY),0,1));
}
function timeKey(t){
 // DDL is the absolute date of a deadline fruit; otherwise use its start, then date.
 const d=stamp(t.due||t.start||t.date,true);
 return Number.isFinite(d)?d:(stamp(t.createdAt)||0);
}
function cmp(a,b){return timeKey(a)-timeKey(b)||(stamp(a.createdAt)||0)-(stamp(b.createdAt)||0)||String(a.id).localeCompare(String(b.id))}
function anchorOrder(a,b){return a.key-b.key||a.created-b.created||String(a.id).localeCompare(String(b.id))}
const keyOf=t=>({key:timeKey(t),created:stamp(t.createdAt)||0,id:t.id});
function hash(id){return Array.from(String(id)).reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,0)}
function horizontal(t,tree){
 const b=tree.branches?.find(b=>b.id===t.branchId);if(b){const g=branchGeometry(tree).find(x=>x.id===b.id);if(g)return clamp(t.gardenAnchor?.manual?t.gardenAnchor.x:g.x+(hash(t.id)%17-8),36,537)}
 const h=hash(t.id),importance=clamp(+t.importance||0,0,3);
 const dist=mainline(t,tree)?31+(3-importance)*10:79+(3-importance)*43;
 return 286+(h%2?1:-1)*(dist+(h%5)*3);
}
function layout(s,tree){
 if(!tree)return [];
 ensureBranches(s,tree);const items=tasksIn(s,tree).sort(cmp);
 // Persist branch-local coordinates. A new fruit is inserted between time-neighbours;
 // completed fruit coordinates are never recomputed, even when other fruit appears.
 for(const t of items){
  const k=keyOf(t),a=t.gardenAnchor;
  if(a&&(!Number.isFinite(a.y)||a.y<=24||a.y>=740))delete t.gardenAnchor;
  if(t.gardenAnchor&&!t.done&&(a.key!==k.key||a.created!==k.created))delete t.gardenAnchor;
 }
 const placed=items.filter(t=>t.gardenAnchor).map(t=>t.gardenAnchor).sort(anchorOrder);
 const fresh=items.filter(t=>!t.gardenAnchor);
 if(!placed.length&&fresh.length){
  // Leave vertical room at both ends for earlier/later records.
  fresh.forEach((t,i)=>{t.gardenAnchor={...keyOf(t),y:fresh.length===1?445:650-i*535/(fresh.length-1),x:horizontal(t,tree)}});
 }else{
  for(const t of fresh){
   const k=keyOf(t);let i=placed.findIndex(a=>anchorOrder(k,a)<0);if(i<0)i=placed.length;
   const lower=i?placed[i-1]:null,upper=i<placed.length?placed[i]:null;
   const bottom=lower?.y??710,top=upper?.y??45;
   const span=lower&&upper?upper.key-lower.key:0;
   const f=span>0?clamp((k.key-lower.key)/span,.22,.78):.5;
   // Use a comfortable spacing at an end where possible, midpoint between fixed fruit.
   const y=!lower?bottom-Math.min(52,(bottom-top)/2):!upper?top+Math.max(0,(bottom-top)-Math.min(52,(bottom-top)/2)):bottom-(bottom-top)*f;
   t.gardenAnchor={...k,y,x:horizontal(t,tree)};placed.splice(i,0,t.gardenAnchor);
  }
 }
 // Place each newly created direction near its earliest fruit, preserving chronological
 // branch order. Coordinates of existing branches stay stable.
 let previousY=728;
 for(const b of tree.branches.filter(v=>!v.parentId)){
  if(!Number.isFinite(b.y)){const rec=items.find(t=>t.branchId===b.id||tree.branches.some(c=>c.parentId===b.id&&c.id===t.branchId));b.y=clamp(rec?.gardenAnchor?.y??previousY-65,48,Math.max(48,previousY-38))}
  previousY=b.y;
 }
 // A user's goal/importance changes affect unripe fruit only.
 for(const t of items)if(!t.done)t.gardenAnchor.x=horizontal(t,tree);
 return items;
}
function markDone(s,t,now=new Date()){
 if(t.done||!canComplete(s,t,now))return false;
 const newly=unlock(s,now);
 const tree=ensure(s,now).trees.find(x=>x.id===t.treeId);
 if(tree)layout(s,tree); // anchor first, then freeze on maturity
 t.done=true;delete t.recovery;t.completedAt=now.toISOString();
 if(t.startedAt&&Number.isFinite(+new Date(t.startedAt)))t.actualMinutes=Math.max(1,Math.round((+now-new Date(t.startedAt))/60000));
 return newly;
}
// Side branches are named categories; each top-level branch has at most two children.
function supportCategory(t,tree){
 if(!tree?.goal)return null;
 const goal=tree.goal,text=[t.text,...(t.tags||[])].join(' ');
 if(/画手|画家|绘画|插画|美术|水彩|艺术/.test(goal)){
  if(/AIGC|AI绘画|生成式|midjourney|stable diffusion/i.test(text))return '创作工具';
  if(/颜料|画材|画笔|水彩纸|色卡|调色|选购.{0,8}画/.test(text))return '画材探索';
  if(/艺术史|美术馆|画展|作品分析|收集.{0,8}(?:参考|素材)|构图理论/.test(text))return '艺术积累';
 }
 if(/DODO|应用|APP|软件|agent/i.test(goal)){
  if(/学习.{0,10}(?:AI|agent|前端|后端|编程)|技术选型|研究.{0,10}(?:框架|模型)|用户访谈|竞品/i.test(text))return '技术与调研';
  if(/绘画|插画|画材|手绘素材|图标设计/.test(text))return '视觉创作';
 }
 return null;
}
function branchGeometry(tree){
 const roots=(tree.branches||[]).filter(b=>!b.parentId);
 const out=[];roots.forEach((b,i)=>{const side=i%2===0?-1:1,y=Number.isFinite(b.y)?b.y:Math.max(65,660-i*65),x=286+side*145;out.push({...b,x,y,side,fromX:286,fromY:y+46});
  (tree.branches||[]).filter(c=>c.parentId===b.id).forEach((c,j)=>{const xx=clamp(x+side*(j?75:48),38,535),yy=Math.max(34,y-(j?72:34));out.push({...c,x:xx,y:yy,side,fromX:x,fromY:y})});
 });return out;
}
function createBranch(tree,label,parentId=null,now=new Date()){
 const name=Array.from(String(label||'').trim()).slice(0,18).join('');if(!name)return null;
 tree.branches ||= [];
 const parent=tree.branches.find(b=>b.id===parentId);
 if(parentId&&(!parent||parent.parentId||tree.branches.filter(b=>b.parentId===parentId).length>=2))return null;
 const existing=tree.branches.find(b=>b.name===name&&b.parentId===parentId);if(existing)return existing;
 const b={id:A.id(),name,parentId,createdAt:now.toISOString()};tree.branches.push(b);return b;
}
function ensureBranches(s,tree){
 tree.branches ||= [];
 for(const t of tasksIn(s,tree)){
  if(t.done&&t.gardenAnchor)continue;
  if(t.mainlineOverride===true){delete t.branchId;continue}
  if(t.branchId&&tree.branches.some(b=>b.id===t.branchId))continue;
  const label=supportCategory(t,tree)||(t.mainlineOverride===false?'支持任务':null);
  if(label&&!t.branchDetached){const b=createBranch(tree,label);if(b)t.branchId=b.id}
 }
}
function moveFruit(s,t,tree,branchId,x,y,now=new Date()){
 if(t.done||fruitState(t,now)!=='growing'||!tree.branches.some(b=>b.id===branchId))return false;
 layout(s,tree);const g=branchGeometry(tree).find(b=>b.id===branchId);if(!g)return false;
 t.branchId=branchId;t.mainlineOverride=false;t.branchDetached=false;
 const a=t.gardenAnchor;
 a.x=clamp(Number.isFinite(x)?x:g.x,g.x-24,g.x+24);a.manual=true;
 // Preserve global absolute-time ordering. Vertical drag cannot invert neighbours.
 const all=tasksIn(s,tree).sort(cmp),i=all.findIndex(v=>v.id===t.id),lo=all[i+1]?.gardenAnchor?.y??28,hi=all[i-1]?.gardenAnchor?.y??735;
 if(Number.isFinite(y)&&lo<=hi)a.y=clamp(y,lo,hi);
 return true;
}
function canComplete(s,t,now=new Date()){
 if(!s.garden?.unlockedAt)return true;
 const st=fruitState(t,now);return st==='growing'||st==='recovering';
}
function reviveFruit(s,t,now=new Date()){
 if(!s.tasks.includes(t)||fruitState(t,now)!=='fallen'||s.lifePoints<1)return false;
 s.lifePoints--;t.recovery={paidAt:now.toISOString(),until:new Date(+now+7*DAY).toISOString()};return true;
}
function failureCategory(t){
 const v=t.text||'';
 for(const [re,label] of [[/绘画|画画|速写|临摹|画材|水彩|插画|颜料/,'创作与绘画'],[/论文|研究|文献|实验|课题|学习|复习|考试/,'学习与研究'],[/开发|代码|APP|agent|DODO|项目|设计/i,'项目与开发'],[/面试|简历|求职|工作|交付/,'工作与求职'],[/运动|跑步|健身/,'运动与健康']])if(re.test(v))return label;
 return '日常事务';
}
function compost(s,t,now=new Date(),reason='七日未处理'){
 if(t.done||!s.tasks.includes(t)||!['fallen','recovering','composted'].includes(fruitState(t,now)))return null;
 const tree=ensure(s,now).trees.find(b=>b.id===t.treeId);if(!tree)return null;
 const category=failureCategory(t);let n=tree.nodules.find(v=>v.category===category);
 if(!n){n={id:A.id(),category,contributions:[],advice:{'创作与绘画':'试着把练习拆成一个能在短时间内开始的小动作。','学习与研究':'下次可以先明确一个最小交付成果，再给它留出时间。','项目与开发':'先验证最小可行步骤，给调试留出缓冲。','工作与求职':'提前留好准备时间，并把截止日期和行动时间分开。','运动与健康':'从一个轻松、可执行的小目标开始。','日常事务':'下次先确认这件事是否仍然值得做，再安排一个小步骤。'}[category]};tree.nodules.push(n)}
 const title=Array.from(A.shortTitle(t)).slice(0,28).join('');
 n.contributions.push({id:t.id,title,due:t.due,createdAt:t.createdAt,compostedAt:now.toISOString(),reason,mainline:mainline(t,tree),demo:!!t.demo});
 s.tasks=s.tasks.filter(v=>v.id!==t.id);
 for(const l of s.leaves||[])if(l.taskId===t.id){l.taskId=null;l.rootNoduleId=n.id;l.fallen=false}
 return n;
}
function sweepSoil(s,now=new Date()){
 if(!ensure(s,now).unlockedAt)return;
 for(const t of [...s.tasks])if(fruitState(t,now)==='composted')compost(s,t,now,t.recovery?'补做期限结束':'七日未处理');
}
function noteTier(result){if(result?.pending)result.tree.notifiedTier=result.tier}
const api={DAY,ensure,active,name,unlock,registerTask,registerLeaf,addTree,selectTree,mainline,setGoal,tasksIn,deviation,noteTier,growth,fruitState,fruitRadius,timeKey,cmp,layout,markDone,cleanGoal,nickname,rename,branchGeometry,createBranch,ensureBranches,moveFruit,canComplete,reviveFruit,compost,sweepSoil,supportCategory};
root.DodoGarden=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
