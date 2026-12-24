(function(){
'use strict';
const W=573,H=1005;
const viewport=document.querySelector('#viewport'), scene=document.querySelector('#scene'), hotspotLayer=document.querySelector('#hotspots');
const modal=document.querySelector('#details'), title=document.querySelector('#dialogTitle'), typeLabel=document.querySelector('#typeLabel'), body=document.querySelector('#dialogBody'), notice=document.querySelector('#notice');
const A=window.DodoAgent,R=window.DodoRecords,T=window.DodoTime,G=window.DodoGarden;
let state=R.load(),g=G.ensure(state);
if(!g.unlockedAt){location.replace('index.html');return}
g.celebrationDone=true;R.save(state);
const story=window.DodoStory.mount(),request=new URLSearchParams(location.search);
let tree=G.active(state);
if(request.has('leaf')){const leaf=state.leaves.find(l=>l.id===request.get('leaf'));if(leaf?.treeId){G.selectTree(state,leaf.treeId);tree=G.active(state)}}
const live=document.querySelector('#livingObjects'),patches=document.querySelector('#fruitPatches');
let objects=[],toastTimer=null;
const level=n=>R.LEVELS[n]||R.LEVELS[0];
const entries=[
 {id:'back',label:'Back 返回',kind:'back',poly:[[9,35],[15,10],[102,7],[110,37],[37,48],[29,63],[15,60],[10,49]]},
 {id:'fruit1',label:'果实：阅读 30 分钟',kind:'fruit',i:0,poly:[[79,78],[90,53],[115,35],[142,34],[162,47],[173,65],[166,91],[148,114],[126,129],[104,128],[86,112],[77,94]]},
 {id:'fruit2',label:'果实：晨间散步',kind:'fruit',i:1,poly:[[410,61],[422,41],[445,30],[470,32],[483,47],[486,70],[477,94],[459,109],[437,106],[418,91]]},
 {id:'fruit3',label:'果实：整理研究笔记',kind:'fruit',i:2,poly:[[171,208],[184,188],[207,178],[224,185],[236,203],[237,223],[226,244],[207,259],[187,254],[173,241],[168,224]]},
 {id:'fruit4',label:'果实：尝试一道新菜',kind:'fruit',i:3,poly:[[445,238],[455,216],[477,202],[496,199],[515,211],[528,231],[530,251],[515,280],[494,290],[471,283],[453,269],[445,253]]},
 {id:'fruit5',label:'果实：专注学习',kind:'fruit',i:4,poly:[[72,326],[85,302],[112,280],[138,277],[163,288],[177,312],[179,333],[163,357],[142,371],[115,372],[86,357],[75,341]]},
 {id:'fruit6',label:'果实：与朋友交流',kind:'fruit',i:5,poly:[[279,369],[291,350],[308,336],[328,337],[344,354],[353,378],[350,395],[335,407],[314,412],[292,402],[279,389]]},
 {id:'fruit7',label:'果实：睡前回顾',kind:'fruit',i:6,poly:[[511,425],[520,405],[539,391],[557,389],[573,398],[573,451],[558,468],[537,475],[521,463],[510,446]]},
 {id:'fruit8',label:'果实：户外观察',kind:'fruit',i:7,poly:[[214,624],[221,609],[241,595],[263,588],[280,601],[288,626],[282,642],[265,654],[245,657],[226,647]]},
 {id:'fruit9',label:'果实：制定本周计划',kind:'fruit',i:8,poly:[[101,649],[119,630],[145,623],[167,632],[183,650],[189,673],[177,694],[156,709],[133,710],[113,698],[100,680]]},
 {id:'house1',label:'房屋：阅读与学习',kind:'house',name:'阅读与学习',items:[0,2],poly:[[166,61],[188,50],[215,55],[227,65],[244,92],[240,126],[176,128],[174,97],[164,97]]},
 {id:'house2',label:'房屋：生活与探索',kind:'house',name:'生活与探索',items:[1,3,7],poly:[[439,115],[472,98],[495,108],[504,127],[493,134],[505,149],[492,169],[453,167],[448,147],[439,145]]},
 {id:'house3',label:'房屋：研究与创作',kind:'house',name:'研究与创作',items:[2,4],poly:[[229,199],[249,183],[268,181],[282,200],[279,290],[265,299],[227,299],[223,257],[237,244],[242,222]]},
 {id:'house4',label:'房屋：日常照顾',kind:'house',name:'日常照顾',items:[3,6],poly:[[445,289],[478,278],[498,282],[509,295],[508,341],[448,343],[449,311],[441,307]]},
 {id:'house5',label:'房屋：专注与习惯',kind:'house',name:'专注与习惯',items:[4,8],poly:[[77,405],[103,377],[130,372],[154,379],[171,406],[167,437],[136,455],[77,445]]},
 {id:'house6',label:'房屋：交流与启发',kind:'house',name:'交流与启发',items:[5,7],poly:[[260,423],[279,403],[295,407],[315,415],[331,405],[338,425],[323,444],[297,456],[261,453]]},
 {id:'small',label:'树上小挂件：灵感记录',kind:'inspire',poly:[[119,577],[132,560],[146,560],[158,572],[162,590],[158,607],[144,621],[128,617],[114,606],[115,590]]},
 {id:'mail',label:'经验信箱',kind:'mail',poly:[[368,878],[378,835],[417,829],[440,838],[452,858],[443,879],[416,886],[418,932],[409,950],[393,950],[402,883],[372,882]]},
 {id:'mailtext',label:'经验信箱 · 他人经验',kind:'mail',poly:[[453,834],[560,834],[565,874],[560,906],[455,906]]},
 {id:'others',label:'他人经验树',kind:'others',poly:[[388,967],[561,962],[570,989],[562,1003],[385,1003]]}
];
function hitPoint(x,y,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[c,d]=p[j];if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
const fixed=entries.filter(e=>e.kind!=='fruit');
for(const entry of entries.filter(e=>e.kind==='fruit')){
 // Hide the nine baked demonstration fruit circles without altering the hand-drawn source file.
 const patch=document.createElement('div');patch.className='fruit-patch';
 const cx=entry.poly.reduce((v,p)=>v+p[0],0)/entry.poly.length,cy=entry.poly.reduce((v,p)=>v+p[1],0)/entry.poly.length;
 const outline=entry.poly.map(([x,y])=>{const len=Math.hypot(x-cx,y-cy)||1;
   let nx=x+(x-cx)/len*12,ny=y+(y-cy)/len*12;
   if(entry.id==='fruit1')ny=Math.max(32,ny);
   if(entry.id==='fruit8')nx=Math.min(282,nx);
   return [Math.max(4,Math.min(W-4,nx)),Math.max(4,Math.min(H-4,ny))]});
 patch.style.clipPath='polygon('+outline.map(([x,y])=>x/W*100+'% '+y/H*100+'%').join(',')+')';patches.append(patch);
}
for(const entry of fixed){
 const button=document.createElement('button');
 button.type='button';button.className='hotspot';button.setAttribute('aria-label',entry.label);
 button.style.clipPath='polygon('+entry.poly.map(([x,y])=>x/W*100+'% '+y/H*100+'%').join(',')+')';
 button.addEventListener('click',e=>{if(e.detail===0)openEntry(entry);});
 hotspotLayer.append(button);
}
let base=1,scale=1,tx=0,ty=0;
function constrain(){const vw=viewport.clientWidth,vh=viewport.clientHeight,sw=W*scale,sh=H*scale;
 tx=sw<=vw?(vw-sw)/2:Math.min(32,Math.max(vw-sw-32,tx));
 ty=sh<=vh?(vh-sh)/2:Math.min(32,Math.max(vh-sh-32,ty));}
function render(){constrain();scene.style.transform=`translate(${tx}px,${ty}px) scale(${scale})`;document.querySelector('#zoom').value=Math.round(scale/base*100)+'%';document.querySelector('#zoomOut').disabled=scale<=base+0.0001;document.querySelector('#zoomIn').disabled=scale>=base*4-0.0001;}
function reset(){base=Math.min(viewport.clientWidth/W,viewport.clientHeight/H);scale=base;tx=(viewport.clientWidth-W*scale)/2;ty=(viewport.clientHeight-H*scale)/2;render();}
function zoomAt(newScale,x,y){newScale=Math.max(base,Math.min(base*4,newScale));const ratio=newScale/scale;tx=x-(x-tx)*ratio;ty=y-(y-ty)*ratio;scale=newScale;render();}
function centerZoom(factor){zoomAt(scale*factor,viewport.clientWidth/2,viewport.clientHeight/2);}
document.querySelector('#zoomIn').onclick=()=>centerZoom(1.25);
document.querySelector('#zoomOut').onclick=()=>centerZoom(0.8);
document.querySelector('#reset').onclick=reset;
new ResizeObserver(reset).observe(viewport);
viewport.addEventListener('wheel',e=>{e.preventDefault();const r=viewport.getBoundingClientRect();zoomAt(scale*Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top);},{passive:false});
const pointers=new Map();let moved=false, start=null, pinch=null, holdTimer=null, dragFruit=null;
const objAt=(x,y)=>{
 const ordered=[...objects].reverse(),exact=ordered.find(o=>Math.pow((x-o.x)/o.rx,2)+Math.pow((y-o.y)/o.ry,2)<=1);
 if(exact)return exact;
 const candidates=ordered.filter(o=>Math.hypot(x-o.x,y-o.y)<=Math.max(o.rx,o.ry,18)+Math.min(12,9/scale));
 return candidates.sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
};
function cancelHold(){clearTimeout(holdTimer);holdTimer=null}
function dragNode(o){return [...live.children].find(n=>n.dataset.id===o.record.id)}
function local(e){const r=viewport.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function pair(){const [a,b]=[...pointers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
viewport.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;const p=local(e);pointers.set(e.pointerId,p);viewport.setPointerCapture(e.pointerId);
 if(pointers.size===1){start={...p,tx,ty};moved=false;const o=objAt((p.x-tx)/scale,(p.y-ty)/scale);if(o?.kind==='fruit'&&o.record.branchId&&!o.record.done)holdTimer=setTimeout(()=>{dragFruit=o;moved=true;dragNode(o)?.classList.add('fruit-dragging');toast('拖动果实，松开即可放置')},450);}

 else if(pointers.size===2){cancelHold();if(dragFruit){dragFruit=null;renderObjects()}pinch={...pair(),scale,tx,ty};moved=true;viewport.classList.add('dragging');}
});
viewport.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const p=local(e);pointers.set(e.pointerId,p);
 if(dragFruit){const b=dragNode(dragFruit);if(b){b.style.left=((p.x-tx)/scale)+'px';b.style.top=((p.y-ty)/scale)+'px'}return}
 if(start&&Math.hypot(p.x-start.x,p.y-start.y)>6)cancelHold();
 if(pointers.size>=2&&pinch){const q=pair();scale=Math.max(base,Math.min(base*4,pinch.scale*q.d/Math.max(1,pinch.d)));tx=q.x-(pinch.x-pinch.tx)*scale/pinch.scale;ty=q.y-(pinch.y-pinch.ty)*scale/pinch.scale;render();}
 else if(start){if(Math.hypot(p.x-start.x,p.y-start.y)>6)moved=true;if(moved){viewport.classList.add('dragging');tx=start.tx+p.x-start.x;ty=start.ty+p.y-start.y;render();}}
});
function end(e,cancel){if(!pointers.has(e.pointerId))return;const p=local(e);pointers.delete(e.pointerId);cancelHold();if(dragFruit){const o=dragFruit;dragFruit=null;const x=(p.x-tx)/scale,y=(p.y-ty)/scale,b=G.branchGeometry(tree).find(v=>v.id===o.record.branchId);renderObjects();if(!cancel){if(b&&Math.abs(x-b.x)<=30&&y>25&&y<740){G.moveFruit(state,o.record,tree,b.id,x,y);renderObjects()}else chooseBranch(o.record,{x,y})}moved=true}if(!cancel&&!moved&&pointers.size===0){const x=(p.x-tx)/scale,y=(p.y-ty)/scale;const obj=objAt(x,y);if(obj){openObject(obj)}else{const hit=fixed.find(o=>hitPoint(x,y,o.poly));if(hit)openEntry(hit);}}
 if(pointers.size===1){const p=[...pointers.values()][0];start={...p,tx,ty};pinch=null;moved=true;}else if(!pointers.size){start=null;pinch=null;viewport.classList.remove('dragging');}
}
viewport.addEventListener('pointerup',e=>end(e,false));viewport.addEventListener('pointercancel',e=>end(e,true));
function el(tag,txt,cls){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;}
function section(label,txt){body.append(el('h2',label,'section-title'),el('p',txt));}
function item(name,desc,fn){const b=el('button','','item');b.type='button';b.append(el('strong',name),el('small',desc));b.onclick=fn;body.append(b);}
function panel(type,name,demonstration=true){modal.classList.remove('root-panel');typeLabel.textContent=type;title.textContent=name;notice.hidden=!demonstration;body.replaceChildren();if(!modal.open)modal.showModal();}
function openEntry(e){
 if(e.kind==='house'){
  panel('房屋 · 经验分类',e.name,false);
  const map={'阅读与学习':/阅读|学习|读书|笔记|课程/,'生活与探索':/生活|做饭|散步|探索|游览/,'研究与创作':/研究|创作|论文|绘画|速写|设计/,'日常照顾':/生活|做饭|健康|运动|休息/,'专注与习惯':/计划|练习|习惯|专注/,'交流与启发':/交流|讨论|朋友|灵感|感触/};
  const pattern=map[e.name];const matches=objects.filter(o=>o.kind!=='fallen'&&o.kind!=='fallen-fruit'&&pattern?.test(o.record.text));
  if(!matches.length)body.append(el('p','这里还没有这个主题的记录。'));
  else matches.forEach(o=>item(o.kind==='fruit'?A.shortTitle(o.record):o.record.text.slice(0,45),(o.kind==='fruit'?'日程果实':'树叶')+(o.record.demo?' · 演示':''),()=>openObject(o)));
  return;
 }
 if(e.kind==='back'){location.href='index.html';return;}
 if(e.kind==='inspire'){panel('灵感记录','枝头的想法',false);const list=objects.filter(o=>o.kind==='leaf');if(!list.length)body.append(el('p','还没有树叶，点击长叶子了记录想法。'));else list.forEach(o=>item(o.record.text.slice(0,50),level(o.record.importance)+' · '+formatDate(o.record),()=>openObject(o)));return;}
 if(e.kind==='mail'){panel('经验信箱','收到的经验');item('给自己留一点空白','示例来信 · 来自 小禾',()=>{panel('经验信箱 · 来信','给自己留一点空白');section('小禾的经验','每天只给自己安排三个重点任务，给意外和休息留一些空间。');});item('从五分钟开始','示例来信 · 来自 阿林',()=>{panel('经验信箱 · 来信','从五分钟开始');section('阿林的经验','当一件事很难开始时，先试着投入五分钟，而不是要求自己一次完成。');});return;}
 if(e.kind==='others'){panel('他人经验树','浏览他人的经验');item('小禾的经验树','演示 · 生活与习惯',()=>{panel('他人经验树 · 小禾','生活与习惯');section('经验果实','坚持记录每天的一件小事，渐渐发现生活中被忽略的美好。');});item('阿林的经验树','演示 · 学习与成长',()=>{panel('他人经验树 · 阿林','学习与成长');section('经验果实','每周回顾一次做过的事情，用更清晰的方式安排下一周。');});}
}
document.querySelector('#close').onclick=()=>modal.close();
document.querySelector('#returnTree').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
reset();

// Date-ordered placement on the original hand-drawn branches.
const dateOf=t=>t.due||t.start||t.date||'';
const datedSort=G.cmp;
const leafSort=(a,b)=>(a.createdAt||'').localeCompare(b.createdAt||'')||a.id.localeCompare(b.id);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function placeRecords(){
 const out=[],fruits=G.layout(state,tree),positions=new Map(),now=new Date();
 let fallenCount=0;
 fruits.forEach(r=>{
   const anchor=r.gardenAnchor,fruitState=G.fruitState(r,now),radius=G.fruitRadius(r,now);
   let x=anchor.x,y=anchor.y,rx=radius,ry=radius*1.05;
   const grounded=fruitState==='fallen'||fruitState==='recovering';
   if(grounded){const slots=[188,221,256,301,337,370,463,501,537];x=slots[fallenCount%slots.length];y=925-Math.floor(fallenCount/slots.length)*33;rx=17;ry=18;fallenCount++}
   const o={kind:grounded?'fallen-fruit':'fruit',record:r,x,y,rx,ry,fruitState};
   out.push(o);positions.set(r.id,o);
 });
 const leafs=state.leaves.filter(l=>l.treeId===tree.id).sort(leafSort);
 const linked=new Map();
 for(const l of leafs){if(l.fallen)continue;if(l.taskId&&positions.has(l.taskId)){const set=linked.get(l.taskId)||[];set.push(l);linked.set(l.taskId,set)}}
 for(const [id,list] of linked){
  const f=positions.get(id);
  list.forEach((l,i)=>{const ring=Math.floor(i/7),count=Math.min(7,list.length-ring*7),ang=-Math.PI/2+(i%7)*Math.PI*2/count,r=33+ring*23;
   out.push({kind:'leaf',record:l,x:clamp(f.x+Math.cos(ang)*r,16,W-16),y:clamp(f.y+Math.sin(ang)*r,25,f.kind==='fallen-fruit'?950:730),rx:15,ry:11,rotation:ang*180/Math.PI+60});
  });
 }
 const independent=leafs.filter(l=>!l.fallen&&(!l.taskId||!positions.has(l.taskId)));
 independent.forEach((l,i)=>{
  const y=independent.length===1?455:703-i*575/Math.max(1,independent.length-1);
  let x;
  if(l.importance>=2){const choices=[255,314,230,335,205,355];x=choices.find(x=>out.filter(o=>o.kind==='fruit').every(o=>Math.hypot(x-o.x,y-o.y)>42))??285;}
  else {const choices=i%2===0?[48,94,140,180,383,434,505,527]:[525,490,435,385,180,140,94,48];x=choices.find(x=>out.every(o=>Math.hypot(x-o.x,y-o.y)>28)&&fixed.filter(v=>v.kind==='house').every(v=>!hitPoint(x,y,v.poly)))??choices[0];}
  out.push({kind:'leaf',record:l,x,y,rx:l.importance===3?18:15,ry:l.importance===3?13:11,rotation:i%2?25:-28});
 });
 const fallen=leafs.filter(l=>l.fallen);
 fallen.forEach((l,i)=>{const slots=[215,240,324,351,110,95,470,510,541,75];out.push({kind:'fallen',record:l,x:slots[i%slots.length],y:938-Math.floor(i/slots.length)*17,rx:15,ry:10,rotation:(i%3-1)*25+43})});
 (tree.nodules||[]).forEach((n,i)=>{const slots=[230,345,192,384,152,424,112,464];out.push({kind:'root-nodule',nodule:n,record:{id:n.id,text:n.category,importance:0},x:slots[i%slots.length],y:967-Math.floor(i/slots.length)*25,rx:20,ry:12})});
 return out;
}
function paintBranches(){
 const ctx=document.querySelector('#branchCanvas').getContext('2d');ctx.clearRect(0,0,W,H);ctx.lineCap='round';
 for(const b of G.branchGeometry(tree)){ctx.strokeStyle='#626b85b0';ctx.lineWidth=b.parentId?2.2:3.5;ctx.beginPath();ctx.moveTo(b.fromX,b.fromY);ctx.quadraticCurveTo((b.fromX+b.x)/2,b.y+24,b.x,b.y);ctx.stroke();ctx.strokeStyle='#9197a8a8';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#506454';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText(b.name,b.x,b.y-7);
 for(const o of objects.filter(o=>o.kind==='fruit'&&o.record.branchId===b.id&&!o.record.done)){ctx.strokeStyle='#68758b88';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.bezierCurveTo(b.x+(286-b.x)*.24,b.y+(o.y-b.y)*.35,o.x+(286-o.x)*.16,o.y+22,o.x,o.y);ctx.stroke()}}
 for(const o of objects.filter(o=>o.kind==='root-nodule')){ctx.strokeStyle='#85785980';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(286,945);ctx.quadraticCurveTo((286+o.x)/2,952,o.x,o.y);ctx.stroke();const count=Math.min(20,5+o.nodule.contributions.length*2);for(let i=0;i<count;i++){const angle=i*2.399,rad=13+(i%6)*3;ctx.fillStyle=i%2?'#a98a57b0':'#8276569c';ctx.beginPath();ctx.arc(o.x+Math.cos(angle)*rad,o.y+Math.sin(angle)*rad*.47,1+i%2*.6,0,Math.PI*2);ctx.fill()}}
}
function renderObjects(){
 const prior=new Map(objects.map(o=>[o.record.id,o]));R.sweep(state);g=G.ensure(state);tree=G.active(state);objects=placeRecords();if(!R.save(state))return;renderGardenHeader();paintBranches();
 live.replaceChildren();
 objects.forEach(o=>{
  const b=el('button','','living-object '+o.kind+(o.record.done?' completed':'')+(o.fruitState==='recovering'?' recovering':'')+(o.record.kind==='draft'?' draft-leaf':'')+(o.record.importance>=2?' important-leaf':''));
  b.type='button';b.style.left=o.x+'px';b.style.top=o.y+'px';b.style.width=o.rx*2+'px';b.style.height=o.ry*2+'px';
  b.style.setProperty('--rotation',(o.rotation||0)+'deg');
  const name=['fruit','fallen-fruit'].includes(o.kind)?A.shortTitle(o.record):o.record.text;
  b.setAttribute('aria-label',(o.kind==='fruit'?(o.record.done?'成熟果实：':'果实：'):o.kind==='fallen-fruit'?'落地果实：':o.kind==='fallen'?'枯叶：':o.kind==='root-nodule'?'根系瘤：':'树叶：')+name+(o.record.demo?'（演示）':''));
  b.title=name+(o.record.demo?' · 演示':'');
  b.dataset.id=o.record.id;b.dataset.kind=o.kind;
  const previous=prior.get(o.record.id);if((o.kind==='fallen'&&previous?.kind==='leaf')||(o.kind==='fallen-fruit'&&previous?.kind==='fruit')){b.classList.add('falling-leaf');b.style.setProperty('--dx',(previous.x-o.x)+'px');b.style.setProperty('--dy',(previous.y-o.y)+'px')}
  const art=el('span','','record-art');art.setAttribute('aria-hidden','true');b.append(art);
  if(o.kind==='fruit'&&o.record.done){const check=el('span','✓','fruit-check');check.setAttribute('aria-hidden','true');b.append(check)}
  b.onclick=e=>{if(e.detail===0)openObject(o)};
  live.append(b);
 });
 document.querySelector('#pointCount').textContent=state.lifePoints;
}
function toast(text){const t=document.querySelector('#treeToast');t.textContent=text;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3400)}
function button(text,fn,cls='tree-action'){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
function formatDate(r){const d=r.createdAt?new Date(r.createdAt):null;return d&&!Number.isNaN(+d)?new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'numeric',day:'numeric'}).format(d):'日期未记录'}
function field(label,control){const w=el('label',undefined,'tree-field');w.append(el('span',label),control);return w}
function formFields(form,hint={}){
 const tags=el('input');tags.type='text';tags.placeholder='例如：研究 速写 感触';tags.value=(hint.tags||[]).join(' ');
 const importance=el('select');importance.add(new Option('交给 DODO 判断',''));R.LEVELS.forEach((name,i)=>importance.add(new Option(name,String(i))));importance.value=hint.importanceSource==='user'?String(hint.importance):'';
 const link=el('select');link.add(new Option('不关联',''));[...state.tasks].sort(datedSort).forEach(t=>link.add(new Option(A.shortTitle(t)+(t.demo?' · 演示':''),t.id)));link.value=hint.taskId||'';
 form.append(field('重要程度',importance),field('关联日程',link),field('标签（选填）',tags));
 return {importance,link,tags,opts:()=>({importance:importance.value,taskId:link.value,tags:tags.value})};
}
function openCreate(){
 panel('花园','创建树叶',false);
 const form=el('form'),text=el('textarea');text.required=true;text.rows=5;text.placeholder='写下任何想法、感触、经验或待办…';
 const hint=el('p','随手记下，不需要先填写日期。','capture-hint');form.append(text,hint);
 const kind=el('select');kind.add(new Option('DODO 自动判断',''));kind.add(new Option('经验或想法','idea'));kind.add(new Option('日程或计划','plan'));form.append(field('记录类型',kind));
 const fields=formFields(form);
 const submit=el('button','长叶子了','main-btn');submit.type='submit';form.append(submit);
 text.oninput=()=>{const c=R.preview(state,text.value,{captureKind:kind.value});fields.link.disabled=c.kind==='task';hint.textContent=!text.value.trim()?'随手记下，不需要先填写日期。':c.conflict?c.reason:c.kind==='task'?(c.due&&!c.start?'截止 '+T.format(c.due)+' · 开始时间待定。':'日期已确定 · 创建后长成果实并加入日程。'):c.reviewKind==='conditional'?'条件计划 · 先保留为树叶，同时进入草稿。':c.kind==='draft'?'可能是待办 · 草稿待确认。':'可能是经验或想法 · 保留树叶，同时进入草稿供你纠正。'};
 kind.onchange=text.oninput;attachDodoAI(text,kind,hint);
 form.onsubmit=e=>{e.preventDefault();if(!text.value.trim())return;const rec=R.create(state,text.value.trim(),{...fields.opts(),semantic:kind.dataset.semantic,captureKind:kind.value});renderObjects();modal.close();toast(rec.type==='task'?'果实已长成，已加入日程。':'树叶已长出，可在草稿中确认分类。')};
 body.append(form);text.focus();
}
function openObject(o){if(o.kind==='root-nodule'){openNodule(o.nodule);return}const r=o.record;if(o.kind==='fruit'||o.kind==='fallen-fruit')openFruit(r);else if(r.fallen)openFallen(r);else openLeaf(r)}
function openFruit(t){
 const id=t.id;R.sweep(state);t=state.tasks.find(x=>x.id===id);if(!t){renderObjects();openRoots();return}
 const status=G.fruitState(t);
 if(status==='fallen'||status==='recovering'){panel('花园 · 落果',A.shortTitle(t),!!t.demo);body.append(el('p',t.text,'record-text'),el('p',status==='fallen'?'已超过 DDL。七天内可消耗 1 个生命点补做；未处理将化成土壤养分。':'正在补做 · 截止 '+T.format(t.recovery.until)+'。完成后回到原来的枝头。','tree-muted'));
  if(status==='fallen'){const b=button('补做 · 1 生命点',()=>confirmFruitAction(t,'revive'));b.disabled=state.lifePoints<1;body.append(b,el('p','当前生命点：'+state.lifePoints+'（演示）'+(state.lifePoints<1?' · 余额不足':''),'tree-muted'))}
  else body.append(button('标记补做完成',()=>{const current=state.tasks.find(x=>x.id===t.id);if(current&&G.markDone(state,current)){renderObjects();openFruit(current)}else{renderObjects();openFruit(t)}}));
  body.append(button('放弃补做',()=>confirmFruitAction(t,'abandon'),'tree-action secondary'));return
 }
 panel(status==='ripe'?'成熟果实':status==='fallen'?'落地果实':'日程果实',A.shortTitle(t),!!t.demo);
 body.append(el('p',t.text,'record-text'));
 const time=t.due?'截止 '+T.format(t.due):t.start?T.formatRange(t.start,t.end):t.date?T.format(t.date)+' · 时段待确认':'时间待确认';
 body.append(button(time+' · 调整时间',()=>{
  panel('日程果实','调整时间',!!t.demo);
  body.append(el('p',A.shortTitle(t),'record-text'));
  T.mount(body,t,state,{slot:A.pendingSlot(t)?A.suggestPending(t,state):null,onSave:()=>{renderObjects();openFruit(t);toast(t.done?'时间已更新，成熟果实留在原位。':'时间已更新，果实已重新排布。')}});
  body.append(button('取消',()=>openFruit(t),'tree-action secondary'));
 },'tree-time'),el('p',status==='ripe'?'已成熟 · 永远挂在原位':status==='fallen'?'已超过 DDL · 果实落地，日程仍然保留':'生长中 · 越接近 DDL 果实越大','tree-muted'));
 if(tree.goal||t.branchId){const branch=tree.branches.find(b=>b.id===t.branchId);body.append(el('p',(G.mainline(t,tree)?'主干任务':branch?'侧枝 · '+branch.name:'其他事务')+' · '+G.name(tree),'tree-muted'));
 if(!t.done){body.append(button('调整侧枝',()=>chooseBranch(t),'tree-action secondary'));if(!G.mainline(t,tree))body.append(button('纳入主干任务',()=>{t.mainlineOverride=true;delete t.branchId;delete t.gardenAnchor.manual;renderObjects();openFruit(t)},'tree-action secondary'))}}
 else if(!t.done)body.append(button('调整侧枝',()=>chooseBranch(t),'tree-action secondary'));
 if(t.tags?.length)body.append(el('p',t.tags.map(v=>'#'+v).join('  '),'tree-muted'));
 const actions=el('div',undefined,'tree-actions');
 actions.append(button(t.done?'恢复未完成':'标记完成',()=>{if(t.done){t.done=false;delete t.completedAt;delete t.actualMinutes;delete t.startedAt}else G.markDone(state,t);renderObjects();openFruit(t)}),button('打开日程',()=>location.href='index.html?task='+encodeURIComponent(t.id),'tree-action secondary'));
 body.append(actions);
 const related=state.leaves.filter(l=>l.taskId===t.id);
 if(related.length){body.append(el('h2','关联树叶','section-title'));related.forEach(l=>item(l.text.slice(0,60),level(l.importance)+' · '+formatDate(l),()=>openLeaf(l)))}
}
function confirmFruitAction(t,action){
 const id=t.id,revival=action==='revive';panel('花园 · 落果',revival?'开启补做':'放弃补做',!!t.demo);
 body.append(el('p',revival?'消耗 1 个演示生命点，开启七天补做期限。当前余额 '+state.lifePoints+' 点。':'这颗果实将化成土壤养分，只保留简短经验摘录。确认后不能撤回。','record-text'));
 const actions=el('div',undefined,'tree-actions'),status=el('p','','tree-muted');status.setAttribute('role','status');
 const ok=button(revival?'确认补做 · 1 点':'确认放弃',()=>{ok.disabled=true;const current=state.tasks.find(x=>x.id===id);if(!current){status.textContent='这颗果实已经处理。';return}
  if(revival){if(!G.reviveFruit(state,current)){status.textContent=state.lifePoints<1?'生命点不足。':'果实已处理或超过期限。';ok.disabled=false;return}renderObjects();openFruit(current);toast('已开启七天补做期限。')}
  else{const n=G.compost(state,current,new Date(),'主动放弃');if(!n){status.textContent='当前果实已不处于落果状态。';ok.disabled=false;return}renderObjects();openNodule(n);toast('落果已化成土壤养分。')}
 });if(revival&&state.lifePoints<1)ok.disabled=true;
 actions.append(button('取消',()=>openFruit(t),'tree-action secondary'),ok);body.append(actions,status);
}
function openLeaf(l){
 l=state.leaves.find(x=>x.id===l.id);if(!l){openRecords();return}
 const draft=state.drafts.find(d=>d.id===l.id);
 panel(draft?'待分流 · 树叶':'树叶',l.text.slice(0,20)+(l.text.length>20?'…':''),!!l.demo);
 const content=button(l.text,()=>editLeaf(l),'record-text editable-leaf');content.setAttribute('aria-label','编辑树叶内容');body.append(content,el('p',formatDate(l)+' · '+level(l.importance)+(l.importanceSource==='user'?' · 自定义':' · DODO 规则判断'),'tree-muted'));
 if(l.tags.length)body.append(el('p',l.tags.map(v=>'#'+v).join('  '),'tag-line'));
 if(l.taskId){const t=state.tasks.find(t=>t.id===l.taskId);if(t)item('关联日程：'+A.shortTitle(t),'点击查看果实',()=>openFruit(t))}
 if(draft){const label=draft.due?'截止 '+T.format(draft.due)+' · 开始时间待定':draft.reviewKind==='idea'?'DODO 建议：经验或想法':draft.reviewKind==='conditional'?'DODO 建议：条件计划':draft.suggestion?'建议时段：'+T.formatRange(draft.suggestion.start,draft.suggestion.end):'待确认计划';
  body.append(el('p',label,'tree-muted'),button('确认或调整日程',()=>location.href='index.html?draft='+encodeURIComponent(draft.id),'tree-action'),button('这不是日程',()=>{R.dismissDraft(state,l.id);renderObjects();openLeaf(l);toast('已保留为经验或想法。')},'tree-action secondary'))
 }
 const expiry=l.kind!=='draft'&&(l.taskId||l.rootNoduleId||l.importance>=2)?'这片叶子将保留在树上。':'预计 '+new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'}).format(new Date(+new Date(l.hungAt)+R.WEEK))+' 脱落。';
 body.append(el('p',expiry,'tree-muted'),button('编辑树叶',()=>editLeaf(l),'tree-action secondary'));
}
function editLeaf(l){
 l=state.leaves.find(x=>x.id===l.id);if(!l){openRecords();return}
 panel('树叶','编辑树叶',!!l.demo);const form=el('form'),text=el('textarea');text.value=l.text;text.required=true;text.rows=5;
 const kind=el('select');kind.add(new Option('保留分类（未确认草稿重新判断）',''));kind.add(new Option('这不是日程 · 经验或想法','idea'));kind.add(new Option('作为待办 · 转入草稿','plan'));
 form.append(field('内容',text),field('记录类型',kind));
 const fields=formFields(form,l),b=el('button','保存修改','main-btn');b.type='submit';form.append(b,button('取消',()=>l.fallen?openFallen(l):openLeaf(l),'tree-action secondary'));
 form.onsubmit=e=>{e.preventDefault();if(!text.value.trim())return;const current=state.leaves.find(x=>x.id===l.id);if(!current){toast('这片叶子已不存在。');openRecords();return}
 R.updateLeaf(state,current,{...fields.opts(),text:text.value,captureKind:kind.value});renderObjects();if(current.fallen)openFallen(current);else openLeaf(current);toast('树叶已保存。')};body.append(form);text.focus();
}
function openFallen(l){
 panel('花园','枯叶',!!l.demo);
 body.append(el('p','这是一个未实现的想法，也可能只是别的什么微小感触。'),el('p',l.text,'record-text'),el('p',formatDate(l),'tree-muted'));
 const actions=el('div',undefined,'tree-actions');
 actions.append(button('忘了它',()=>{R.forget(state,l.id);renderObjects();modal.close();toast('这片枯叶已从记录中删除。')},'tree-action secondary'),button('拾起它',()=>confirmRescue(l)));
 body.append(actions,button('编辑内容',()=>editLeaf(l),'tree-action secondary'));
}
function confirmRescue(l){
 panel('生命点','你的叶子将被重挂枝头',false);
 body.append(el('p','拾起这片叶子需要消耗 '+R.RESCUE_COST+' 个生命点。'),el('p','当前余额：'+state.lifePoints+'（演示）','tree-muted'),el('p','生命点正式版拟付费获得。本原型使用演示额度，不会发生真实扣费。','tree-muted'));
 const actions=el('div',undefined,'tree-actions'),ok=button('确认拾起 · 1 点',()=>{if(R.rescue(state,l.id)){renderObjects();openLeaf(l);toast('叶子已重挂枝头。')}});ok.disabled=state.lifePoints<R.RESCUE_COST;
 actions.append(button('取消',()=>openFallen(l),'tree-action secondary'),ok);body.append(actions);
 if(ok.disabled)body.append(el('p','演示生命点不足；本原型未接入购买。','tree-muted'));
}
function openNodule(n){
 panel('花园 · 根系瘤',n.category,false);modal.classList.add('root-panel');
 body.append(el('p','由 '+n.contributions.length+' 颗落果转化而来。没有白走的时光。','tree-muted'),el('h2','DODO 的建议','section-title'),el('p',n.advice),el('p','本地规则建议，不代表真实失败原因。','tree-muted'),el('h2','贡献日程','section-title'));
 for(const c of [...n.contributions].reverse())body.append(el('p',c.title+(c.demo?' · 演示':'')+' · '+c.reason+(c.due?' · '+T.format(c.due):''),'record-text'));
 body.append(button('全部根系瘤',openRoots,'tree-action secondary'));
}
function openRoots(){panel('花园 · 根系','土壤养分',false);modal.classList.add('root-panel');const ns=tree.nodules||[];body.append(el('p','落果留下的经验，会继续滋养这棵树。已转化 '+ns.reduce((a,n)=>a+n.contributions.length,0)+' 颗果实。','tree-muted'));if(!ns.length)body.append(el('p','还没有根系瘤。','tree-muted'));ns.forEach(n=>item(n.category,n.contributions.length+' 条经验',()=>openNodule(n)))}
function chooseBranch(t,xy=null){
 panel('花园 · 侧枝',xy?'要挂到新的侧枝上吗？':'调整侧枝',!!t.demo);
 body.append(el('p','选择已有侧枝或创建新方向。纵向仍按绝对时间排序。','tree-muted'));
 for(const b of tree.branches||[])item((b.parentId?'　↳ ':'')+b.name,b.parentId?'子侧枝':'侧枝',()=>{if(G.moveFruit(state,t,tree,b.id,xy?.x,xy?.y)){renderObjects();openFruit(t)}});
 const form=el('form'),name=el('input'),parent=el('select');name.placeholder='侧枝名称';name.maxLength=18;name.required=true;
 parent.add(new Option('主干上的新侧枝',''));for(const b of (tree.branches||[]).filter(b=>!b.parentId&&tree.branches.filter(c=>c.parentId===b.id).length<2))parent.add(new Option('挂在「'+b.name+'」下',b.id));
 const submit=el('button','创建并挂上果实','main-btn');submit.type='submit';form.append(field('名称',name),field('所属方向',parent),submit);form.onsubmit=e=>{e.preventDefault();const b=G.createBranch(tree,name.value,parent.value||null);if(b&&G.moveFruit(state,t,tree,b.id,xy?.x,xy?.y)){renderObjects();openFruit(t)}};body.append(form,button('取消',()=>openFruit(t),'tree-action secondary'));
}
function branchDirectory(){panel('花园 · 树冠','侧枝目录',false);const bs=tree.branches||[];if(!bs.length)body.append(el('p','还没有侧枝。与目标相关的支持任务会自动长出方向，也可以在果实详情里手动设置。','tree-muted'));for(const b of bs.filter(b=>!b.parentId)){body.append(el('h2',b.name,'section-title'));for(const p of [b,...bs.filter(c=>c.parentId===b.id)]){if(p!==b)body.append(el('p','↳ '+p.name,'tree-muted'));for(const t of G.tasksIn(state,tree).filter(t=>t.branchId===p.id&&t.id))item(A.shortTitle(t),G.fruitState(t)==='ripe'?'已成熟':'日程果实',()=>openFruit(t))}}}
function openRecords(){
 panel('花园','我的记录',false);body.append(button('侧枝目录',branchDirectory,'tree-action secondary'),button('根系 · 土壤养分',openRoots,'tree-action secondary'));
 const fruits=objects.filter(o=>o.kind==='fruit'||o.kind==='fallen-fruit').sort((a,b)=>datedSort(b.record,a.record)),leaves=objects.filter(o=>o.kind==='leaf').sort((a,b)=>leafSort(b.record,a.record)),fallen=objects.filter(o=>o.kind==='fallen');
 for(const [label,list] of [['果实',fruits],['树叶',leaves],['枯叶',fallen]]){body.append(el('h2',label+'（'+list.length+'）','section-title'));if(!list.length)body.append(el('p','暂无记录','tree-muted'));list.forEach(o=>item(['fruit','fallen-fruit'].includes(o.kind)?A.shortTitle(o.record):o.record.text.slice(0,50),['fruit','fallen-fruit'].includes(o.kind)?(dateOf(o.record)?T.format(dateOf(o.record)):'日期待确认')+(o.kind==='fallen-fruit'?' · 已落地':'')+(o.record.demo?' · 演示':''):(level(o.record.importance)+' · '+formatDate(o.record)+(o.record.demo?' · 演示':'')),()=>openObject(o)))}
}
document.querySelector('#newLeaf').onclick=openCreate;
document.querySelector('#allRecords').onclick=openRecords;
document.querySelector('#lifePoints').onclick=()=>{panel('生命点','生命点余额',false);body.append(el('p',state.lifePoints+' 点（演示额度）','record-text'),el('p','拾起枯叶或开启一次落果补做均消耗 1 点。正式版拟付费获取，目前未接入任何支付或充值服务。','tree-muted'))};
function renderGardenHeader(){
 const list=g.trees,index=list.findIndex(t=>t.id===tree.id),growth=G.growth(tree);
 document.querySelector('#treeName').textContent=G.name(tree);
 document.querySelector('#treeAge').textContent='种下的第 '+(growth.days+1)+' 天';
 document.querySelector('#treePage').textContent=(index+1)+' / '+list.length;
 document.querySelector('#prevTree').hidden=index<=0;
 document.querySelector('#nextTree').hidden=index>=list.length-1&&g.createdCount<=10;
 document.querySelector('#nextTree').setAttribute('aria-label',index<list.length-1?'下一棵树':'开启新的树');
 const trunk=document.querySelector('#trunkGrowth');trunk.style.setProperty('--trunk-w',String(growth.width/(46/W)));trunk.style.setProperty('--trunk-h',String(growth.height));
}
function saveGarden(){R.save(state);renderObjects()}
function switchTree(id){G.selectTree(state,id);tree=G.active(state);objects=[];saveGarden();reset();if(!tree.introDone)introTree();else setTimeout(maybeDeviation,200)}
function goalFlow(target,onFinished){
 story.series(['我们可以给它起个名字','现在我有个问题','你现在最想干成什么事？'],()=>{
  function finish(goal){G.setGoal(state,target,goal);saveGarden();story.close();onFinished?.()}
  story.goalInput(finish,()=>finish(''),target.goal)
 });
}
function introTree(){
 if(tree.introDone||story.dialog.open)return;
 const target=tree;
 story.series([
 '瞧！这就是我们的小树啦！果实藏着待办，叶子藏着我们的想法和经历。',
 '不管今天做了多少事，小树都会悄悄长高、长粗。我们活过的时间都算数！',
 '你想成为怎样的人呢？最想做成的事会成为它的主干，其他经历也会在树枝上留下痕迹。'
 ],()=>goalFlow(target,maybeDeviation));
}
function requestNewTree(){
 if(modal.open)modal.close();
 story.show('想开启新的树吗？',[{label:'稍后',secondary:true,action:()=>story.close()},{label:'想！',action:()=>{
  story.series(['好呀！新的一棵树，新的方向！以前的小树会一直留在这里。','你现在最想干成什么事？'],()=>{
   function create(goal){const next=G.addTree(state,goal);story.close();if(next){tree=next;objects=[];saveGarden();reset();toast('新树种下啦！')}}
   story.goalInput(create,()=>create(''));
  })
 }}],{onCancel:()=>story.close()});
}
function maybeDeviation(){
 if(modal.open||story.dialog.open||document.hidden||!tree.introDone)return;
 const old=tree.notifiedTier,r=G.deviation(state,tree);if(old!==tree.notifiedTier)R.save(state);if(r?.pending){G.noteTier(r);R.save(state);story.deviation(r,requestNewTree)}
}
document.querySelector('#prevTree').onclick=()=>{const i=g.trees.findIndex(t=>t.id===tree.id);if(i>0)switchTree(g.trees[i-1].id)};
document.querySelector('#nextTree').onclick=()=>{const i=g.trees.findIndex(t=>t.id===tree.id);if(i<g.trees.length-1)switchTree(g.trees[i+1].id);else if(g.createdCount>10)requestNewTree()};
document.querySelector('#treeName').onclick=()=>{
 if(!tree.introDone){introTree();return}
 panel('花园 · 主干',''+G.name(tree),false);
 const growth=G.growth(tree),r=G.deviation(state,tree);
 body.append(el('p','我们活过的时间都算数，可能看起来像没做什么，但我们的生命之树都在变粗变高，没有白走的时光。','record-text'),el('p','已生长 '+growth.days+' 天 · 主干宽度约 '+Math.round(growth.width*100)+'%','tree-muted'));
 if(tree.goal)body.append(el('p','主干目标：'+tree.goal,'tree-muted'));
 if(r)body.append(el('p','近期 '+r.n+' 个真实日程，主线 '+r.main+' 个（'+Math.round(r.ratio*100)+'%）','tree-muted'));
 body.append(button('修改树名',()=>{panel('花园 · 主干','修改树名',false);const form=el('form'),input=el('input'),submit=el('button','保存名称','main-btn');input.value=G.name(tree);input.maxLength=16;input.required=true;submit.type='submit';form.append(field('树的昵称',input),submit);form.onsubmit=e=>{e.preventDefault();if(G.rename(tree,input.value)){saveGarden();modal.close();toast('树名已更新')}};body.append(form)},'tree-action secondary'),button('侧枝目录',branchDirectory,'tree-action secondary'),button('根系 · 土壤养分',openRoots,'tree-action secondary'));
 body.append(button(tree.goal?'调整主干目标':'给潜力树一个方向',()=>{modal.close();goalFlow(tree,maybeDeviation)}));
};
modal.addEventListener('close',()=>setTimeout(maybeDeviation,120));
window.addEventListener('dodo-updated',()=>{state=R.load();g=G.ensure(state);if(!g.unlockedAt){location.replace('index.html');return}tree=G.active(state);renderObjects();maybeDeviation()});
window.addEventListener('storage',e=>{if(e.key===R.KEY&&!modal.open&&!story.dialog.open){state=R.load();g=G.ensure(state);if(!g.unlockedAt){location.replace('index.html');return}tree=G.active(state);renderObjects();maybeDeviation()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!modal.open&&!story.dialog.open){state=R.load();g=G.ensure(state);tree=G.active(state);renderObjects();maybeDeviation()}});
setInterval(()=>{if(!modal.open&&!story.dialog.open){state=R.load();g=G.ensure(state);tree=G.active(state);renderObjects();maybeDeviation()}},60000);
renderObjects();
if(request.has('new')){history.replaceState(null,'','tree.html');setTimeout(()=>{if(!tree.introDone)introTree();else requestNewTree()},200)}
else if(!tree.introDone)setTimeout(introTree,180);
else if(request.has('leaf')){const o=objects.find(o=>o.record.id===request.get('leaf')&&!['fruit','fallen-fruit'].includes(o.kind));if(o)openObject(o)}
else setTimeout(maybeDeviation,200);
})();
