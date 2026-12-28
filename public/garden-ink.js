// Cross sections of the eleven original silhouettes in petiole-to-tip coordinates.
(()=>{
const profiles=[[[-63,32],[-88,49],[-118,60],[-140,68],[-143,74],[-147,75],[-149,78],[-150,79],[-149,80],[-146,82],[-142,83],[-137,85],[-131,85],[-120,85],[-102,84],[-87,82],[-75,78],[-59,73],[-34,65]],[[-35,34],[-53,59],[-61,70],[-67,82],[-73,92],[-80,97],[-85,96],[-88,94],[-89,89],[-88,83],[-84,76],[-82,71],[-81,65],[-77,60],[-69,54],[-63,49],[-58,41],[-46,35],[-32,29]],[[-25,19],[-45,30],[-58,39],[-71,44],[-80,48],[-83,51],[-85,56],[-88,60],[-89,61],[-86,62],[-87,64],[-85,64],[-83,64],[-79,62],[-72,60],[-64,56],[-55,48],[-41,34],[-25,20]],[[-42,61],[-52,65],[-61,68],[-68,73],[-74,80],[-78,86],[-82,90],[-85,92],[-87,91],[-89,88],[-90,83],[-91,77],[-92,69],[-93,61],[-94,55],[-88,46],[-80,37],[-68,28],[-55,19]],[[-43,43],[-51,54],[-63,63],[-70,69],[-70,77],[-72,84],[-73,92],[-75,97],[-73,104],[-71,111],[-72,117],[-63,118],[-59,113],[-55,105],[-51,105],[-44,105],[-37,99],[-28,85],[-10,66]],[[-38,32],[-53,49],[-59,61],[-70,68],[-73,72],[-75,76],[-78,82],[-78,86],[-78,92],[-78,96],[-76,96],[-75,100],[-71,99],[-67,96],[-61,94],[-55,91],[-46,85],[-30,75],[-13,54]],[[-20,59],[-30,78],[-42,85],[-54,89],[-62,96],[-70,98],[-78,100],[-83,98],[-87,95],[-92,91],[-94,88],[-95,85],[-94,81],[-90,73],[-85,75],[-80,71],[-73,64],[-58,53],[-45,39]],[[-90,69],[-108,83],[-122,102],[-136,115],[-146,133],[-151,144],[-156,153],[-152,159],[-145,161],[-143,155],[-134,151],[-127,141],[-119,131],[-108,123],[-101,116],[-86,103],[-72,91],[-53,78],[-32,61]],[[-30,49],[-44,62],[-54,71],[-63,83],[-71,89],[-78,95],[-85,101],[-91,107],[-97,107],[-102,109],[-103,110],[-100,108],[-96,101],[-93,94],[-87,86],[-76,73],[-67,61],[-54,46],[-34,32]],[[-43,69],[-64,85],[-78,96],[-87,107],[-93,117],[-98,122],[-103,125],[-106,125],[-109,125],[-113,125],[-113,129],[-110,131],[-105,130],[-95,125],[-87,116],[-79,107],[-66,93],[-52,78],[-36,56]],[[-22,33],[-35,44],[-49,51],[-59,57],[-66,58],[-73,56],[-76,59],[-77,60],[-77,60],[-77,58],[-78,57],[-76,59],[-71,58],[-66,53],[-65,49],[-59,45],[-50,41],[-43,36],[-30,29]]];
const {palette,variant}=DodoArt;
const paper=palette.paper,ink=palette.ink;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function rounded(path,amount=.28){
 const out=[path[0]];
 for(let i=1;i<path.length-1;i++){
  const b=path[i],a=mix(b,path[i-1],amount),d=mix(b,path[i+1],amount);
  for(let k=0;k<=4;k++){
   const t=k/4;
   out.push(mix(mix(a,b,t),mix(b,d,t),t));
  }
 }
 out.push(path.at(-1));return out;
}
function shape(points){
 const p=new Path2D();p.moveTo(...points[0]);
 for(const point of points.slice(1))p.lineTo(...point);
 p.closePath();return p;
}
function blade(c,id,x,y,angle,length,dark=false,translucent=false){
 // Small, medium, long originals stay in their own bands.
 const group=length<27?[7,9]:length<40?[0,1,2,5,8]:[3,4,6,10];
 const profile=profiles[group[variant(id,group.length)]],top=[],bottom=[];
 const {line,rand}=DodoPencil(c,id,ink);
 for(let i=0;i<19;i++){
  const [l,h]=profile[i],x=length*(i+1)/20;
  top.push([x,l*length/400]);bottom.push([x,h*length/400]);
 }
 const hull=[[0,0],...top,[length,0],...bottom.reverse(),[0,0]],p=shape(hull);
 c.save();c.translate(x,y);c.rotate(angle);
 if(translucent){
  const opacity=c.globalAlpha;
  c.fillStyle=ink;c.globalAlpha=opacity*.78;c.fill(p);
  c.save();c.clip(p);c.globalAlpha=opacity*.26;
  for(let x=-length*.15;x<length;x+=1.4+rand()){
   line([[x,-length*.42],[x+length*.23,length*.42]],.9);
  }
  c.restore();
  c.globalAlpha=opacity*.38;line(hull,.8);c.restore();return;
 }
 c.fillStyle='#fffdfa';c.fill(p);
 if(dark){
  c.save();c.clip(p);c.globalAlpha=.48;c.fillStyle=ink;c.fillRect(0,-length,length,length*2);
  c.globalAlpha=.34;
  for(let x=-length*.2;x<length*1.2;x+=1.8+rand())line([[x-4,-length*.34],[x+6,length*.34]],2.05);
  c.restore();
 }
 line(hull,1.85);
 if(length>=25&&!dark){
  const mid=[[0,0],[length*.34,(profile[6][0]+profile[6][1])*length/960],[length*.7,0],[length,0]];
  line(mid,1.25);
  if(length>=37)line([mid[1],top[11]],1.12);
  if(length>=46)line([mid[2],bottom[3]],1.17);
 }
 c.restore();
}
function canopyWash(ctx,limbs,age,objects){
 for(const [i,path] of limbs.entries()){
  const {line,rand}=DodoPencil(ctx,'wash-'+i,ink);
  const side=path.at(-1)[0]<path[0][0]?-1:1;
  const step=Math.max(1,Math.floor(path.length/3));
  for(let j=1;j<path.length;j+=step){
   const [x,y]=path[j];
   if(x<12||x>561||y<25)continue;
   const rise=18+rand()*32,reach=side*(13+rand()*31);
   const stem=rounded([[x,y],[x+reach*.46,y-rise*.28],[x+reach,y-rise]],.42);
   ctx.save();ctx.globalAlpha=.19+rand()*.15;line(stem,1.4);
   const count=2+Math.round(rand()+age*.78);
   for(let k=0;k<count;k++){
    const t=.46+k*.54/Math.max(1,count-1);
    const [u,v]=stem[Math.round(t*(stem.length-1))];
    const angle=-1.57+side*(k%2===0?.96:-.7)+(rand()-.5)*.65;
    const length=14+rand()*25+age*6;
    if(objects.some(o=>Math.hypot(o.x-u-length*.46*Math.cos(angle),o.y-v-length*.46*Math.sin(angle))<o.rx+6))continue;
    ctx.globalAlpha=(.17+rand()*.31);
    blade(ctx,`wash-${i}-${j}-${k}`,u,v,angle,length,false,true);
   }
   ctx.restore();
  }
 }
}
function branchBody(ctx,wood,limbs,age,anchors){
 // Outline the union: a paper-coloured interior knocks out any overlapping edges.
 const solids=[],texture=[],ends=[],bark=DodoPencil(ctx,'bark',ink);
 const axis=rounded(wood,.38),banks=[];
 for(const side of [-1,1]){
  const edge=axis.map(([x,y],i)=>{
   const t=Math.max(.032,y/944),width=(13+age*17)*t+(9+age*17)*t**13;
   return [x+side*width+Math.sin(i*.068+side)*.82+.36*Math.sin(i*.18),y];
  });
  banks.push(edge);
  if(side===-1)solids.push(edge);else solids[0]=shape([...solids[0],...edge.slice().reverse()]);
  bark.pressureLine(edge,5.9);
  for(let j=0;j<3+Math.round(age*2);j++){
   const end=Math.floor(edge.length*(.66-.103*j+.042*side)),strand=[];
   for(let i=j%3===0?0:Math.floor(bark.rand()*26);i<end;i+=3){
    const [x,y]=edge[i],t=y/944;
    const gap=(1.7+2.86*j+Math.sin(i*(.032+.009*j)+side*3)*2.35+Math.cos(i*.081+j)*1.42+bark.rand()*1.04)*Math.min(1,t*1.6);
    if(gap<Math.abs(x-axis[i][0])*.86)strand.push([x-side*Math.max(.8,gap),y]);
   }
   texture.push([strand,[2.2,1.3,1.84,1,.93,1.27][j]]);
  }
 }
 for(const [i,points] of limbs.entries()){
  const main=[0,1,3,4,10,13,15,16].includes(i);
  const {rand}=DodoPencil(ctx,'arm'+i,ink);
  const raw=[points[0]];
  for(let k=1;k<points.length;k++){
   const [x,y]=points[k-1],[u,v]=points[k],d=Math.hypot(x-u,y-v);
   if(d>35&&k>1){
    const knots=rand()<.32?6:1;
    for(let j=1;j<=knots;j++){
     const t=j/(knots+1),amp=knots===1?6:4.6;
     raw.push([x+(u-x)*t+(rand()-.5)*amp,y+(v-y)*t+(rand()-.5)*amp]);
    }
   }
   raw.push(points[k]);
  }
  const path=rounded(raw,.45);anchors.push(...path);
  if(!main){ends.push([path,1.58]);continue}
  const lengths=[0];
  for(let j=1;j<path.length;j++)lengths.push(lengths[j-1]+Math.hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]));
  const taper=lengths.at(-1)*(.51+.31*age);
  const edges=[[],[]];
  let cut=0;
  for(let j=0;j<path.length;j++){
   const [x,y]=path[j],a=path[Math.max(0,j-2)],b=path[Math.min(path.length-1,j+2)];
   const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const r=(3.2+age*4.2)*Math.max(0,1-lengths[j]/taper)**.78;
   for(let k=0;k<2;k++){
    const h=k?1:-1;
    edges[k].push([x-h*r*Math.sin(theta),y+h*r*Math.cos(theta)]);
   }
   cut=j;if(r===0)break;
  }
  solids.push(shape([...edges[0],...edges[1].slice().reverse()]));
  for(const edge of edges){
   DodoPencil(ctx,`edge-${i}-${edge===edges[0]?0:1}`,ink).pressureLine(edge,4.8);
   const grain=edge.slice(3,-2).map((p,k)=>mix(p,path[k+3],.33+.11*Math.sin(k*.44)));
   if(grain.length>1)texture.push([grain,1.18]);
  }
  // Blend the two inside corners into the trunk, using the real crossing
  // of the tapered outline and the nearest bank as the control point.
  const side=Math.sign(points[1][0]-points[0][0]);
  const bank=banks[side>0?1:0];
  const at=y=>{
   const k=bank.findIndex(p=>p[1]<=y);
   if(k<=0)return bank[0];
   const [a,b]=[bank[k-1],bank[k]];
   return mix(a,b,(y-a[1])/(b[1]-a[1]));
  };
  for(const [e,edge] of edges.entries()){
   const dist=p=>side*(p[0]-at(p[1])[0]);
   const j=edge.findIndex(p=>dist(p)>0);
   if(j<=0)continue;
   let lo=edge[j-1],hi=edge[j];
   for(let k=0;k<10;k++){
    const mid=mix(lo,hi,.5);
    if(dist(mid)>0)hi=mid;else lo=mid;
   }
   const sign=(e===1?1:-1)*side;
   const y=hi[1],r=sign<0?10+age*6:14+age*6;
   const a=at(y+sign*r);
   let b=hi;
   for(let k=j;k<edge.length;k++){
    const span=Math.hypot(edge[k][0]-b[0],edge[k][1]-b[1]);
    const remain=r-Math.hypot(b[0]-hi[0],b[1]-hi[1]);
    if(remain<=span){b=mix(b,edge[k],remain/span);break}
    b=edge[k];
   }
   const arc=Array.from({length:13},(_,i)=>mix(mix(a,hi,i/12),mix(hi,b,i/12),i/12));
   const core=[hi[0]-side*3.5,y-sign*3.5];
   const wedge=shape([...arc,[b[0]-side*1.1,b[1]-sign*3],core,[a[0]-side*3,a[1]]]);
   solids.push(wedge);
   DodoPencil(ctx,`joint-${i}-${e}`,ink).pressureLine(arc,5.1);
  }
  ends.push([path.slice(cut),1.97]);
 }
 ctx.fillStyle='#fffdfa';
 for(const hull of solids)ctx.fill(hull);
 for(const [points,w] of texture)if(points.length>1)bark.line(points,w);
 // Clip distal twigs to the exterior of the larger forms.
 ctx.save();
 for(const hull of solids){
  const exterior=new Path2D();exterior.rect(-20,-20,630,1250);exterior.addPath(hull);
  ctx.clip(exterior,'evenodd');
 }
 ends.forEach(([p,w],i)=>{
  if(p.length<2)return;
  bark.line(p,w);
  if(i%3===0){ctx.save();ctx.globalAlpha=.32;bark.line(p.slice(0,12).map(([x,y],j)=>[x+.6,y+Math.sin(j*.37)*2]),1.3);ctx.restore()}
 });
 ctx.restore();
 return solids;
}
const nodes=[[210,1015],[355,995],[298,1092],[142,1066],[440,1060],[243,1126],[178,1010],[413,984]];
function underground(c,age,H,objects){
 const {line,rand}=DodoPencil(c,'soil','#f0f1fa');
 c.save();
 c.fillStyle='#3b507f';c.fillRect(0,943,573,H-943);c.beginPath();c.rect(0,943,573,H-943);c.clip();
 for(let i=0;i<3200;i++){
  const x=rand()*573,y=944+rand()*(H-943);
  c.globalAlpha=.02+rand()*.09;c.fillStyle=i%3?'#182f60':'#aab9da';
  c.beginPath();c.ellipse(x,y,rand()*17,rand()*10,rand()*3,0,7);c.fill();
 }
 c.fillStyle='#ecf0ff';
 for(let i=0;i<1400;i++){
  c.globalAlpha=rand()*.27;c.beginPath();c.arc(rand()*573,943+rand()*(H-943),rand()*1.38,0,7);c.fill();
 }
 const paths=[
 [[283,939],[251,960],[216,963],[210,1015],[175,1040],[142,1066],[80,1092],[-10,1170]],
 [[286,940],[311,957],[335,958],[355,995],[372,1036],[440,1060],[487,1110],[535,1156]],
 [[285,941],[270,975],[279,1020],[308,1045],[298,1092],[320,1120],[327,1188]],
 [[216,963],[198,981],[178,1010],[130,1009],[84,1032],[-5,1036]],
 [[355,995],[413,984],[477,1014],[530,1001],[590,1022]],
 [[298,1092],[261,1098],[243,1126],[211,1133],[174,1186]],
 [[440,1060],[455,1045],[509,1057],[580,1042]]
 ];
 for(const [i,p] of paths.entries()){
  const route=rounded(p,.32);
  for(let k=1;k<route.length;k++){
   const t=k/route.length;
   c.globalAlpha=.76;
   c.strokeStyle='#dce2f2';c.lineCap='round';c.lineWidth=1+(i<3?16+age*9:4)*(1-t)**2;
   c.beginPath();c.moveTo(...route[k-1]);c.lineTo(...route[k]);c.stroke();
  }
  line(route,2);
  if(i<3){
   c.globalAlpha=.63;
   line(route.map(([x,y],k)=>[x+Math.sin(k*.49)*3.2,y+Math.cos(k*.31)*2.7]),2.6);
  }
  for(let j=1;j<p.length-1;j++){
   const [x,y]=p[j],dx=(rand()-.5)*68;
   c.globalAlpha=.54;line([[x,y],[x+dx*.2,y+12],[x+dx,y+25],[x+dx*.78,y+42]],1.24);
  }
 }
 for(const [i,[x,y]] of nodes.entries()){
  const n=objects.find(o=>o.kind==='root-nodule'&&o.x===x&&o.y===y);
  const count=n?12+Math.min(16,n.nodule.contributions.length*3):7;
  const hull=Array.from({length:19},(_,j)=>{
   const angle=j*Math.PI/9,radius=10+2.6*Math.sin(3*angle+i);
   return [x+radius*1.35*Math.cos(angle),y+radius*Math.sin(angle)];
  });
  c.globalAlpha=.75;c.fillStyle='#223466';c.fill(shape(hull));
  c.globalAlpha=.6;line(hull,1.55);
  c.fillStyle='#83a9ee';
  for(let j=0;j<count;j++){
   const a=j*2.4,d=Math.sqrt(j)*5;
   c.globalAlpha=(n?.86:.37)*(.6+rand()*.4);c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,1+rand()*3.7,0,7);c.fill();
  }
 }
 c.restore();
}
function homeBird(){
 const c=document.querySelector('#homeBird').getContext('2d');c.scale(3,3);
 const {line}=DodoPencil(c,'home',ink);
 line(rounded([[9,22],[9,16],[13,10],[20,9],[25,13],[28,19],[34,23],[44,21],[38,28],[30,32],[21,33],[13,29],[9,22]]),2.2,paper);
 line([[9,17],[3,21],[10,22]],1.7,ink);
 line([[16,15],[15,17],[17,17],[16,15]],1.8,ink);
 line(rounded([[18,22],[24,20],[34,26],[28,29],[23,28],[18,22]]),1.35,'#b7c3dc');
 for(let i=0;i<4;i++)line([[24+i*2,23+i*.77],[22+i*2,25+i*.8]],.8);
 line([[21,32],[20,37],[17,37]],1.3);line([[27,33],[27,37],[24,38]],1.3);
}
homeBird();
window.GardenInk={blade,branchBody,canopyWash,underground,nodes};
})();
