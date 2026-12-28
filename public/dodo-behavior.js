// The automatic opening reminder is deliberately not part of the six-tap sequence.
(function(root){
 'use strict';
 const steps=Object.freeze(['urgent-first','important','urgent-second','urgent-first','encourage','warning']);
 const timing=Object.freeze({idleHop:1050,tapHop:800,warning:2000,flight:760,prompt:3000,peekInterval:5000,peekBlink:1000,peekRetreat:2000,tail:2000});
 // DDL takes precedence; completed records and drafts never participate.
 // Dated tasks without an explicit DDL are a fallback when fewer DDLs exist.
 function rankUrgency(tasks){
  const valid=v=>typeof v==='string'&&v.length>=10&&Number.isFinite(+new Date(v.length===10?v+'T23:59:59':v));
  const stamp=v=>+new Date(v.length===10?v+'T23:59:59':v);
  return tasks.filter(t=>!t.done&&t.type!=='draft').map((t,i)=>{
   const explicit=valid(t.due)?t.due:null;
   const fallback=[t.start,t.date].find(valid);
   return {t,i,kind:explicit?0:fallback?1:2,when:explicit?stamp(explicit):fallback?stamp(fallback):Infinity};
  }).filter(v=>v.kind!==2).sort((a,b)=>a.kind-b.kind||(a.when-b.when)||a.i-b.i).map(v=>v.t);
 }
 const api={steps,timing,rankUrgency};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.DodoBehavior=api;
})(typeof window!=='undefined'?window:globalThis);
