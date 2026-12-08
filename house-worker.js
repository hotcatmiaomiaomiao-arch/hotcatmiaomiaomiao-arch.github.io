self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
 if(event.data?.type==='HOUSE_CLAIM')event.waitUntil(self.clients.claim().then(()=>{
  event.ports[0]?.postMessage({ready:true});
 }).catch(()=>event.ports[0]?.postMessage({ready:false})));
});
const sceneCache='hotcat-scene-v1';
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 const url=new URL(request.url);
 // Only immutable, versioned building assets: never cache HTML, game or video.
 const cacheable=url.pathname.includes('/assets/model/')&&url.searchParams.has('v')&&!request.headers.has('range');
 const responsePromise=(async()=>{
  let cache;
  if(cacheable){try{cache=await caches.open(sceneCache);const hit=await cache.match(request);if(hit)return hit;}catch{}}
  const response=await fetch(request);
  if(cache&&response.ok){try{await cache.put(request,response.clone());}catch{}}
  return response;
 })();
 event.respondWith(responsePromise.then(response=>{
  if(response.status===0)return response;
  const headers=new Headers(response.headers);
  headers.set('Cross-Origin-Opener-Policy','same-origin');
  headers.set('Cross-Origin-Embedder-Policy','require-corp');
  headers.set('Cross-Origin-Resource-Policy','same-origin');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 }));
});
