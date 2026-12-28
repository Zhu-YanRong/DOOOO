// Stable pencil pressure and grain, even after the periodic garden refresh.
window.DodoPencil=function pencil(ctx,id,ink=window.DodoArt?.palette.ink||'#354660'){
 let seed=17;
 for(const ch of String(id))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function line(points,w=1.5,fill){
  const path=new Path2D(),dust=new Path2D();
  let drift=0,pressure=1;
  path.moveTo(...points[0]);
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
   const n=Math.ceil(Math.hypot(dx,dy)*3);
   for(let k=1;k<=n;k++){
    drift=.86*drift+(rand()-.5)*.34;
    pressure=.84*pressure+.16*(.08+rand()*1.94);
    const offset=1.2*(drift+(rand()-.5)*.32);
    const a=x+(dx*k-dy*offset*3)/n,b=y+(dy*k+dx*offset*3)/n;
    path.lineTo(a,b);
    for(let j=0;j<2;j++){
     const grain=.36+rand()*.48;
     dust.rect(a+(rand()-.5)*w*pressure-grain/2,b+(rand()-.5)*w*pressure-grain/2,grain,grain*.88);
    }
   }
  }
  ctx.save();
  if(fill){ctx.fillStyle=fill;ctx.fill(path)}
  ctx.fillStyle=ctx.strokeStyle=ink;ctx.lineWidth=w*.56;ctx.lineJoin='round';
  // Soft displaced underdrawing, with graphite rubbed to one side.
  const alpha=ctx.globalAlpha;
  ctx.save();ctx.translate(.68,.46);
  ctx.lineWidth=w*1.6;ctx.globalAlpha=alpha*.065;ctx.stroke(path);
  ctx.translate(.58,.4);ctx.lineWidth=w*2.5;ctx.globalAlpha=alpha*.033;ctx.stroke(path);
  ctx.restore();
  ctx.globalAlpha=alpha*.32;ctx.stroke(path);
  ctx.globalAlpha=alpha*.6;ctx.fill(dust);ctx.restore();
 }
 function pressureLine(points,width){
  if(points.length<2)return;
  const samples=[points[0]],left=[],right=[],grain=new Path2D();
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
   const steps=Math.ceil(Math.hypot(dx,dy)*2.4);
   for(let j=1;j<=steps;j++)samples.push([x+dx*j/steps,y+dy*j/steps]);
  }
  let pressure=.82,drift=0;
  for(let i=0;i<samples.length;i++){
   const [x,y]=samples[i],a=samples[Math.max(0,i-2)],b=samples[Math.min(samples.length-1,i+2)];
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=-Math.sin(angle),ny=Math.cos(angle);
   const bend=Math.abs(Math.sin(Math.atan2(y-a[1],x-a[0])-Math.atan2(b[1]-y,b[0]-x)));
   pressure=.945*pressure+.055*(.54+rand()*.55+.62*bend);
   drift=.78*drift+(rand()-.5)*.18/(.45+pressure);
   const radius=width*.5*pressure*(.62+.38*Math.min(1,i/6,(samples.length-1-i)/6));
   left.push([x+nx*(drift+radius*.83),y+ny*(drift+radius*.83)]);
   right.push([x+nx*(drift-radius*.83),y+ny*(drift-radius*.83)]);
   for(let j=0;j<2+Math.floor(radius*1.35);j++){
    const d=drift+(rand()-.5)*(radius*2+.4),size=.19+rand()*.48;
    grain.rect(x+nx*d-size/2,y+ny*d-size/2,size,size*.86);
   }
  }
  const core=new Path2D();core.moveTo(...left[0]);
  for(const p of left.slice(1))core.lineTo(...p);
  for(const p of right.reverse())core.lineTo(...p);
  core.closePath();
  ctx.save();ctx.fillStyle=ink;ctx.globalAlpha*=.59;ctx.fill(core);
  ctx.globalAlpha*=1.23;ctx.fill(grain);ctx.restore();
 }
 return {line,pressureLine,rand};
}
