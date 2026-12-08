// Shared end cards and the owner's portfolio pages, inside the existing window.
export function createWindowStory(screen,{close}){
 let panel=null,project=0,index=0,mode='',turn=0;
 const pages=n=>Array.from({length:n==='nostos'?6:5},(_,i)=>`assets/portfolio/${n==='nostos'?'nostos':n==='bppv'?'bppv':'beneath'}-${i+1}.jpg`);
 function clear(){turn++;panel?.remove();panel=null;mode='';}
 function button(text,action,className=''){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.className=className;b.addEventListener('click',action);return b;
 }
 function mount(className){
  clear();panel=document.createElement('section');panel.className='window-story '+className;screen.append(panel);return panel;
 }
 function about(n){
  if(n==='nostos'){
   const card=mount('project-about about-nostos');mode='about';card.tabIndex=0;card.setAttribute('aria-label','About ΝΟΣΤΟΣ');
   card.innerHTML=`<div class="about-content"><h1>ΝΟΣΤΟΣ</h1><h2 class="about-section-heading">ARG Puzzle Game · Concept Video</h2>
   <p class="about-description">Inspired by the theme of homecoming in <em>The Odyssey</em>, ΝΟΣΤΟΣ is an ARG puzzle game that combines fictional webpages with first-person 3D spaces.</p>
   <p class="about-description">The narrative unfolds through film reviews, personal profiles, diaries, notes, and phone messages. Players switch between webpages and 3D desktops, examine objects, enter a passcode by connecting wires, and escape against the clock. A grainy black-and-white visual style, Chinese and English language options, interactive sound effects, and an animated ending bring together the exploration and escape experience.</p>
   <p class="about-keywords">Tools: Unity · Blender · HTML/CSS/JavaScript</p></div>`;
   card.focus({preventScroll:true});return;
  }
  const bppv=n==='bppv';
  const card=mount('project-about'+(bppv?' about-bppv':''));mode='about';
  card.setAttribute('aria-label',bppv?'About BPPV: A Day of Imbalance':'About Beneath the Sink');card.tabIndex=0;
  card.innerHTML=bppv?`<div class="about-content">
   <h1>BPPV: A Day of Imbalance</h1>
   <h2 class="about-section-heading">Project Concept</h2>
   <p class="about-description">Inspired by my experience of benign paroxysmal positional vertigo (BPPV), this interactive installation explores how bodily imbalance reshapes everyday perception.</p>
   <p class="about-description">First-person imagery portrays irregular daily routines and the experience of living with vertigo from a young person’s perspective. Informed by the medical mechanisms of BPPV, the work translates bodily experience into movement, image, and light, inviting viewers to explore how imbalance alters their relationship with time, space, and daily life.</p>
   <p class="about-duration">Duration: May/2025-Aug/2026</p>
   <h2 class="about-section-heading">Keywords</h2>
   <p class="about-keywords">BPPV / Nystagmus / Vertigo / First-person Video / Interactive Installation / Embodied Perception / TouchDesigner / Arduino</p>
   <div class="about-links"><a href="https://youtu.be/z4U7uiMKnr8" target="_blank" rel="noopener noreferrer">Video Link <span>youtu.be/z4U7uiMKnr8</span></a></div>
  </div>`:`<div class="about-content">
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
 function filmAbout(film,replay){
  const card=mount('collection-about');mode='film-about';card.tabIndex=0;
  card.setAttribute('aria-label','About '+film.title);
  const content=document.createElement('div');content.className='collection-copy';
  const category=document.createElement('p');category.className='collection-category';category.textContent=film.category;
  const title=document.createElement('h1');title.textContent=film.title;
  const subtitle=document.createElement('p');subtitle.className='collection-subtitle';subtitle.textContent=film.subtitle;
  content.append(category,title,subtitle);
  film.paragraphs.forEach(text=>{const p=document.createElement('p');p.className='collection-description';p.textContent=text;content.append(p);});
  const tools=document.createElement('p');tools.className='collection-tools';tools.textContent='Tools: '+film.tools;
  const again=button('Watch again',replay,'collection-replay');
  content.append(tools,again);card.append(content);card.focus({preventScroll:true});
 }
 function show(n){
  project=n;index=0;const gallery=mount('story-gallery');mode='pages';
  const pageList=pages(n),last=pageList.length-1;
  const stage=document.createElement('button');stage.type='button';stage.className='story-page';
  const img=document.createElement('img');img.draggable=false;img.decoding='async';stage.append(img);
  const status=document.createElement('p');status.className='story-status';status.setAttribute('role','status');
  const nav=document.createElement('nav');nav.className='story-nav';nav.setAttribute('aria-label','Portfolio pages');
  const previous=button('Previous',()=>paint(index-1));
  const count=document.createElement('span');count.setAttribute('aria-live','polite');
  const next=button('Next',()=>index<last?paint(index+1):close());
  nav.append(previous,count,next);gallery.append(stage,status,nav);
  stage.addEventListener('click',()=>{if(index<last)paint(index+1);});
  gallery.addEventListener('keydown',e=>{
   if(e.key==='ArrowRight'&&index<last){e.preventDefault();paint(index+1);}
   if(e.key==='ArrowLeft'&&index>0){e.preventDefault();paint(index-1);}
  });
  function paint(i){
   if(i<0||i>last)return;index=i;const ticket=++turn;
   previous.disabled=i===0;next.textContent=i===last?'Close':'Next';count.textContent=`${i+1} / ${pageList.length}`;
   stage.setAttribute('aria-label',i===last?'Last portfolio page':'Next portfolio page');
   status.textContent='Loading page…';status.hidden=false;img.hidden=true;
   img.onload=()=>{if(ticket!==turn)return;img.hidden=false;status.hidden=true;};
   img.onerror=()=>{if(ticket!==turn)return;status.textContent='This page could not load. ';status.append(button('Retry',()=>paint(i)));};
   img.alt=`${n==='nostos'?'ΝΟΣΤΟΣ':n==='bppv'?'BPPV: A Day of Imbalance':'Beneath the Sink'} — portfolio page ${i+1}`;img.src=pageList[i];
   if(i<last){const preload=new Image();preload.src=pageList[i+1];}
  }
  paint(0);stage.focus({preventScroll:true});
 }
 return {about,filmAbout,show,clear,get active(){return !!panel;},get mode(){return mode;}};
}
