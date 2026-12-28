(function(){
'use strict';
const W=573,H=1160;
const viewport=document.querySelector('#viewport'), scene=document.querySelector('#scene'), hotspotLayer=document.querySelector('#hotspots');
const modal=document.querySelector('#details'), title=document.querySelector('#dialogTitle'), typeLabel=document.querySelector('#typeLabel'), body=document.querySelector('#dialogBody'), notice=document.querySelector('#notice');
const A=window.DodoAgent,R=window.DodoRecords,T=window.DodoTime,G=window.DodoGarden;
let state=R.load(),g=G.ensure(state);
if(!g.unlockedAt){location.replace('index.html');return}
g.celebrationDone=true;R.save(state);
const story=window.DodoStory.mount(),request=new URLSearchParams(location.search);
let tree=G.active(state);
if(request.has('leaf')){const leaf=state.leaves.find(l=>l.id===request.get('leaf'));if(leaf?.treeId){G.selectTree(state,leaf.treeId);tree=G.active(state)}}
const live=document.querySelector('#livingObjects');
let objects=[],toastTimer=null,rootsShown=false;
const list=document.querySelector('#rootList');
function revealRoots(show){
 rootsShown=show;
 scene.classList.toggle('roots-visible',show);
 list.hidden=!show;
 hotspotLayer.firstElementChild.setAttribute('aria-expanded',String(show));
 if(show){
  scale=Math.max(base,Math.min(viewport.clientWidth/490,viewport.clientHeight/480,base*4));
  tx=(viewport.clientWidth-W*scale)/2;ty=viewport.clientHeight-H*scale-24;render();
  toast(tree.nodules.length?'点亮起的根系瘤，看看它留下的经验。':'还没有根系瘤。放弃或过期的落果会化成养分。');
 }else{clearTimeout(toastTimer);document.querySelector('#treeToast').hidden=true;reset()}
}
list.onclick=openRoots;
document.addEventListener('click',e=>{
 if(rootsShown&&!e.target.closest('dialog,#rootList,#viewport')&&!modal.open)revealRoots(false);
},true);
const level=n=>R.LEVELS[n]||R.LEVELS[0];
const entries=[
 {id:'roots',label:'根系与土壤养分',kind:'roots',poly:[[0,945],[573,945],[573,H],[0,H]]},
 {id:'small',label:'灵感记录',kind:'inspire',poly:[[111,558],[169,558],[169,617],[111,617]]},
 {id:'mail',label:'经验信箱',kind:'mail',poly:[[361,807],[454,807],[457,893],[422,895],[422,945],[390,945],[390,895],[360,887]]}
];
function hitPoint(x,y,p){if(p===entries[0].poly)return y>=943;let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[c,d]=p[j];if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
const fixed=entries.filter(e=>e.kind!=='fruit');
for(const entry of fixed){
 const button=document.createElement('button');
 button.type='button';button.className='hotspot';button.setAttribute('aria-label',entry.label);
 button.style.clipPath='polygon('+entry.poly.map(([x,y])=>x/W*100+'% '+y/H*100+'%').join(',')+')';
 button.addEventListener('click',e=>{if(e.detail===0)openEntry(entry);});
 hotspotLayer.append(button);
}
let base=1,scale=1,tx=0,ty=0;
function constrain(){const vw=viewport.clientWidth,vh=viewport.clientHeight,sw=W*scale,sh=H*scale;
 tx=sw+78*scale<=vw?(vw-sw)/2:Math.min(39*scale,Math.max(vw-sw-39*scale,tx));
 ty=sh<=vh?vh-sh:Math.min(0,Math.max(vh-sh,ty));}
function render(){constrain();scene.style.transform=`translate(${tx}px,${ty}px) scale(${scale})`;}
function reset(){base=Math.min(viewport.clientWidth/(G.growth(tree).days>=120?515:651),viewport.clientHeight/H);scale=base;tx=(viewport.clientWidth-W*scale)/2;ty=viewport.clientHeight-H*scale;render();}
function zoomAt(newScale,x,y){newScale=Math.max(base,Math.min(base*4,newScale));const ratio=newScale/scale;tx=x-(x-tx)*ratio;ty=y-(y-ty)*ratio;scale=newScale;render();}
new ResizeObserver(reset).observe(viewport);
viewport.addEventListener('wheel',e=>{e.preventDefault();const r=viewport.getBoundingClientRect();zoomAt(scale*Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top);},{passive:false});
const pointers=new Map();let moved=false, start=null, pinch=null, holdTimer=null, dragFruit=null;
const objAt=(x,y)=>{
 if(y>=945&&!rootsShown)return;
 const ordered=objects.filter(o=>rootsShown||o.kind!=='root-nodule').reverse(),exact=ordered.find(o=>Math.pow((x-o.x)/o.rx,2)+Math.pow((y-o.y)/o.ry,2)<=1);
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
function end(e,cancel){if(!pointers.has(e.pointerId))return;const p=local(e);pointers.delete(e.pointerId);cancelHold();if(dragFruit){const o=dragFruit;dragFruit=null;const x=(p.x-tx)/scale,y=(p.y-ty)/scale,b=G.branchGeometry(tree).find(v=>v.id===o.record.branchId);renderObjects();if(!cancel){if(b&&Math.abs(x-b.x)<=30&&y>25&&y<740){G.moveFruit(state,o.record,tree,b.id,x,y);renderObjects()}else chooseBranch(o.record,{x,y})}moved=true}if(!cancel&&!moved&&pointers.size===0){const x=(p.x-tx)/scale,y=(p.y-ty)/scale;const obj=objAt(x,y);if(rootsShown&&y<943){revealRoots(false)}else if(obj){openObject(obj)}else{const hit=fixed.find(o=>hitPoint(x,y,o.poly));if(hit)openEntry(hit);}}
 if(pointers.size===1){const p=[...pointers.values()][0];start={...p,tx,ty};pinch=null;moved=true;}else if(!pointers.size){start=null;pinch=null;viewport.classList.remove('dragging');}
}
viewport.addEventListener('pointerup',e=>end(e,false));viewport.addEventListener('pointercancel',e=>end(e,true));
function el(tag,txt,cls){const n=document.createElement(tag);if(txt)n.textContent=txt;if(cls)n.className=cls;return n;}
function section(label,txt){body.append(el('h2',label,'section-title'),el('p',txt));}
function item(name,desc,fn){const b=el('button','','item');b.type='button';b.append(el('strong',name),el('small',desc));b.onclick=fn;body.append(b);}
function panel(type,name,demonstration=true){modal.classList.remove('root-panel');typeLabel.textContent=type;title.textContent=name;notice.hidden=!demonstration;body.replaceChildren();if(!modal.open)modal.showModal();}
function openEntry(e){
 if(e.kind==='roots'){if(rootsShown)openRoots();else revealRoots(true);return}
 if(e.kind==='inspire'){panel('灵感记录','枝头的想法',false);const list=objects.filter(o=>o.kind==='leaf');if(!list.length)body.append(el('p','还没有树叶，点击长叶子了记录想法。'));else list.forEach(o=>item(o.record.text.slice(0,50),level(o.record.importance)+' · '+formatDate(o.record),()=>openObject(o)));return;}
 if(e.kind==='mail'){panel('经验信箱','收到的经验');item('给自己留一点空白','示例来信 · 来自 小禾',()=>{panel('经验信箱 · 来信','给自己留一点空白');section('小禾的经验','每天只给自己安排三个重点任务，给意外和休息留一些空间。');});item('从五分钟开始','示例来信 · 来自 阿林',()=>{panel('经验信箱 · 来信','从五分钟开始');section('阿林的经验','当一件事很难开始时，先试着投入五分钟，而不是要求自己一次完成。');});body.append(button('他人经验树',()=>openEntry({kind:'others'})));return;}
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
const {variant,loadArt,palette}=DodoArt;
const {blade:drawLeaf,branchBody,canopyWash,underground,nodes}=GardenInk;
const priority=t=>clamp(Number(t.importance)||0,0,3);
function trunkX(y){
 const spine=[[0,266],[118,275],[218,305],[343,302],[452,288],[523,294],[566,276],[683,279],[800,287]];
 const i=spine.findIndex(p=>p[0]>=y);
 if(i<1)return 280;
 const [a,x]=spine[i-1],[b,u]=spine[i];return x+(u-x)*(y-a)/(b-a);
}
const fruitLayers=Array.from({length:5},(_,i)=>loadArt('fruit-'+i));
function radius(l){return [10.8,14,18,22][priority(l)]+variant(l.id,4)*.62+priority(l)*Math.min(2,G.growth(tree).days/85)}
function tilt(f){return ((variant(f.record.id,997)*137%51)-25)*Math.PI/180}
function calyx(f){
 const a=tilt(f),x=-.29*f.rx,y=-1.09*f.rx;
 return [f.x+x*Math.cos(a)-y*Math.sin(a),f.y+x*Math.sin(a)+y*Math.cos(a)];
}
function placeRecords(){
 const out=[],fruits=G.layout(state,tree),positions=new Map(),now=new Date();
 let fallenCount=0;
 fruits.forEach(r=>{
   const anchor=r.gardenAnchor,fruitState=G.fruitState(r,now),radius=G.fruitRadius(r,now);
   let x=anchor.x,y=anchor.y,rx=radius,ry=radius*1.05;
   const grounded=fruitState==='fallen'||fruitState==='recovering';
   if(!grounded){
    const rank=priority(r),centre=trunkX(y),side=anchor.x<286?-1:1;
    if(!anchor.manual){
     const distance=[213,158,107,62][rank]+variant(r.id,19)-9;
     x=clamp(centre+side*distance,31,W-31);
    }
    const distance=Math.abs(x-centre);
    rx=[16,21,27,34][rank]+(radius-23)*.24+clamp((140-distance)*.038,-3,3);
    ry=rx*1.05;
    if(!anchor.manual){
     const clear=u=>out.every(p=>p.kind!=='fruit'||Math.hypot(u-p.x,y-p.y)>p.rx+rx+6);
     if(!clear(x))x=[centre*2-x,x+side*26,centre*2-x-side*26,x+side*49].find(u=>u>rx+3&&u<W-rx-3&&clear(u))??x;
    }
   }
   if(grounded){const slots=[188,221,256,301,337,370,463,501,537];x=slots[fallenCount%slots.length];y=925-Math.floor(fallenCount/slots.length)*33;rx=17;ry=18;fallenCount++}
   if(!grounded&&!anchor.manual){
    const hooks=G.growth(tree).days>=120?[[105,145],[346,268],[33,345],[235,183],[515,205],[129,38],[371,42],[163,286],[440,240],[63,309]]:
     [[190,347],[365,255],[105,455],[86,630],[85,185],[440,185],[288,475],[397,615],[212,510],[452,483],[154,275],[259,224]];
    const free=hooks.filter(([u,v])=>out.every(o=>Math.hypot(o.x-u,o.y-v-ry)>rx+o.rx+3));
    const score=([u,v])=>Math.abs(x-u)+Math.abs(y-v)*.45;
    const hook=free.sort((a,b)=>score(a)-score(b))[0];
    if(hook){x=hook[0];y=hook[1]+ry}
   }
   const o={kind:grounded?'fallen-fruit':'fruit',record:r,x,y,rx,ry,fruitState};
   out.push(o);positions.set(r.id,o);
 });
 const leafs=state.leaves.filter(l=>l.treeId===tree.id).sort(leafSort);
 const linked=new Map();
 for(const l of leafs){if(l.fallen)continue;if(l.taskId&&positions.has(l.taskId)){const set=linked.get(l.taskId)||[];set.push(l);linked.set(l.taskId,set)}}
 for(const [id,list] of linked){
  const f=positions.get(id);
  const base=calyx(f);
  list.forEach((l,i)=>{
   const n=Math.min(4,list.length-4*Math.floor(i/4)),tier=Math.floor(i/4);
   const sign=f.x<trunkX(f.y)?-1:1;
   const overlap=n===1&&variant(l.id,5)===1;
   const angle=n===1?(sign>0?0:Math.PI)+(overlap?.64:-.65)*sign+tilt(f)*.4:
    -Math.PI/2+(i%4-(n-1)/2)*Math.min(1.2,2.64/(n-1));
   const rx=radius(l),reach=rx+tier*48;
   const options=[angle,angle+sign*.8,angle-sign*.87,Math.PI-angle,-Math.PI/2,0,Math.PI];
   const score=a=>{
    const x=base[0]+reach*Math.cos(a),y=base[1]+reach*Math.sin(a);
    let cost=Math.abs(a-angle)*4+Math.abs(Math.abs(x-trunkX(y))-[208,160,98,62][priority(l)])*.09;
    if(x<rx||x>W-rx||y<rx||Math.abs(x-trunkX(y))<rx+20)cost+=200;
    for(const p of out)cost+=Math.max(0,rx+p.rx+(p===f&&overlap?-rx*1.65:0)-Math.hypot(p.x-x,p.y-y))*2;
    return cost;
   };
   const a=options.sort((a,b)=>score(a)-score(b))[0];
   out.push({kind:'leaf',record:l,x:base[0]+reach*Math.cos(a),y:base[1]+reach*Math.sin(a),rx,ry:rx*.91,angle:a,base,tier});
  });
 }
 const independent=leafs.filter(l=>!l.fallen&&(!l.taskId||!positions.has(l.taskId)));
 independent.forEach((l,i)=>{
  const r=radius(l),rank=priority(l),side=variant(l.id,2)?1:-1;
  const start=variant(l.id,507)+105;
  let best=-Infinity,chosen;
  for(let j=0;j<36;j++){
   const y=68+((start+j*103)%627);
   const x=clamp(trunkX(y)+side*(j%2?-1:1)*([220,166,110,62][rank]+(j%5-2)*9),r+5,W-r-5);
   const room=out.reduce((d,o)=>Math.min(d,Math.hypot(o.x-x,o.y-y)-o.rx-r),52);
   if(room>best){best=room;chosen={x,y}}
   if(room>24)break;
  }
  out.push({kind:'leaf',record:l,...chosen,rx:r,ry:r*.91});
 });
 const fallen=leafs.filter(l=>l.fallen);
 fallen.forEach((l,i)=>{const slots=[215,240,324,351,110,95,470,510,541,75];out.push({kind:'fallen',record:l,x:slots[i%slots.length],y:938-Math.floor(i/slots.length)*17,rx:15,ry:10,rotation:(i%3-1)*25+43})});
 (tree.nodules||[]).forEach((n,i)=>{
  const slots=G.growth(tree).days>=120?[[240,994],[297,1030],[431,1022],[147,1127],[247,1080],[86,1080],[522,1091],[31,1111]]:[[213,996],[255,1024],[350,1025],[447,1054],[145,1127],[66,1080],[522,1091],[31,1111]];
  const [x,y]=slots[i%slots.length];
  out.push({kind:'root-nodule',nodule:n,record:{id:n.id,text:n.category,importance:0},x,y:y-Math.floor(i/nodes.length)*30,rx:18,ry:16});
 });
 return out;
}
const pencil=window.DodoPencil;
function urgent(t){const delta=t.due?G.timeKey(t)-Date.now():Infinity;return !t.done&&t.importance>=2&&delta>=0&&delta<=G.DAY}
function sketch(o){
 const art=el('canvas','','record-art'),r=o.rx,t=o.record;
 art.width=9*r;art.height=9*o.ry;
 const c=art.getContext('2d');c.translate(art.width/2,art.height/2);c.scale(3,3);c.imageSmoothingQuality='high';
 if(!o.kind.includes('fruit')){
  const a=o.angle??o.rotation*Math.PI/180;
  drawLeaf(c,t.id,-r*Math.cos(a),-r*Math.sin(a),a,2*r,variant(t.id,4)===1);
  if(o.kind==='fallen')art.style.filter='sepia(1)';
  if(t.kind==='draft')art.style.opacity='.65';
  return art;
 }
 c.rotate(tilt(o));
 const [halo,bloom,body,guide,inner]=fruitLayers;
 const layer=(img,size,x=0,y=0)=>{if(img.naturalWidth)c.drawImage(img,r*(x-size),r*(y-size),2*r*size,2*r*size)};
 art.dataset.state=t.done?'complete':urgent(t)?'urgent':t.importance>=2?'important':'normal';
 // The reference uses occasional offset pink fruit shadows, with the fruit itself left white.
 if(variant(t.id,4)===1){
  c.save();c.globalAlpha=.54;c.fillStyle='#e9aeba';
  c.beginPath();c.ellipse(-r*.35,r*.26,r*.93,r*.96,-.12,0,Math.PI*2);c.fill();c.restore();
 }
 if(t.done||urgent(t)){
  c.save();c.globalAlpha=.75;
  if(t.done)c.filter='hue-rotate(-95deg)';
  layer(bloom,1.25,-.03);layer(halo,1.1);c.restore();
  if(t.done){
   const g=c.createRadialGradient(0,0,r*.82,0,0,r*1.39);
   g.addColorStop(0,'#74aeff00');g.addColorStop(.47,'#468aff99');g.addColorStop(1,'#74aeff00');
   c.fillStyle=g;c.fillRect(-1.4*r,0,2.8*r,1.4*r);
  }
 }
 c.beginPath();c.arc(0,0,.945*r,0,Math.PI*2);c.fillStyle="#fff";c.fill();
 layer(guide,1.022,.04,-.015);layer(inner,.88,-.025,.018);
 const n=variant(t.id,3);
 if(body.naturalWidth){
  if(!n){
   c.drawImage(body,212,930,412,435,-206*r/190,-235*r/190,412*r/190,435*r/190);
   c.save();c.globalAlpha=.58;
   c.drawImage(body,212,930,412,435,-206*r/190+.5,-235*r/190+.2,412*r/190,435*r/190);c.restore();
  }
  else{
   const points=[];
   for(let j=0;j<=58;j++){
    const a=j*Math.PI/29,d=r*(.96+.038*Math.sin(3*a+n*2)+.021*Math.cos(5*a+n));
    points.push([d*Math.cos(a),d*Math.sin(a)]);
   }
   const pen=pencil(c,'outline'+n,palette.ink);
   pen.pressureLine(points,3.6);
   c.drawImage(body,325,930,120,110,-93*r/190,-235*r/190,120*r/190,110*r/190);
  }
 }
 if(t.importance>=2&&!t.done){
  const pen=pencil(c,t.id,palette.red);
  c.globalAlpha=urgent(t)?.68:.48;
  const loop=Array.from({length:52},(_,i)=>{
   const a=i*.132,d=r*(1.13+.038*Math.sin(3*a));
   return [d*Math.cos(a)+.8,d*Math.sin(a)-.3];
  });
  pen.line(t.importance===3?loop:loop.slice(27,37),t.importance===3?1.75:2.7);
  if(t.importance===3)pen.line(loop.slice(10,41).map(([x,y])=>[x-1.5,y+1.15]),1.2);
 }
 // A small foreground blade shares the rotated calyx and masks the rim.
 if(o.kind==='fruit'&&variant(t.id,4)===1){
  c.globalAlpha=1;
  drawLeaf(c,'front'+t.id,-.29*r,-1.09*r,.42,Math.min(29,r*1.13),true);
 }
 if(o.kind==='fallen-fruit')art.style.filter='sepia(.95)';
 return art;
}
let paintedTree;
function paintBranches(newIds){
 scene.querySelectorAll('.growing-twig').forEach(layer=>layer.remove());
 const ctx=document.querySelector('#branchCanvas').getContext('2d');ctx.setTransform(2,0,0,2,120,160);ctx.clearRect(-60,-80,W+120,H+80);
 const branches=G.branchGeometry(tree);
 // The canopy geometry stays deterministic across refreshes.
 const growth=G.growth(tree),age=(growth.height-1)/.16;
 // The left elbow folds back. The right shoulder runs level before rising.
 const spine=[[286,754],[279,681],[283,623],[276,566],[294,523],[288,451],[286,396],[303,342],[298,292],[305,218],[293,157],[275,119],[281,54],[266,4-25*age]];
 const limbs=[
 [[283,623],[249,593],[227,591],[190,553],[143,565],[140,562],[101,576],[45,579],[-9,607]],
 [[279,681],[312,643],[347,631],[378,593],[449,573],[501,544],[585,516]],
 [[449,573],[486,594],[532,590],[580,612]],
 [[276,566],[241,513],[202,526],[178,474],[139,451],[110,392],[116,361]],
 [[294,523],[337,472],[359,460],[389,426],[456,421],[478,411],[552,346],[590,327]],
 [[456,421],[482,446],[508,438],[576,463]],
 [[389,426],[383,372],[397,334],[390,298]],
 [[178,474],[157,480],[146,467],[151,463],[101,454],[65,467],[-6,443]],
 [[110,392],[83,354],[42,328],[19,294],[-9,289]],
 [[139,451],[98,408],[61,412],[18,386],[-4,387]],
 [[298,292],[256,241],[244,205],[217,190],[200,147],[169,133],[169,95]],
 [[217,190],[183,189],[149,225],[117,228],[74,251],[13,245],[-8,250]],
 [[169,133],[128,90],[86,83],[52,58],[-9,55]],
 [[293,157],[345,110],[381,95],[411,47],[473,-10]],
 [[345,110],[403,111],[450,139],[510,123],[578,132]],
 [[305,218],[344,210],[391,178],[445,186],[492,164],[551,163],[588,146]],
 [[275,119],[244,87],[212,76],[190,40],[145,19],[78,22],[-9,-4]],
 [[492,164],[501,188],[479,225],[483,261],[468,287]],
 [[256,241],[243,270],[198,294],[162,290],[99,313],[45,306]],
 [[347,631],[381,646],[413,643],[442,667],[500,679]],
 [[190,553],[156,588],[121,601],[87,641],[39,661]]
 ];
 function gesture(id,points,w,context=ctx){
  const {rand,pressureLine}=pencil(context,id);
  const path=[points[0]];
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-y)||1;
   const bow=(rand()-.5)*Math.min(len*.32,17),burst=len>24&&rand()<.36;
   const centre=.18+.64*rand(),span=.12+.25*rand(),power=1.5+rand()*3;
   let distance=0,wobble=0;
   while(true){
    const intensity=burst?Math.exp(-(((distance/len-centre)/span)**2)):0;
    distance+=(7+rand()*7)*(1-.76*intensity);
    if(distance>=len-1)break;
    const t=distance/len;
    wobble=wobble*.31+(rand()-.5)*(.48+intensity*power*2.5);
    const d=(Math.sin(t*Math.PI)*bow+wobble)/len;
    path.push([x+(u-x)*t-(v-y)*d,y+(v-y)*t+(u-x)*d]);
   }
   path.push(points[i]);
  }
  pressureLine(path,w*1.28);
  return path;
 }
 const bark=pencil(ctx,'bark'),wood=[];
 const axis=[[286,944],[284,911],[283,854],[287,793],...spine];
 for(let i=1;i<axis.length;i++){
  const [x,y]=axis[i-1],[u,v]=axis[i],steps=Math.ceil((y-v)/6);
  for(let j=0;j<steps;j++)wood.push([x+j/steps*(u-x)+Math.sin((y+j/steps*(v-y))*.067),y+j/steps*(v-y)]);
 }
 wood.push(axis.at(-1));
 canopyWash(ctx,limbs,age,objects);
 const anchors=[],solids=branchBody(ctx,wood,limbs,age,anchors);
 bark.line([[0,944],[113,942],[147,940],[255,943],[323,945],[428,944],[531,945],[573,944]],2.8);
 // Stop later pencil strokes at the tree silhouette.
 ctx.save();
 for(const solid of solids){
  const outside=new Path2D();outside.rect(-20,-20,W+40,H+40);outside.addPath(solid);
  ctx.clip(outside,'evenodd');
 }
 const foliage=[];
 const queueLeaf=(...args)=>foliage.push(args);
 // Crooked terminal forks and occasional groups of two or three blades.
 const forks=[[83,354,-2.8],[101,454,2.5],[128,90,-1.8],[74,251,2.7],[149,225,2.0],[198,294,2.6],[391,178,-1.2],[450,139,.75],[510,123,-.65],[383,372,-1.13],[478,411,-1.17],[501,544,-1.38],[121,601,2.84],[381,646,-.63],[483,261,2.1],[532,590,.8],[403,111,-1.95],[52,58,1.25],[87,641,1.7],[413,643,1.31]];
 forks.forEach(([x,y,a],i)=>{
  const {rand}=pencil(ctx,'spray'+i),d=26+rand()*44;
  const tip=[x+d*Math.cos(a),y+d*Math.sin(a)];
  const fork=[x+(tip[0]-x)*.61+rand()*13-7,y+(tip[1]-y)*.57];
  const path=gesture('spur'+i,[nearest(x,y),fork,tip],1.22);
  anchors.push(...path);
  gesture('fine'+i,[fork,[fork[0]+23*Math.cos(a+.91),fork[1]+23*Math.sin(a+.91)]],.88);
  const n=1+(i%3===0?1:0)+Math.round(age*1.16);
  for(let j=0;j<n;j++){
   const start=j===2?fork:tip;
   const angle=a+(j%2?-1:1)*(.29+j*.47),len=(17+rand()*19)*(1+age*(j===0?1:.32));
   if(objects.some(o=>[.15,.55,.9].some(t=>Math.hypot(start[0]+t*len*Math.cos(angle)-o.x,start[1]+t*len*Math.sin(angle)-o.y)<o.rx+7)))continue;
   queueLeaf(ctx,'bud'+i+j,...start,angle,Math.min(31,len*.77),i%5===1&&j===0);
  }
 });
 for(const [i,[x,y,a]] of [[337,472,-1.6],[445,186,-.97],[65,467,-1.2],[456,421,-.86],[169,133,2.55],[101,576,-2.2],[468,287,1.54],[391,178,2],[139,451,-1.45]].entries()){
  queueLeaf(ctx,'pair'+i,x,y,a,29+age*14,i%3===0);
  queueLeaf(ctx,'second'+i,x,y,a+1.14,20+age*11,i%3===1);
 }
 function nearest(x,y,list=anchors){
  let best=list[0],distance=Infinity;
  for(const p of list){
   const d=(p[0]-x)**2+(p[1]-y)**2;
   if(d<distance){distance=d;best=p}
  }
  return best;
 }
 function twig(id,[x,y],u,v,w,animate=false,stem=false){
  const {rand}=pencil(ctx,id);
  const t=.24+rand()*.42,bend=Math.min(20,Math.hypot(u-x,v-y)*.23)*(rand()>.4?1:-1);
  const path=stem?[[x,y],[x+(u-x)*.53,y+(v-y)*.18],[u+(x-u)*.11,v-12],[u,v]]:[[x,y],[x+(u-x)*t,y+(v-y)*t+bend],[u,v]];
  if(!animate)return gesture(id,path,w);
  const layer=el('canvas','','growing-twig');
  const left=Math.min(x,u)-26,top=Math.min(y,v)-26;
  layer.width=Math.ceil(Math.abs(x-u)+52)*2;layer.height=Math.ceil(Math.abs(y-v)+52)*2;
  Object.assign(layer.style,{position:'absolute',pointerEvents:'none',left:left+'px',top:top+'px',width:layer.width/2+'px',height:layer.height/2+'px',zIndex:1});
  const local=layer.getContext('2d');local.setTransform(2,0,0,2,-2*left,-2*top);
  gesture(id,path,w,local);
  scene.insertBefore(layer,live);
  const center=' at '+(x-left)+'px '+(y-top)+'px)';
  const reveal=layer.animate([{clipPath:'circle(0px'+center},{clipPath:'circle('+(Math.hypot(x-u,y-v)+30)+'px'+center}],{duration:480,easing:'ease-out'});
  reveal.onfinish=()=>{if(layer.isConnected){layer.remove();if(!scene.querySelector(".growing-twig"))paintBranches(new Set())}};

 }
 for(const b of branches){
  twig(b.id,b.parentId?[b.fromX,b.fromY]:nearest(b.fromX,b.fromY,wood),b.x,b.y,b.parentId?1.5:2.3);
  ctx.fillStyle=palette.ink;ctx.font='13px KaiTi,serif';ctx.textAlign='center';ctx.fillText(b.name,b.x,b.y-7);
 }
 for(const o of objects){
  if(o.kind!=='leaf'&&o.kind!=='fruit'||o.base&&!o.tier)continue;
  const source=branches.find(b=>b.id===o.record.branchId);
  let [x,y]=o.kind==='fruit'?calyx(o):[o.x,o.y];
  const roots=o.kind==='fruit'?anchors.filter(p=>p[1]<=y-10):anchors;
  const localRoots=roots.filter(p=>(p[0]-trunkX(p[1]))*(x-trunkX(y))>0);
  const root=o.base||(source?[source.x,source.y]:nearest(x,y-12,localRoots.length?localRoots:roots.length?roots:anchors));
  if(o.kind==='leaf'){
   o.angle??=Math.atan2(y-root[1],x-root[0]);
   x-=o.rx*Math.cos(o.angle);y-=o.rx*Math.sin(o.angle);
  }
  twig(o.record.id,root,x,y,1.75,newIds.has(o.record.id),o.kind==="fruit");
 }
 ctx.restore();
 for(const args of foliage)drawLeaf(...args);
 for(const o of objects.filter(o=>o.kind==='fruit')){
  const [x,y]=calyx(o),sign=o.x<trunkX(o.y)?1:-1;
  const a=sign>0?-.35:Math.PI+.35;
  const hasLeaf=objects.some(p=>p.base&&p.record.taskId===o.record.id);
  if(o.record.importance>=2||!hasLeaf)drawLeaf(ctx,'tuft'+o.record.id,x,y,a,Math.min(37,o.rx*1.04),true);
  if(o.record.importance>=2)drawLeaf(ctx,'crown'+o.record.id,x,y,-1.57+tilt(o),o.rx*.92,false);
 }
 bark.line([[402,944],[404,874],[412,873],[410,944],[402,944]],3.6,'#fffdfa');
 bark.line([[368,879],[369,845],[372,833],[381,825],[422,823],[435,826],[443,837],[445,873],[412,881],[368,879]],3,'#fffdfa');
 bark.line([[382,825],[394,827],[405,835],[409,846],[410,880]],2.4);
 bark.line([[378,845],[399,844],[398,849],[378,850],[378,845]],2,palette.ink);
 bark.line([[381,944],[399,942],[421,947],[438,946]],1.8);
 bark.line([[140,562],[137,576],[139,584]],1.58);
 drawLeaf(ctx,'idea-a',139,584,2.45,26,0);
 drawLeaf(ctx,'idea-b',139,584,1.48,30,0);
 drawLeaf(ctx,'idea-c',139,584,.56,21,0);
}
function renderObjects(){
 const prior=new Map(objects.map(o=>[o.record.id,o]));R.sweep(state);g=G.ensure(state);tree=G.active(state);objects=placeRecords();if(!R.save(state))return;renderGardenHeader();
 const newIds=new Set();
 if(paintedTree===tree.id&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const o of objects)if(!prior.has(o.record.id)&&['fruit','leaf'].includes(o.kind))newIds.add(o.record.id);
 }
 paintedTree=tree.id;
 const mature=G.growth(tree).days>=120;
 showOriginal(mature?'花园2':'花园1');
 const mx=mature?460:302;
 entries[2].poly=[[mx,830],[mx+82,830],[mx+82,943],[mx,943]];
 hotspotLayer.lastElementChild.style.clipPath='inset(830px '+(W-mx-82)+'px 217px '+mx+'px)';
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
  const art=o.kind==='root-nodule'?el('span','','record-art'):sketch(o);art.setAttribute('aria-hidden','true');b.append(art);
  b.onclick=e=>{if(e.detail===0)openObject(o)};
  if(newIds.has(o.record.id)){
   art.animate([{opacity:0,transform:'scale(.12)'},{opacity:1,transform:'scale(1)'}],{duration:580,delay:360,fill:'backwards',easing:'ease-out'});
  }
  live.append(b);
 });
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
 body.append(el('p',t.done?'已完成':level(t.importance)+(urgent(t)?' · 即将截止':' · 未完成'),'tree-muted'));
 window.DodoStep?.show(body,t,el,button,openFruit);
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
 if(l.tags?.length)body.append(el('p',l.tags.map(v=>'#'+v).join('  '),'tag-line'));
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
 body.append(button('根系瘤',openRoots,'tree-action secondary'));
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
function renderGardenHeader(){
 const list=g.trees,index=list.findIndex(t=>t.id===tree.id),growth=G.growth(tree);
 document.querySelector('#treeName').textContent=G.name(tree);
 document.querySelector('#treeAge').textContent='种下的第 '+(growth.days+1)+' 天';
 document.querySelector('#treePage').textContent=(index+1)+' / '+list.length;
 document.querySelector('#prevTree').hidden=index<=0;
 document.querySelector('#nextTree').hidden=index>=list.length-1&&g.createdCount<=10;
 document.querySelector('#nextTree').setAttribute('aria-label',index<list.length-1?'下一棵树':'开启新的树');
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
Promise.allSettled(fruitLayers.map(img=>img.decode())).then(()=>renderObjects());
if(request.has('new')){history.replaceState(null,'','tree.html');setTimeout(()=>{if(!tree.introDone)introTree();else requestNewTree()},200)}
else if(!tree.introDone)setTimeout(introTree,180);
else if(request.has('leaf')){const o=objects.find(o=>o.record.id===request.get('leaf')&&!['fruit','fallen-fruit'].includes(o.kind));if(o)openObject(o)}
else setTimeout(maybeDeviation,200);
})();
