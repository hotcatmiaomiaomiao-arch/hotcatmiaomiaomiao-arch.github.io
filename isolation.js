// GitHub Pages cannot set isolation response headers. The same-origin worker
// adds them to navigations so the embedded UE game can use WebAssembly threads.
if ('serviceWorker' in navigator && window.isSecureContext) {
 navigator.serviceWorker.register('./house-worker.js', {updateViaCache:'none'}).then(async () => {
  await navigator.serviceWorker.ready;
  if (!crossOriginIsolated && !sessionStorage.getItem('house-isolation-reloaded')) {
   sessionStorage.setItem('house-isolation-reloaded','1');
   if(navigator.serviceWorker.controller) location.reload();
   else navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
  }
 }).catch(error=>console.warn('Browser isolation unavailable',error));
}
