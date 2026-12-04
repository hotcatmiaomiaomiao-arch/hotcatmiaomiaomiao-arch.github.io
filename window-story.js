// Shared end cards and the owner's portfolio pages, inside the existing window.
export function createWindowStory(screen,{replay,close}){
 let panel=null,project=0,index=0,mode='',turn=0;
 const pages=n=>Array.from({length:5},(_,i)=>`assets/portfolio/${n==='bppv'?'bppv':'beneath'}-${i+1}.jpg`);
 function clear(){turn++;panel?.remove();panel=null;mode='';}
 function button(text,action,className=''){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.className=className;b.addEventListener('click',action);return b;
 }
 function mount(className){
  clear();panel=document.createElement('section');panel.className='window-story '+className;screen.append(panel);return panel;
 }
 function end(n){
  project=n;const card=mount('story-invite');mode='invite';
  const eyebrow=document.createElement('p');eyebrow.className='story-eyebrow';eyebrow.textContent=n==='bppv'?'Thanks for watching':'Thanks for playing';
  const h=document.createElement('h2');h.textContent='Want to see the portfolio?';
  const actions=document.createElement('div');actions.className='story-actions';
  if(n==='beneath')actions.append(button('Play again',()=>{clear();replay(n);}));
  actions.append(button('View portfolio',()=>show(n),'story-primary'));
  card.append(eyebrow,h,actions);actions.lastElementChild.focus({preventScroll:true});
 }
 function conceptChoice(){
  project='beneath';const card=mount('story-invite');mode='choice';
  const eyebrow=document.createElement('p');eyebrow.className='story-eyebrow';eyebrow.textContent='Thanks for watching';
  const h=document.createElement('h2');h.textContent='What would you like to explore next?';
  const actions=document.createElement('div');actions.className='story-actions';
  actions.append(button('Play the game',()=>{clear();replay('beneath');},'story-primary'),button('View portfolio',()=>show('beneath')));
  card.append(eyebrow,h,actions);actions.firstElementChild.focus({preventScroll:true});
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
 return {end,conceptChoice,clear,get active(){return !!panel;},get mode(){return mode;}};
}
