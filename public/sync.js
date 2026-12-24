// Opt-in, account-scoped cache. Guest v0.8 storage stays intact and separate.
(function(root){
'use strict';
const owner=document.documentElement.dataset.account||'';
const guest='dodo-home-v1',cache='dodo-sync-v1-'+owner,enabled=cache+'-active';
const isOn=()=>!!owner&&localStorage.getItem(enabled)==='yes';
let active=false;
try{active=isOn()}catch{}
const key=active?cache:guest;
let last,working=false,blocked=false,conflict=null,note='',label,actions,queued=0;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const readFrame=()=>{
 const v=JSON.parse(localStorage.getItem(cache));
 if(!v||!Number.isSafeInteger(v.rev)||v.rev<1||typeof v.dirty!=='boolean')throw Error('cache');
 root.DodoBackup.validate(v.data);return v;
};
function read(){
 last=localStorage.getItem(key);
 if(active)return readFrame().data;
 if(last===null)return null;
 const data=JSON.parse(last);if(!data)throw Error('invalid state');return data;
}
function write(s){
 if(blocked||isOn()!==active)throw Error('changed');
 root.DodoBackup.validate(s);
 const raw=JSON.stringify(s);
 const current=localStorage.getItem(key);
 if(last!==current)throw Error('stale');
 if(active){
  const v=readFrame();
  if(same(v.data,s))return;
  last=store({...v,dirty:true,data:s});
  status('已存本机 · 待同步');queue();
 }else if(raw!==current){localStorage.setItem(key,raw);last=raw}
}
function store(v){const raw=JSON.stringify(v);localStorage.setItem(cache,raw);return raw}
function download(raw,name='DODO-本机备份.json'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function protect(s){
 if(blocked)return;blocked=true;
 const box=document.createElement('dialog');box.className='sync-alert';
 const heading=document.createElement('h2');heading.textContent='记录没有写入';
 const p=document.createElement('p');p.textContent='可能是存储空间不足、记录损坏，或其他页面已修改。原有数据保持不变。请先下载备份，再重新打开。';
 box.append(heading,p);
 if(s)add(box,'下载本次记录',()=>download(root.DodoBackup.encode(s),'DODO-未写入.json'));
 try{const raw=localStorage.getItem(key);if(raw)add(box,'下载原始数据',()=>download(raw,'DODO-原始数据.json'))}catch{}
 add(box,'重新打开',()=>location.reload());box.oncancel=e=>e.preventDefault();
 document.body.append(box);box.showModal();
}
function status(text){note=text;if(label?.isConnected)label.textContent=text;
 document.querySelectorAll('[data-sync]').forEach(b=>b.textContent=conflict?'处理同步冲突':active?note:'开启同步')}
async function request(path,body){
 const headers={'X-Dodo-Account':owner};
 const opt={headers,cache:'no-store',signal:AbortSignal.timeout(12000),redirect:'error'};
 if(body){headers['Content-Type']='application/json';opt.method='POST';opt.body=JSON.stringify(body)}
 const response=await fetch('/api/'+path,opt);
 if(!response.ok&&response.status!==409)throw Error(String(response.status));
 const v=await response.json();
 if(path==='garden'){
  if(!Number.isSafeInteger(v.rev)||v.rev<0||(!body&&v.rev>0&&!v.data))throw Error('bad response');
  if(v.data)root.DodoBackup.validate(v.data);
 }
 return {...v,conflict:response.status===409};
}
const editing=()=>!!document.querySelector('dialog[open]:not(#agenda)')||!!document.querySelector('#captureText')?.value||!!document.querySelector('.fruit-dragging');
function queue(){clearTimeout(queued);queued=setTimeout(sync,250)}
function updated(){window.dispatchEvent(new Event('dodo-updated'))}
function fail(e){
 status(e.message==='413'?'记录过大 · 仅存本机':e.message==='403'||e.message==='401'?'请重新登录，变更留在本机':e.message==='422'?'格式需检查 · 仅存本机':'暂未同步 · 稍后重试');
}
async function sync(){
 if(!active||working||blocked||conflict)return;
 working=true;
 try{
  if(!isOn())return;
  const current=readFrame();
  if(!current.dirty&&(editing()||document.hidden))return;
  const res=await request('garden',current.dirty?{rev:current.rev,data:current.data}:undefined);
  if(blocked||!isOn()||last!==localStorage.getItem(key))return;
  const local=readFrame();
  if(local.rev!==current.rev)return;
  if(current.dirty&&!res.conflict){
   local.rev=res.rev;local.dirty=!same(current.data,local.data);
   last=store(local);
   if(local.dirty){queue();return}
  }else if(res.rev!==current.rev){
   if(!res.data||res.rev<current.rev)throw Error('stale server');
   if(local.dirty&&!same(local.data,res.data)){
    conflict=res;status('两端都有更改 · 已暂停同步');showConflict();return;
   }
   if(editing())return;
   last=store({rev:res.rev,dirty:false,data:res.data});updated();
  }
  status('已同步 · 云端第 '+res.rev+' 版');
 }catch(e){fail(e)}finally{working=false}
}
function add(parent,text,fn){
 const b=document.createElement('button');b.type='button';b.className='quiet-btn';b.textContent=text;b.onclick=fn;parent.append(b);return b
}
function showConflict(){
 if(!conflict||!actions?.isConnected)return;
 actions.replaceChildren();
 add(actions,'下载本机版本',()=>download(root.DodoBackup.encode(readFrame().data)));
 add(actions,'下载云端版本',()=>download(root.DodoBackup.encode(conflict.data),'DODO-云端备份.json'));
 add(actions,'备份本机并采用云端',()=>{
  if(!confirm('将备份本机版本并切换到云端。两份修改不会自动合并。'))return;
  try{
   if(last!==localStorage.getItem(key))throw Error('changed');
   const old=root.DodoBackup.encode(readFrame().data);
   localStorage.setItem(root.DodoBackup.PREVIOUS,old);download(old);
   store({data:conflict.data,rev:conflict.rev,dirty:false});location.reload()
  }catch{status('备份失败，本机记录未替换。')}
 })
}
function panel(box,s){
 const sect=document.createElement('section');sect.className='sync-panel';
 const heading=document.createElement('strong');heading.textContent='我的花园 · 多端同步';
 label=document.createElement('p');label.className='detail-note';
 actions=document.createElement('div');actions.className='detail-actions draft-alternatives';
 sect.append(heading,label,actions);box.append(sect);
 if(!owner){label.textContent='当前为本机模式。跨设备可使用下方的备份迁移。';return}
 if(active){
  status(note||'正在检查云端…');
  if(conflict){showConflict();return}
  add(actions,'立即同步',async()=>{if(!working){status('正在同步…');await syncNow()}});
  add(actions,'返回本机模式',()=>{
   if(readFrame().dirty||working){status('请先完成同步，再切换。');return}
   localStorage.removeItem(enabled);location.reload()
  });
 }else{
  label.textContent='默认只存本机。开启后，同一账号设备共享日程、原文、搜索、目标和花园。原本机记录单独保留。';
  add(actions,'查看云端并选择',async e=>{
   const button=e.currentTarget;button.disabled=true;
   try{
    const v=await request('garden');if(!button.isConnected)return;
    const local=localStorage.getItem(cache)?readFrame():null;
    const summary=v.data?root.DodoBackup.summary(v.data):null;
    label.textContent=summary?'云端有 '+summary.tasks+' 条日程、'+summary.trees+' 棵树。将打开云端记录，不会上传或覆盖本机记录。':'云端尚无记录。确认后上传当前完整记录，随后自动同步。';
    actions.replaceChildren();
    add(actions,summary?'打开云端花园':'确认上传并开启同步',async e=>{
     const b=e.currentTarget;b.disabled=true;
     try{
      if(isOn()||last!==localStorage.getItem(key))throw Error('changed');
      const next=v.data?v:await request('garden',{rev:0,data:s});
      if(next.conflict)throw Error('race');
      if(!local?.dirty)store({rev:next.rev,data:next.data||s,dirty:false});
      localStorage.setItem(enabled,'yes');location.reload()
     }catch{label.textContent='未能切换，请关闭后重试。原记录保留在本机。';b.disabled=false}
    })
   }catch{label.textContent='暂时无法连接，仍可使用本机模式。';button.disabled=false}
  })
 }
}
async function syncNow(){
 if(working)return;
 // Dismiss the transfer panel before applying remote state.
 document.querySelector('#detail')?.close();await sync();
}
function decorate(b){if(owner){b.dataset.sync='';b.textContent=conflict?'处理同步冲突':active?note||'同步中…':'开启同步'}else b.hidden=true}
root.DodoSync={read,write,key,active,protect,panel,decorate,request};
if(active){
 setInterval(sync,10000);window.addEventListener('online',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 window.addEventListener('load',sync);
}
window.addEventListener('storage',e=>{if(e.key===enabled&&!editing())location.reload()});
})(window);
