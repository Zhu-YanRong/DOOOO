// The build inlines the unchanged raster assets and the shared snapshot validator.
export default {
 async fetch(req,env){
  const url=new URL(req.url);
  const owner=await accountId(req);
  if(url.pathname.startsWith('/api/'))return api(req,env,owner);
  const path=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!Object.hasOwn(assets,path))return new Response('Not found',{status:404});
  const [type,b64]=assets[path];
  let body=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  const html=type.startsWith('text/html');
  if(html)body=new TextDecoder().decode(body).replace('data-account=""','data-account="'+owner+'"').replace('data-ai="off"',owner&&env.OPENAI_API_KEY?'data-ai="on"':'data-ai="off"');
  return new Response(body,{headers:{'Content-Type':type,'Cache-Control':html?'private, no-store':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}});
 }
};
