(()=>{
const {leaves,drawLeaf,palette}=DodoArt,canvas=document.querySelector('#botany');
function paint(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 canvas.width=w*2;canvas.height=h*2;
 const c=canvas.getContext('2d'),s=Math.min(w/390,h/720);
 c.scale(2,2);
 function spray(x,y,flip){
  c.save();c.translate(x,y);c.scale(s*flip,s);
  const {line}=DodoPencil(c,'spray'+flip,palette.ink);
  line([[-8,15],[39,1],[80,-32],[118,-53],[154,-86]],2.3);
  for(const [i,[u,v,a,l]] of [[5,10,-1.48,161],[44,-2,-1.13,167],[76,-30,-1.45,126],[116,-53,-.76,106],[26,5,.67,133],[65,-19,.26,117],[103,-46,-.02,102],[21,8,1.33,119]].entries()){
   drawLeaf(c,'sprig'+flip+i,u,v,a,l,.91);
  }
  c.restore();
 }
 spray(0,h*.74,1);spray(w,h*.29,-1);
 const {line}=DodoPencil(c,'perch',palette.ink);
 const mid=w/2,y=h*.508;
 line([[mid-46*s,y+4],[mid+20*s,y],[mid+69*s,y+5],[mid+108*s,y-6],[w+15,y-14]],2);
 drawLeaf(c,'tip',mid+108*s,y-6,-.81,60*s,.72);
}
new ResizeObserver(paint).observe(canvas);
Promise.allSettled(leaves.map(i=>i.decode())).then(paint);
})();