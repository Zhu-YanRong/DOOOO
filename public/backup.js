/* Shared snapshot validator. Local transfer is disabled in synced mode. */
(function(root){
'use strict';
const R=root.DodoRecords,FORMAT='dodo-records',VERSION=1,PREVIOUS=root.DodoSync?.active?root.DodoSync.key+'-before':'dodo-before-import-v1',MAX_BYTES=4*1024*1024;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const str=v=>typeof v==='string';
const records=a=>Array.isArray(a)&&a.every(v=>object(v)&&str(v.id)&&v.id&&str(v.text)&&(!v.tags||Array.isArray(v.tags)&&v.tags.every(str))&&[v.start,v.end,v.due,v.date,v.createdAt,v.hungAt].every(d=>d==null||str(d)&&Number.isFinite(Date.parse(d))))&&new Set(a.map(v=>v.id)).size===a.length;
function validGarden(g){
 if(g===undefined||g===null)return true;
 return object(g)&&Array.isArray(g.trees)&&g.trees.every(t=>object(t)&&str(t.id)&&str(t.goal||'')&&
  (!t.branches||Array.isArray(t.branches)&&t.branches.every(b=>object(b)&&str(b.id)&&str(b.name)))&&
  (!t.nodules||Array.isArray(t.nodules)&&t.nodules.every(n=>object(n)&&str(n.id)&&str(n.category)&&Array.isArray(n.contributions)&&n.contributions.every(c=>object(c)&&str(c.title)))));
}
function validate(s){
 if(!object(s)||!records(s.tasks)||!records(s.drafts)||!records(s.leaves)||!Array.isArray(s.searches)||!s.searches.every(v=>object(v)&&str(v.text))||
  !validGarden(s.garden)||!Number.isInteger(s.lifePoints)||s.lifePoints<0)throw Error('不是有效的 DODO 备份，当前数据没有改变。');
 if(s.tasks.some(t=>s.leaves.some(l=>l.id===t.id)||s.drafts.some(d=>d.id===t.id))||s.drafts.some(d=>!s.leaves.some(l=>l.id===d.id)))throw Error('备份记录之间存在冲突，未导入。');
 if(s.garden?.unlockedAt&&!Number.isFinite(Date.parse(s.garden.unlockedAt)))throw Error('花园日期无效。');
 return s;
}
function encode(s,now=new Date()){
 return JSON.stringify({format:FORMAT,version:VERSION,exportedAt:now.toISOString(),data:s},null,2);
}
function decode(raw){
 if(!str(raw)||raw.length>MAX_BYTES)throw Error('备份文件过大或格式不正确。');
 let f;try{f=JSON.parse(raw)}catch{throw Error('无法读取 JSON 备份，当前数据没有改变。')}
 if(!object(f)||f.format!==FORMAT||f.version!==VERSION)throw Error('请选择 DODO 导出的 JSON 备份文件。');
 return validate(f.data);
}
function summary(s){return {tasks:s.tasks.filter(t=>!t.demo).length,drafts:s.drafts.filter(t=>!t.demo).length,leaves:s.leaves.filter(t=>!t.demo).length,trees:s.garden?.trees?.length||0,unlocked:!!s.garden?.unlockedAt}}
function csv(s){const rows=[['type','id','text','created_at','date','start','end','due','done','importance','tags']];const add=(type,r)=>rows.push([type,r.id,r.text,r.createdAt||'',r.date||'',r.start||'',r.end||'',r.due||'',r.done?'yes':'no',r.importance??'',(r.tags||[]).join('|')]);s.tasks.filter(r=>!r.demo).forEach(r=>add('task',r));s.drafts.filter(r=>!r.demo).forEach(r=>add('draft',r));s.leaves.filter(r=>!r.demo&&!s.tasks.some(t=>t.id===r.id)&&!s.drafts.some(d=>d.id===r.id)).forEach(r=>add('leaf',r));const esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';return rows.map(r=>r.map(esc).join(',')).join('\r\n')}
function replace(raw,current,storage,now=new Date()){
 // Validate/migrate in memory before touching storage. Retain previous full
 // snapshot; if quota prevents either write, leave the existing records intact.
 const next=R.sweep(R.migrate(decode(raw),now),now),old=encode(current,now);
 try{storage.setItem(PREVIOUS,old);if(root.DodoSync)root.DodoSync.write(next);else storage.setItem(R.KEY,JSON.stringify(next))}
 catch{throw Error('本地空间不足或无写入权限，未替换原记录。请先下载备份。')}
 return next;
}
root.DodoBackup={FORMAT,VERSION,PREVIOUS,MAX_BYTES,encode,decode,validate,summary,csv,replace};
})(typeof window==='undefined'?globalThis:window);
