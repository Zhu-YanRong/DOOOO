function showOriginal(name){
 const frame=document.querySelector('.original');
 if(frame.dataset.name===name)return;
 frame.dataset.name=name;
 const width={'首页':1125,'花园1':1344,'花园2':1340}[name];
 frame.replaceChildren(...handLayers[name].map(([id,x,y,a])=>{
  const img=new Image();img.alt='';img.src='hand/'+id+'.png.webp';
  img.className=['1-5','1-6','2-4','2-5','2-6','2-7','2-8','2-9','2-10','2-11'].includes(id)?'below':['2-12','2-13'].includes(id)?'cover-soil':'';
  img.style.cssText='left:'+x+'px;top:'+y+'px;--alpha:'+a;
  return img;
 }));
 frame.style.width=width+'px';
 if(name==='首页'){
  new ResizeObserver(()=>frame.style.transform='scale('+frame.parentElement.clientWidth/width+')').observe(frame.parentElement);
 }else frame.style.transform='translateX(-50%) scale('+1160/(width===1344?2388:2381)+')';
}
if(document.querySelector('.home'))showOriginal('首页');
