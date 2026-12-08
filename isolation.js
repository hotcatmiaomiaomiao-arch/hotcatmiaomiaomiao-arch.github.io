// GitHub Pages cannot send COOP/COEP itself. Wait for an active worker,
// then navigate through its scope before starting the threaded game.
(() => {
 const reloadKey='__house_ready';
 function timeout(promise,ms){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Page preparation timed out')),ms);})]).finally(()=>clearTimeout(timer));
 }
 async function prepare(){
  try{
   // Old session flags can survive a hard refresh or be copied to a new tab.
   try{sessionStorage.removeItem('house-isolation-reloaded');}catch{}
   const url=new URL(location.href);
   if(window.crossOriginIsolated){
    url.searchParams.delete(reloadKey);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
    // A healthy page can start immediately while its worker checks for updates.
    navigator.serviceWorker?.register('./house-worker.js?v=3',{updateViaCache:'none'}).catch(error=>console.warn('Page worker update unavailable',error));
    return true;
   }
   if(!('serviceWorker' in navigator)||!window.isSecureContext)return false;
   const workerURL=new URL('./house-worker.js?v=3',location.href).href;
   const registration=await timeout(navigator.serviceWorker.register(workerURL,{updateViaCache:'none'}),15000);
   // register() may still expose the previous active worker during an update.
   // Wait specifically for the requested version, which understands HOUSE_CLAIM.
   let poll;
   const worker=await timeout(new Promise(resolve=>{
    const check=()=>{
     if(registration.active?.scriptURL===workerURL&&registration.active.state==='activated')resolve(registration.active);
     else poll=setTimeout(check,50);
    };check();
   }),15000).finally(()=>clearTimeout(poll));
   // A hard refresh can leave this document bypassing workers for its lifetime.
   // Claim is best-effort: don't wait for controllerchange on that document.
   // The new navigation below can use the active worker and receive the headers.
   worker.postMessage({type:'HOUSE_CLAIM'});
   if(window.crossOriginIsolated){
    if(url.searchParams.has(reloadKey)){
     url.searchParams.delete(reloadKey);history.replaceState(history.state,'',url);
    }
    return true;
   }
   // One recovery navigation per attempt, rather than one per entire session.
   // A failed recovery shows Retry instead of creating a reload loop.
   const attempted=Number(url.searchParams.get(reloadKey));
   if(attempted&&Date.now()-attempted<60000)return false;
   url.searchParams.set(reloadKey,String(Date.now()));
   location.replace(url);
   return false;
  }catch(error){console.warn('Game page preparation failed',error);return false;}
 }
 window.houseIsolationReady=prepare();
 window.retryHouseIsolation=()=>{
  const url=new URL(location.href);url.searchParams.delete(reloadKey);
  if(url.href===location.href)location.reload();else location.replace(url);
 };
})();
