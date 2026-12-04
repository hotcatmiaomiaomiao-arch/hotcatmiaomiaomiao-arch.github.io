// Shared end cards and the owner's portfolio pages, inside the existing window.
export function createWindowStory(screen,{close}){
 let panel=null,project=0,index=0,mode='',turn=0;
 const pages=n=>Array.from({length:5},(_,i)=>`assets/portfolio/${n==='bppv'?'bppv':'beneath'}-${i+1}.jpg`);
 function clear(){turn++;panel?.remove();panel=null;mode='';}
 function button(text,action,className=''){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.className=className;b.addEventListener('click',action);return b;
 }
 function mount(className){
  clear();panel=document.createElement('section');panel.className='window-story '+className;screen.append(panel);return panel;
 }
 function about(){
  const card=mount('project-about');mode='about';
  card.setAttribute('aria-label','About Beneath the Sink');card.tabIndex=0;
  card.innerHTML=`<div class="about-content">
   <p class="about-kicker">A MICROSCOPIC JOURNEY THROUGH THE EVERYDAY</p>
   <h1>Beneath the Sink</h1>
   <ul class="about-tags" aria-label="Project themes"><li>Microbial ecology</li><li>Environmental storytelling</li><li>First-person exploration</li><li>Unreal Engine 5</li></ul>
   <p class="about-description"><em>Beneath the Sink</em> is a microscopic exploration game set in a kitchen sink and its drainpipe. Players meet six kinds of microbes and their colonies, learning their habits through conversation. As players venture deeper, environmental readings shift and the microbes warn of a creature ahead. At the end of the pipe, it swallows them, turning the curious explorer into prey.</p>
   <p class="about-duration">Duration: 1/2026-11/2026</p>
   <div class="about-links">
    <a href="https://youtu.be/TpB0oQ22YDc" target="_blank" rel="noopener noreferrer">Walkthrough Video Link <span>youtu.be/TpB0oQ22YDc</span></a>
    <a href="https://youtu.be/-Ixze5EYrDU" target="_blank" rel="noopener noreferrer">Concept Video Link <span>youtu.be/-Ixze5EYrDU</span></a>
    <a href="https://github.com/hotcatmiaomiaomiao-arch/Beneath-the-Sink" target="_blank" rel="noopener noreferrer">Game Link <span>github.com/hotcatmiaomiaomiao-arch/Beneath-the-Sink</span></a>
   </div>
  </div>`;
  card.focus({preventScroll:true});
 }
 function show(n){
  project=n;index=0;const gallery=mount('story-gallery');mode='pages';
  const stage=document.createElement('button');stage.type='button';stage.className='story-page';
  const img=document.createElement('img');img.draggable=false;img.decoding='async';stage.append(img);
  const status=document.createElement('p');status.className='story-status';status.setAttribute('role','status');
  const nav=document.createElement('nav');nav.className='story-nav';nav.setAttribute('aria-label','Portfolio pages');
  const previous=button('Previous',()=>paint(index-1));
  const count=document.createElement('span');count.setAttribute('aria-live','polite');
  const next=button('Next',()=>index<4?paint(index+1):close());
  nav.append(previous,count,next);gallery.append(stage,status,nav);
  stage.addEventListener('click',()=>{if(index<4)paint(index+1);});
  gallery.addEventListener('keydown',e=>{
   if(e.key==='ArrowRight'&&index<4){e.preventDefault();paint(index+1);}
   if(e.key==='ArrowLeft'&&index>0){e.preventDefault();paint(index-1);}
  });
  function paint(i){
   if(i<0||i>4)return;index=i;const ticket=++turn;
   previous.disabled=i===0;next.textContent=i===4?'Close':'Next';count.textContent=`${i+1} / 5`;
   stage.setAttribute('aria-label',i===4?'Last portfolio page':'Next portfolio page');
   status.textContent='Loading page…';status.hidden=false;img.hidden=true;
   img.onload=()=>{if(ticket!==turn)return;img.hidden=false;status.hidden=true;};
   img.onerror=()=>{if(ticket!==turn)return;status.textContent='This page could not load. ';status.append(button('Retry',()=>paint(i)));};
   img.alt=`${n==='bppv'?'BPPV: A Day of Imbalance':'Beneath the Sink'} — portfolio page ${i+1}`;img.src=pages(n)[i];
   if(i<4){const preload=new Image();preload.src=pages(n)[i+1];}
  }
  paint(0);stage.focus({preventScroll:true});
 }
 return {about,show,clear,get active(){return !!panel;},get mode(){return mode;}};
}
