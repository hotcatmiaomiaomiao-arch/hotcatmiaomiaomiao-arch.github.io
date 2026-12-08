// This small classic script also works when the main module fails to download.
(() => {
 const loading=document.querySelector('#loading');
 const error=document.querySelector('#load-error');
 const retry=document.querySelector('#retry');
 const showError=()=>{
  if(document.body.dataset.ready==='true')return;
  loading.hidden=true;error.hidden=false;
  error.querySelector('p').textContent="The house couldn't finish loading. Please try again.";
 };
 retry.addEventListener('click',()=>location.reload());
 const slow=setTimeout(()=>{
  if(document.body.dataset.ready==='true')return;
  loading.querySelector('span').textContent='Still opening the house…';
  const button=document.createElement('button');button.type='button';button.textContent='Try again';
  button.addEventListener('click',()=>location.reload());loading.append(button);
 },15000);
 const stopped=setTimeout(showError,60000);
 const observer=new MutationObserver(()=>{
  if(document.body.dataset.ready==='true'){
   clearTimeout(slow);clearTimeout(stopped);error.hidden=true;observer.disconnect();
  }
 });
 observer.observe(document.body,{attributes:true,attributeFilter:['data-ready']});
 document.querySelector('#house-module').addEventListener('error',showError);
})();
