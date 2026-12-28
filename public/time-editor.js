(function(root){
'use strict';
const A=root.DodoAgent,R=root.DodoRecords;
function format(v){if(!v)return '';const d=new Date(v.length===10?v+'T00:00':v);return Number.isNaN(+d)?v:new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',...(v.length>10?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{})}).format(d)}
function formatRange(start,end){return start?format(start)+(end?' – '+(start.slice(0,10)===end.slice(0,10)?end.slice(11,16):format(end)):''):''}
function connectRange(start,end,notice){
 const fix=()=>{const next=R.normalizeRange(start.value,end.value);if(next&&next!==end.value){end.value=next;if(notice)notice.textContent='结束时间已自动调整为开始时间后一小时。'}};
 for(const field of [start,end]){
  field.min='0001-01-01T00:00';field.max='9999-12-31T23:59';field.step='60';
  field.addEventListener('blur',()=>{if(!start.validity.badInput&&!end.validity.badInput)fix()});
 }
 return fix;
}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function field(form,label,value,required=false){const wrap=el('label',undefined,'time-field'),span=el('span',label),input=el('input');input.type='datetime-local';input.value=value||'';input.required=required;wrap.append(span,input);form.append(wrap);return input}
function mount(container,t,state,opts){
 const {slot,onSave}=opts,form=el('form',undefined,'time-editor');
 let startVal=t.start||slot?.start||'';
 let endVal=t.end||t.due||slot?.end||(startVal?A.localISO(new Date(+new Date(startVal)+A.estimateMinutes(t.text,state)*60000)):'');
 const start=field(form,'开始时间（选填）',startVal);
 const end=field(form,'结束／截止时间（选填）',endVal);
 const status=el('p','','time-status');status.setAttribute('role','status');const fix=connectRange(start,end,status);
 const b=el('button','保存时间','main-btn');b.type='submit';form.append(status,b);
 form.onsubmit=e=>{
  e.preventDefault();fix();
  if(start.value&&(!end.value||+new Date(end.value)<=+new Date(start.value))){status.textContent='结束时间需要晚于开始时间。';return}
  if(start.value&&A.conflicts(state,t.id,new Date(start.value),new Date(end.value))&&!t.done){status.textContent='与已安排的日程存在重叠，请选择其他时间。';return}
  const values={start:start.value||null,end:start.value?end.value:null,due:end.value||null,date:(end.value||start.value||A.dateKey(new Date())).slice(0,10),fuzzy:false};
  Object.assign(t,values);onSave();
 };
 container.append(form);return form;
}
 root.DodoTime={format,formatRange,connectRange,mount};
})(typeof window==='undefined'?globalThis:window);
