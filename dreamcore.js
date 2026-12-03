// Blue colour grading, highlight bloom and diffusion over the live interface.
const definitions=document.createElementNS('http://www.w3.org/2000/svg','svg');
definitions.setAttribute('aria-hidden','true');
definitions.style.cssText='position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
definitions.innerHTML=`<defs>
 <filter id="dreamcore-blue" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feColorMatrix in="SourceGraphic" type="matrix" values="
   .64 .04 .01 0 .005
   .06 .82 .04 0 .008
   .14 .26 .90 0 .018
   0 0 0 1 0" result="cool"/>
  <feComponentTransfer in="cool" result="graded">
   <feFuncR type="gamma" amplitude="1.30" exponent="1.22" offset="0"/>
   <feFuncG type="gamma" amplitude="1.25" exponent="1.16" offset="0"/>
   <feFuncB type="gamma" amplitude="1.16" exponent="1.02" offset="0"/>
  </feComponentTransfer>
  <feColorMatrix in="graded" type="matrix" values="
   0 0 0 0 .67
   0 0 0 0 .86
   0 0 0 0 1
   .2126 .7152 .0722 0 -.58" result="highlights"/>
  <feComponentTransfer in="highlights" result="glow-source"><feFuncA type="linear" slope="2.9"/></feComponentTransfer>
  <feGaussianBlur in="glow-source" stdDeviation="5" result="close-glow"/>
  <feGaussianBlur in="glow-source" stdDeviation="19" result="wide-glow"/>
  <feComponentTransfer in="wide-glow" result="haze"><feFuncA type="linear" slope=".6"/></feComponentTransfer>
  <feGaussianBlur in="graded" stdDeviation=".55" result="diffused"/>
  <feBlend in="diffused" in2="close-glow" mode="screen" result="bloom"/>
  <feBlend in="bloom" in2="haze" mode="screen"/>
 </filter>
</defs>`;
document.body.append(definitions);
const style=document.createElement('style');
style.textContent='#scene, #project { filter: url(#dreamcore-blue); }';
document.head.append(style);
document.documentElement.dataset.look='dreamcore';
