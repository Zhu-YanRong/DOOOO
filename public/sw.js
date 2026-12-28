// Never cache account HTML, redirects or API responses.
const version='dodo-beta-static-pencil-2';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const {request}=event,u=new URL(request.url);
 if(request.method!=='GET'||u.origin!==location.origin||!(/\.(webp|png)$/.test(u.pathname)))return;
 event.respondWith((async()=>{
  const cache=await caches.open(version);
  const saved=await cache.match(request);
  if(saved)return saved;
  const response=await fetch(request);
  if(response.ok&&!response.redirected&&response.headers.get('content-type')?.startsWith('image/'))await cache.put(request,response.clone());
  return response;
 })())
});
