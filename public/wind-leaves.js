// A small school of translucent leaves circles the trunk in scene coordinates.
(()=>{
 'use strict';
 const scene=document.querySelector('#scene'),tree=document.querySelector('#branchCanvas');
 if(!scene||!tree||!window.GardenInk)return;
 const W=573,H=1160,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const layers=['back','front'].map(depth=>{
  const canvas=document.createElement('canvas');
  canvas.className='wind-leaves wind-leaves-'+depth;
  canvas.width=W;canvas.height=H;canvas.setAttribute('aria-hidden','true');
  scene.insertBefore(canvas,depth==='back'?tree:tree.nextSibling);
  return canvas.getContext('2d');
 });
 const trunk=[[0,266],[118,275],[218,305],[343,302],[452,288],[523,294],[566,276],[683,279],[800,287],[944,286]];
 function trunkX(y){
  for(let i=1;i<trunk.length;i++)if(y<=trunk[i][0]){
   const [a,x]=trunk[i-1],[b,u]=trunk[i];return x+(u-x)*(y-a)/(b-a);
  }
  return 286;
 }
 const sprites=Array.from({length:4},(_,i)=>{
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=120;
  const ctx=canvas.getContext('2d');ctx.scale(2,2);
  GardenInk.blade(ctx,'wind-leaf-'+i,12,30,0,52,false,true);
  return canvas;
 });
 const flock=Array.from({length:15},(_,i)=>({
  phase:Math.floor(i/3)*.2+(i%3)*.027,
  offset:(i%3-1)*.18,
  sprite:sprites[i%4]
 }));
 const origin=performance.now();let frame=0,last=0;
 function paint(now){
  for(const ctx of layers)ctx.clearRect(0,0,W,H);
  for(const [i,leaf] of flock.entries()){
   const progress=((now-origin)/23000+leaf.phase)%1;
   const theta=progress*Math.PI*4+leaf.offset;
   const depth=Math.sin(theta),near=(depth+1)/2;
   const y=930-progress*850+Math.sin(theta)*7;
   const radius=49+43*Math.sin(Math.PI*progress);
   const x=trunkX(y)+Math.cos(theta)*radius;
   const fade=Math.min(1,progress*12,(1-progress)*12);
   const size=23+11*near+(i%3)*2;
   const ctx=layers[depth<0?0:1];
   ctx.save();ctx.globalAlpha=fade*(.18+.22*near);
   ctx.translate(x,y);ctx.rotate(-Math.PI/2+.47*Math.cos(theta)+leaf.offset);
   ctx.scale(size/52,size/52);
   ctx.drawImage(leaf.sprite,-12,-30,80,60);
   ctx.restore();
  }
 }
 function tick(now){
  frame=0;
  if(document.hidden||reduced.matches)return;
  if(now-last>=32){paint(now);last=now}
  frame=requestAnimationFrame(tick);
 }
 function sync(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  if(reduced.matches){paint(origin+5400);return}
  if(!document.hidden)frame=requestAnimationFrame(tick);
 }
 document.addEventListener('visibilitychange',sync);
 reduced.addEventListener?.('change',sync);
 sync();
})();
