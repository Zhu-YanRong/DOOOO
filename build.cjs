const fs=require('node:fs');
const types={js:'text/javascript; charset=utf-8',webmanifest:'application/manifest+json',json:'application/json',css:'text/css; charset=utf-8',html:'text/html; charset=utf-8',webp:'image/webp',png:'image/png'};
const assets={};
for(const file of fs.readdirSync('public',{recursive:true})){
 const fn='public/'+file;
 if(!fs.statSync(fn).isFile())continue;
 const type=types[file.split('.').pop()];
 if(!type)throw Error(file);
 assets[file.replaceAll('\\','/')]=[type,fs.readFileSync(fn).toString('base64')];
}
const read=p=>fs.readFileSync(p,'utf8');
if(!assets['tree.html']||!assets['index.html'])throw Error('missing view');
const output=[read('public/backup.js'),read('api.mjs'),'const assets='+JSON.stringify(assets)+';',read('worker.mjs')].join('\n');
fs.mkdirSync('dist/server',{recursive:true});
fs.mkdirSync('dist/.openai',{recursive:true});
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.writeFileSync('dist/server/index.js',output);
console.log('Worker built',Object.keys(assets).length,'assets');
