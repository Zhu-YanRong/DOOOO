(()=>{
const style=getComputedStyle(document.documentElement);
const palette=Object.fromEntries(['ink','paper','moss','sage','apricot','red'].map(k=>[k,style.getPropertyValue('--'+k).trim()]));
const axes=[[.61,.985,.65,.02],[.26,.98,.83,.02],[.04,.97,.97,.04],[.23,.96,.84,.04],[.8,.98,.08,.03],[.55,.985,.35,.03],[.1,.96,.82,.03],[.84,.86,.09,.08],[.07,.965,.91,.02],[.14,.94,.8,.045],[.05,.975,.93,.03]];
function variant(id,n){return Array.from(String(id)).reduce((h,ch)=>(Math.imul(h,31)+ch.charCodeAt(0))>>>0,0)%n}
function loadArt(name){const img=new Image();img.src='tree-assets/'+name+'.png';return img}
const leaves=axes.map((_,i)=>loadArt('leaf-'+(i+1)));
function drawLeaf(c,id,x,y,angle,length,wash=.5){
 const i=variant(id,11),img=leaves[i],w=img.naturalWidth,h=img.naturalHeight;
 if(!w)return;
 const [a,b,u,v]=axes[i],dx=(u-a)*w,dy=(v-b)*h,k=length/Math.hypot(dx,dy);
 c.save();if(length>39&&[2,7,9].includes(i))c.globalAlpha*=.69;c.translate(x,y);c.rotate(angle-Math.atan2(dy,dx));c.scale(k,k);
 if(wash&&!img.wash&&location.protocol!=='file:'){
  const plane=document.createElement('canvas');plane.width=w;plane.height=h;
  const g=plane.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const pixels=g.getImageData(0,0,w,h).data;g.clearRect(0,0,w,h);
  const tint=g.createLinearGradient(a*w,b*h,u*w,v*h);
  tint.addColorStop(0,palette.moss);tint.addColorStop(.84,palette.sage);g.fillStyle=tint;
  for(let j=0;j<h;j++){
   let l=0,r=w-1;
   while(l<r&&pixels[(j*w+l)*4+3]<42)l++;
   while(r>l&&pixels[(j*w+r)*4+3]<42)r--;
   g.globalAlpha=.82+.17*Math.sin(j*19.1);
   if(r-l>3)g.fillRect(l+2*Math.sin(j*.19),j,r-l,1.15);
  }
  img.wash=plane;
 }
 c.save();c.globalAlpha*=wash;if(img.wash)c.drawImage(img.wash,-a*w+2,-b*h-2);c.restore();
 c.drawImage(img,-a*w,-b*h);
 const d=.175*[7,6,8,8,8,7,8,9,9,10,9][i];
 c.globalAlpha*=.5;
 for(const [p,q] of [[d,0],[-d,0],[0,d],[0,-d]])c.drawImage(img,-a*w+p,-b*h+q);
 c.restore();
}
window.DodoArt={drawLeaf,loadArt,leaves,palette,variant};
const frames=new ResizeObserver(entries=>{
 for(const {target:b} of entries){
  const w=b.offsetWidth,h=b.offsetHeight;if(!w||!h)continue;
  const canvas=document.createElement('canvas');canvas.width=w*3;canvas.height=h*3;
  const c=canvas.getContext('2d');c.scale(3,3);
  const {line,rand}=DodoPencil(c,b.id||b.className,palette.ink);
  const path=[],r=Math.min(b.id==='add'?40:15,h*.38,w*.38);
  for(const [x,y,a] of [[w-r-3,r+3,-1],[w-r-3,h-r-3,0],[r+3,h-r-3,1],[r+3,r+3,2]]){
   for(let i=0;i<=9;i++){
    const t=(a+i/9)*Math.PI/2;
    path.push([x+r*Math.cos(t)+rand()*.83,y+r*Math.sin(t)+rand()*.83]);
   }
  }
  path.push(path[0]);
  c.globalAlpha=.85;line(path,1.35,b.id==='add'?palette.apricot:palette.paper);
  c.globalAlpha=.36;line(path.slice(5,34).map(([x,y],i)=>[x+Math.sin(i*.33),y-1.4*Math.cos(i*.21)]),1);
  b.style.backgroundImage='url('+canvas.toDataURL()+')';
 }
});
document.querySelectorAll('.tree-tools button,.garden-pager button,.small-control,#add').forEach(b=>frames.observe(b));
})();