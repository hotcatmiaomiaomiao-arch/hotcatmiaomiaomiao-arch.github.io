import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import './dreamcore.js?v=blue-haze-5';
import { setMusicProjectOpen } from './music.js?v=bgm-7';
import { createWindowStory } from './window-story.js?v=7';
import { collectionFilms } from './film-collection.js?v=2';

const $ = selector => document.querySelector(selector);
const clamp = (v, a=0, b=1) => Math.max(a,Math.min(b,v));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => { t=clamp(t); return t*t*(3-2*t); };
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const floorNames=['Street','1F','2F','3F','4F','Roof'];
const canvas=$('#facade'), root=$('#scene'), arrow=$('#climb'), hint=$('#climb-hint'), dialog=$('#project');
const links=[...document.querySelectorAll('.project-window')];
const base='assets/model/';
const assetVersion='live-shadows-3';
const assetURL=path=>base+path+'?v='+assetVersion;
let renderer, world, camera, model, metadata, routes, cat, catTexture, catBase;
let loaded=false, actorFloor=0, viewLevel=0, wantedLevel=0, climb=null, overview=false, paused=false;
let elapsed=0, last=0, raf=0, width=1,height=1,worldHeight=7.8, cameraCenter=3.2, cameraX=1.28;
let isDragging=false, dragY=0, dragLevel=0, dragged=0, hovered=null;
let windowFocus=0, enteringProject=null;
let sinkOpen=false;
let sinkProject=0;
let sinkLaunchPending=false;
let sinkMode='concept';
let videoBookmark=0;
let selectedFilm=0;
const sinkWindow=$('#sink-window'),sinkScreen=$('#sink-screen');
let gameCleanup=()=>{},mediaGeneration=0;
const windowStory=createWindowStory(sinkScreen,{close:leaveProject});
const sinkCut={value:0};
const sinkOffset={value:0};
const windowProjects={
 1:{id:'beneath',title:'Beneath the Sink',video:'assets/video/beneath-concept.mp4',poster:'assets/video/beneath-concept-poster.jpg'},
 2:{id:'bppv',title:'BPPV: A Day of Imbalance',video:'assets/video/bppv-a-day-of-imbalance.mp4',poster:'assets/video/bppv-poster.jpg'},
 3:{id:'nostos',title:'ΝΟΣΤΟΣ',video:'assets/video/nostos-concept.mp4',poster:'assets/video/nostos-poster.jpg'},
 4:{id:'collection',title:'Animation Collection'}
};
const sinkGeometry={outer:{left:-1.541,right:1.541,bottom:8.198,top:9.760},inner:{left:-1.368889,right:1.368889,bottom:8.209,top:9.749}};
let sinkReveal,sinkSideCurtain;
const sinkCurtains=new Map();
let canopy,sun,shadowFrames=0;
const canopyWind={value:0};
const sway={x:0,y:0,targetX:0,targetY:0};
const moving=[], plants=[], uniforms=[], leafSprings=new Map();
const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2(3,3);

function setProgress(value) { $('#loading progress').value=value; }
function loadJSON(url) { return fetch(url).then(r=>{if(!r.ok)throw new Error('Asset '+r.status+': '+url);return r.json();}); }
function projectedMaterial(map,kind='Static',info={}) {
 const m=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide});
 const u={time:{value:0},amplitude:{value:kind==='Curtain'?.024:kind==='Cloth'?.035:0},height:{value:Math.max(info.height||1,.01)},phase:{value:uniforms.length*1.71}};
 uniforms.push(u);
 const deform=shader=>{
  shader.uniforms.uTime=u.time;shader.uniforms.uAmp=u.amplitude;shader.uniforms.uHeight=u.height;shader.uniforms.uPhase=u.phase;
  shader.vertexShader='uniform float uTime,uAmp,uHeight,uPhase;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float freeHem=clamp(-position.y/uHeight,0.0,1.0);
   transformed.x+=sin(uTime*1.5+position.y*3.1+uPhase)*uAmp*freeHem*freeHem;
   transformed.z+=cos(uTime*1.1+position.x*5.0+uPhase)*uAmp*.5*freeHem;
  `);
  shader.uniforms.uSinkCut=sinkCut;
  shader.uniforms.uSinkOffset=sinkOffset;
  shader.vertexShader='varying vec2 vFacadeXY;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','vFacadeXY=(modelMatrix*vec4(transformed,1.0)).xy;\n#include <project_vertex>');
  shader.fragmentShader='uniform float uSinkCut,uSinkOffset; varying vec2 vFacadeXY;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('void main() {',`void main() {
   if(uSinkCut>.5 && vFacadeXY.x>-1.541 && vFacadeXY.x<1.541 && vFacadeXY.y>8.198+uSinkOffset && vFacadeXY.y<9.760+uSinkOffset) discard;
  `);
 };
 m.onBeforeCompile=deform;m.userData.deform=deform;
 m.customProgramCacheKey=()=>`front-base-${kind}`;
 return m;
}

function setupLiveShadows(data,canopyModel) {
 // The original Blender canopy is invisible to the colour/depth passes but
 // remains real geometry in the directional light's shadow pass.
 canopy=canopyModel;
 canopy.traverse(o=>{
  if(!o.isMesh)return;
  o.material=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
  o.castShadow=true;o.frustumCulled=false;
  o.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  o.customDepthMaterial.onBeforeCompile=shader=>{
   shader.uniforms.uWindTime=canopyWind;
   shader.vertexShader='uniform float uWindTime;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float phase=position.y*.71+position.z*1.13;
    transformed.y+=sin(uWindTime*.83+phase)*.14+sin(uWindTime*.37+position.y*.23)*.10;
    transformed.z+=sin(uWindTime*.67+phase*.6)*.22;
   `);
  };
 });
 canopy.name='Live_Canopy_Shadow_Caster';world.add(canopy);
 sun=new THREE.DirectionalLight(0xffffff,1);
 sun.target.position.set(1.28,10,0);sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(...data.sunDirection),45);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:100});
 sun.shadow.bias=-.00015;sun.shadow.normalBias=.015;
 world.add(sun,sun.target);
 const receivers=[];model.traverse(o=>{if(o.isMesh)receivers.push(o);});
 for(const o of receivers){
  const material=new THREE.ShadowMaterial({color:'#283b54',opacity:.42,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  material.onBeforeCompile=o.material.userData.deform;
  material.customProgramCacheKey=()=>`live-shadow-${o.userData.meta.kind}`;
  const receiver=new THREE.Mesh(o.geometry,material);receiver.name='Shadow_'+o.name;receiver.receiveShadow=true;receiver.renderOrder=1;o.add(receiver);
 }
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
}

function updateCanopy() {
 canopyWind.value=elapsed;renderer.shadowMap.needsUpdate=true;shadowFrames++;
}

async function init() {
 try {
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
  world=new THREE.Scene();world.background=new THREE.Color('#7298c6');
  camera=new THREE.OrthographicCamera(-5,5,4,-4,.1,100);
  const manager=new THREE.LoadingManager();manager.onProgress=(_,n,total)=>setProgress(Math.round(n/total*90));
  const textureLoader=new THREE.TextureLoader(manager);
  const tex=path=>textureLoader.loadAsync(assetURL(path)).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);return t;});
  const draco=new DRACOLoader(manager).setDecoderPath('./vendor/draco/').setWorkerLimit(2);
  const loader=new GLTFLoader(manager).setDRACOLoader(draco);
  const [gltf,meta,routeData,a,dynamic,catAtlas,canopyData,canopyGLTF]=await Promise.all([
   loader.loadAsync(assetURL('building.glb')),loadJSON(assetURL('building.json')),loadJSON(assetURL('cat-routes.json')),tex('facade-base.jpg'),tex('moving-base.png'),tex('cat-directions.png'),loadJSON(assetURL('canopy.json')),loader.loadAsync(assetURL('canopy.glb'))
  ]);
  draco.dispose();metadata=meta;routes=routeData;model=gltf.scene;
  a.flipY=false;dynamic.flipY=false;
  const byName=new Map(meta.groups.map(g=>[g.name,g]));
  model.traverse(o=>{
   if(!o.isMesh)return;
   const info=byName.get(o.name)||{kind:'Static'};
   o.userData.meta=info;o.material=projectedMaterial(info.kind==='Static'?a:dynamic,info.kind,info);
   if(info.kind!=='Static')moving.push(o);
   if(info.kind==='Plant'){plants.push(o);leafSprings.set(o,{x:0,v:0});}
  });
  world.add(model);model.updateMatrixWorld(true);
  setupLiveShadows(canopyData,canopyGLTF.scene);setupSinkReveal(a);updateCanopy();
  const shirt=moving.find(o=>o.userData.meta.kind==='Cloth');
  if(shirt){
   const geo=shirt.geometry.clone(),p=geo.attributes.position;
   for(let i=0;i<p.count;i++)p.setZ(i,0);p.needsUpdate=true;
   const shadow=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#27323a',transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide}));
   shadow.position.copy(shirt.position);shadow.position.x+=.2;shadow.position.y-=.18;shadow.position.z=.025;
   shadow.userData.meta={kind:'Shadow'};world.add(shadow);moving.push(shadow);
  }
  catTexture=catAtlas;
  const geo=new THREE.PlaneGeometry(1,.7,24,36);geo.translate(0,.35,0);
  catBase=geo.attributes.position.array.slice();
  cat=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:catTexture,transparent:true,alphaTest:.42,depthWrite:true,side:THREE.DoubleSide}));
  cat.name='Cat_Single_Image_Layer';world.add(cat);applyPose(routes.routes[0].keys[0]);
  loaded=true;setProgress(100);$('#loading').hidden=true;document.body.dataset.ready='true';
  resize(true);updateControls();routeProject();requestPaint();
  if(new URLSearchParams(location.search).has('debug'))window.__houseDebug={
   state:()=>({actorFloor,viewLevel,wantedLevel,climbing:!!climb,catPosition:cat.position.toArray(),facing:cat.userData.facing,ready:loaded,paused,elapsed,hovered: hovered?.name||null,hoverStrength:hovered?leafSprings.get(hovered)?.x:0,meshCount:metadata.mesh_count,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,windUniform:uniforms.find(u=>u.amplitude.value>0)?.time.value,shadowMode:"realtime-depth-map",shadowFrames,shadowMapReady:!!sun.shadow.map,shadowTime:canopyWind.value,viewBounds:[camera.position.x-worldHeight*width/height/2,camera.position.x+worldHeight*width/height/2],plantOffsets:plants.map(p=>p.rotation.z),fanAngles:moving.filter(o=>o.userData.meta.kind==='Fan').map(o=>o.rotation.z),cameraX,cameraCenter,worldWidth:worldHeight*width/height,windowFocus,sway:{...sway},enteringProject:!!enteringProject,doorIsStatic:metadata.groups.filter(g=>g.source_objects.some(n=>n.replace(/^INK_/,'').startsWith('Door_Leaf'))).every(g=>g.kind==='Static'),movingNames:moving.map(o=>o.name)}),
   plantPositions:()=>plants.map(o=>{const p=o.getWorldPosition(new THREE.Vector3());p.y+=(o.userData.meta.height||.5)*.65;return screenPoint(p);}),
  };
 } catch(error) {
  console.error('Building scene failed:',error);$('#loading').hidden=true;$('#load-error').hidden=false;arrow.disabled=true;
 }
}

function applyPose(pose) {
 const r=routes.atlasRegions[pose.facing];
 catTexture.repeat.set(pose.flip?-(r.u1-r.u0):r.u1-r.u0,r.v1-r.v0);
 catTexture.offset.set(pose.flip?r.u1:r.u0,r.v0);
 cat.position.set(pose.position[0],pose.position[2],-pose.position[1]);
 cat.scale.set(r.width*(1+pose.squash),1-pose.squash,1);cat.rotation.z=-pose.lean;
 cat.userData.facing=['front','side','back'][pose.facing];
 const pos=cat.geometry.attributes.position;
 for(let i=0;i<pos.count;i++) {
  const x=catBase[i*3],y=catBase[i*3+1],v=y/.7,u=x+.5;
  let lift=0;
  if(pose.facing!==1)for(let paw=0;paw<2;paw++)lift+=.045*Math.exp(-(((u-(paw?.75:.25))/.13)**2))*Math.max(0,1-v/.32)**2*Math.max(0,Math.sin(pose.pawPhase+paw*Math.PI));
  pos.setY(i,y+lift);
 }
 pos.needsUpdate=true;
}
function sample(route,t) {
 const index=clamp(t)*(route.keys.length-1),i=Math.floor(index),a=route.keys[i],b=route.keys[Math.min(i+1,route.keys.length-1)],u=index-i;
 return {...a,position:a.position.map((v,k)=>mix(v,b.position[k],u)),lean:mix(a.lean,b.lean,u),pawPhase:mix(a.pawPhase,b.pawPhase,u),squash:mix(a.squash,b.squash,u)};
}
function startClimb() {
 if(!loaded||climb||actorFloor>=5||dialog.open||enteringProject)return;
 overview=false;$('#overview').setAttribute('aria-pressed','false');
 const route=routes.routes[actorFloor];climb={route,time:0,startView:viewLevel};wantedLevel=actorFloor;
 $('#position').textContent='Heading to '+floorNames[actorFloor+1];
 if(reduceMotion.matches){applyPose(route.keys.at(-1));actorFloor++;viewLevel=wantedLevel=actorFloor;climb=null;}
 updateControls();requestPaint();
}
function updateControls() {
 arrow.disabled=!loaded||!!climb||actorFloor>=5;arrow.hidden=actorFloor>=5;
 arrow.dataset.climbing=String(!!climb);arrow.setAttribute('aria-label',actorFloor<4?'Go up one floor to '+floorNames[actorFloor+1]:'Go up to the roof');
 hint.textContent=climb?'Climbing':actorFloor>=5?'At the top':'Follow hotcat';hint.hidden=actorFloor>=5;
 $('#restart').hidden=actorFloor<5;
 $('#floor-caption').textContent=climb?floorNames[actorFloor]+' · Climbing':floorNames[actorFloor];
 root.dataset.floor=String(actorFloor);
 if(!climb)$('#position').textContent=actorFloor===5?'The cat has reached the roof':floorNames[actorFloor];
}
function reset() {
 if(!loaded)return;actorFloor=0;climb=null;wantedLevel=0;overview=false;
 $('#overview').setAttribute('aria-pressed','false');applyPose(routes.routes[0].keys[0]);updateControls();requestPaint();
}
function resize(immediate=false) {
 width=innerWidth;height=innerHeight;if(!renderer)return;renderer.setSize(width,height,false);
 if(immediate){viewLevel=wantedLevel;worldHeight=desiredSpan();cameraCenter=focusHeight(viewLevel);}
 requestPaint();
}
function focusHeight(level) {
 const lo=Math.floor(clamp(level,0,5)),hi=Math.min(5,lo+1);
 const center=n=>(routes?.levels[n]||0)+(n===5?.8:width<600?5.9:n===0?desiredSpan()/2-.15:1.95);
 return mix(center(lo),center(hi),level-lo);
}
function screenPoint(v) { const p=v.clone().project(camera);return {x:(p.x+1)*width/2,y:(1-p.y)*height/2}; }
function sinkSpan(){return Math.max(2.5,4.15/(width/height));}
function projectOffset(n){return (routes?.levels[n]||0)-(routes?.levels[2]||0);}
function sinkCenter(n=sinkProject){return 9.08+projectOffset(n||2);}
function setupSinkReveal(facadeMap){
 sinkReveal=new THREE.Group();sinkReveal.name='F02_Recessed_Game_Window';sinkReveal.visible=false;world.add(sinkReveal);
 const o=sinkGeometry.outer,i=sinkGeometry.inner,front=-.08,back=-.4;
 const trim=document.createElement('canvas');trim.width=32;trim.height=512;
 const ctx=trim.getContext('2d'),image=facadeMap.image,p=metadata.projection;
 const tx=(-1.566-p.left)/p.width*image.width,ty=(1-(o.top-p.bottom)/p.height)*image.height;
 ctx.drawImage(image,tx-1.5,ty,3,(o.top-o.bottom)/p.height*image.height,0,0,32,512);
 const trimMap=new THREE.CanvasTexture(trim);trimMap.colorSpace=THREE.SRGBColorSpace;
 // These four real faces meet the existing mullions, transom and sill.
 // The rear opening defines the embedded game's 16:9 plane.
 const quad=(name,vertices,color)=>{
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:trimMap,color,side:THREE.DoubleSide}));mesh.name=name;sinkReveal.add(mesh);
 };
 quad('Top reveal',[[o.left,o.top,front],[o.right,o.top,front],[i.right,i.top,back],[i.left,i.top,back]],'#55524e');
 quad('Left reveal',[[o.left,o.bottom,front],[o.left,o.top,front],[i.left,i.top,back],[i.left,i.bottom,back]],'#aaa79d');
 quad('Right reveal',[[o.right,o.top,front],[o.right,o.bottom,front],[i.right,i.bottom,back],[i.right,i.top,back]],'#77746b');
 quad('Bottom reveal',[[o.right,o.bottom,front],[o.left,o.bottom,front],[i.left,i.bottom,back],[i.right,i.bottom,back]],'#e7dfca');
 for(const n of [1,2,3,4]){
  const curtain=moving.find(o=>o.name===`WEB_Curtain_F0${n}_Curtain_2`);
  if(curtain){const side=new THREE.Mesh(curtain.geometry,curtain.material);side.position.copy(curtain.position);side.position.x+=2.085;side.visible=false;world.add(side);sinkCurtains.set(n,side);}
 }
}
function desiredSpan() {const aspect=width/height;return overview?Math.max(22,10.8/aspect):(width<600?6.8:8)/aspect;}
function updateCamera(dt) {
 const aspect=width/height,d=reduceMotion.matches?1:1-Math.exp(-5*dt);
 const focus=!overview&&!climb&&wantedLevel>=.8&&wantedLevel<4.5?1:0;
 windowFocus=mix(windowFocus,focus,reduceMotion.matches?1:1-Math.exp(-2.4*dt));
 const entry=enteringProject?smooth(enteringProject.time/.8):0;
 const entryProject=Number(enteringProject?.hash.slice(-1)||0);
 const sinkEntry=sinkOpen?1:windowProjects[entryProject]?entry:0;
 worldHeight=mix(worldHeight,mix(desiredSpan()*(1-entry*.16),sinkSpan(),sinkEntry),d);
 cameraCenter=mix(cameraCenter,mix(overview?9.9:focusHeight(viewLevel),sinkCenter(sinkOpen?sinkProject:entryProject),sinkEntry),d);
 cameraX=mix(cameraX,mix(overview?1.28:width<600?(climb?2.45:1.9):1.28-windowFocus*.32-entry*.5,0,sinkEntry),d);
 const active=!paused&&!reduceMotion.matches&&!enteringProject&&!sinkOpen;
 sway.x=mix(sway.x,active?sway.targetX:0,d);sway.y=mix(sway.y,active?sway.targetY:0,d);
 const sx=sway.x*worldHeight*aspect*.007,sy=sway.y*worldHeight*.006;
 camera.left=-worldHeight*aspect/2;camera.right=worldHeight*aspect/2;camera.top=worldHeight/2;camera.bottom=-worldHeight/2;
 const halfWidth=worldHeight*aspect/2;
 const viewX=overview||sinkEntry>0?cameraX+sx:clamp(cameraX+sx,-3.12+halfWidth,5.68-halfWidth);
 camera.position.set(viewX,cameraCenter+sy,35);camera.lookAt(viewX,cameraCenter+sy,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function layoutTargets() {
 const point=screenPoint(new THREE.Vector3(4.8,(routes.levels[actorFloor]||0)+1.6,0));
 const x=clamp(point.x,35,width-35),y=clamp(point.y,115,height-110);
 arrow.style.left=x+'px';arrow.style.top=y+'px';hint.style.left=x+'px';hint.style.top=(y+32)+'px';
 links.forEach((link,i)=>{
  const z=routes.levels[i+1],p1=screenPoint(new THREE.Vector3(-2.65,z+2.86,.2)),p2=screenPoint(new THREE.Vector3(2.65,z+1.15,.2));
  link.hidden=!!climb||!!enteringProject||p2.y<0||p1.y>height||overview;
  link.classList.toggle('is-current',Math.round(viewLevel)===i+1&&windowFocus>.85);
  link.style.left=p1.x+'px';link.style.top=p1.y+'px';link.style.width=(p2.x-p1.x)+'px';link.style.height=(p2.y-p1.y)+'px';
 });
 $('#intro').style.opacity=overview?'0':String(1-smooth(viewLevel/.7));
 document.querySelectorAll('[data-floor]').forEach(b=>b.setAttribute('aria-current',String(Math.round(viewLevel)===Number(b.dataset.floor))));
 if(!climb)$('#floor-caption').textContent=overview?'Overview':floorNames[Math.round(viewLevel)];
 $('#roof-works').hidden=sinkOpen||overview||!!climb||viewLevel<4.85;
}
function animateEnvironment(dt) {
 const active=!paused&&!reduceMotion.matches&&!sinkOpen;if(active)elapsed+=dt;
 for(const u of uniforms)u.time.value=elapsed;
 if(active)updateCanopy();
 for(const o of moving){
  const kind=o.userData.meta.kind;
  if(kind==='Fan')o.rotation.z=elapsed*8.5;
  else if(kind==='Cloth'||kind==='Shadow')o.rotation.z=Math.sin(elapsed*1.25)*.045;
  else if(kind==='Plant'){
   const spring=leafSprings.get(o);
   if(active){const target=o===hovered?.055:0,step=Math.min(dt,.035);spring.v+=((target-spring.x)*65-spring.v*9)*step;spring.x+=spring.v*step;}
   o.rotation.z=spring.x+(active?Math.sin(elapsed*1.6+o.position.x*2)*.009:0);
  }
 }
}
function requestPaint() { if(!raf)raf=requestAnimationFrame(paint); }
function paint(now) {
 raf=0;if(!loaded)return;
 const dt=clamp((now-last)/1000,.001,.25);last=now;
 if(climb&&!dialog.open){
  climb.time+=dt;const t=clamp(climb.time/climb.route.duration);applyPose(sample(climb.route,t));
  wantedLevel=mix(climb.startView,actorFloor+smooth((t-.20)/.72),smooth(t/.12));
  if(t>=1){actorFloor=climb.route.to;wantedLevel=actorFloor;climb=null;updateControls();}
 }
 viewLevel=mix(viewLevel,wantedLevel,reduceMotion.matches?1:1-Math.exp(-7*dt));
 if(enteringProject){
  enteringProject.time+=dt;
  if(enteringProject.time>=.8){const hash=enteringProject.hash;enteringProject=null;history.pushState({fromHouse:true},'',hash);routeProject();}
 }
 updateCamera(dt);animateEnvironment(dt);layoutTargets();layoutSink();renderer.render(world,camera);
 const still=paused||reduceMotion.matches;
 if(!document.hidden&&!dialog.open&&(sinkOpen?(Math.abs(cameraCenter-sinkCenter())>.001||Math.abs(cameraX)>.001||Math.abs(worldHeight-sinkSpan())>.001):(enteringProject||climb||!still||Math.abs(viewLevel-wantedLevel)>.001||Math.abs(cameraCenter-(overview?9.9:focusHeight(viewLevel)))>.001||Math.abs(worldHeight-desiredSpan())>.001||Math.abs(sway.x-(still?0:sway.targetX))>.001||Math.abs(sway.y-(still?0:sway.targetY))>.001)))requestPaint();
}

arrow.addEventListener('click',startClimb);$('#restart').addEventListener('click',reset);
$('#overview').addEventListener('click',()=>{overview=!overview;$('#overview').setAttribute('aria-pressed',String(overview));requestPaint();});
$('#motion').addEventListener('click',()=>{paused=!paused;$('#motion').setAttribute('aria-pressed',String(paused));$('#motion').textContent=paused?'Resume motion':'Pause motion';requestPaint();});
document.querySelectorAll('[data-floor]').forEach(b=>b.addEventListener('click',()=>{if(climb)return;overview=false;$('#overview').setAttribute('aria-pressed','false');wantedLevel=Number(b.dataset.floor);requestPaint();}));
root.addEventListener('wheel',e=>{if(!loaded||dialog.open||climb||enteringProject)return;e.preventDefault();overview=false;$('#overview').setAttribute('aria-pressed','false');wantedLevel=clamp(wantedLevel-e.deltaY*.0018,0,5);requestPaint();},{passive:false});
root.addEventListener('pointerdown',e=>{if(e.target.closest('button,a')||dialog.open)return;isDragging=true;dragY=e.clientY;dragLevel=wantedLevel;dragged=0;});
root.addEventListener('pointermove',e=>{
 if(!loaded)return;
 if(isDragging&&!climb){const delta=e.clientY-dragY;dragged=Math.max(dragged,Math.abs(delta));wantedLevel=clamp(dragLevel+delta/height*2.8,0,5);overview=false;requestPaint();}
 if(e.pointerType==='mouse'&&!isDragging){pointer.set(e.clientX/width*2-1,1-e.clientY/height*2);sway.targetX=-pointer.x;sway.targetY=-pointer.y;raycaster.setFromCamera(pointer,camera);hovered=raycaster.intersectObjects(plants,false)[0]?.object||null;canvas.style.cursor=hovered?'pointer':'default';requestPaint();}
});
window.addEventListener('pointerup',()=>{isDragging=false;});
root.addEventListener('pointerleave',()=>{hovered=null;isDragging=false;sway.targetX=sway.targetY=0;requestPaint();});
root.addEventListener('click',e=>{if(dragged>8){e.preventDefault();e.stopPropagation();dragged=0;}},true);
window.addEventListener('keydown',e=>{if(sinkOpen){if(e.key==='Escape'&&!document.fullscreenElement)leaveProject();return;}if(dialog.open||e.target.closest('button,a,input'))return;if(e.key==='ArrowUp'){e.preventDefault();startClimb();}else if(e.key==='Home'){e.preventDefault();reset();}});
reduceMotion.addEventListener('change',()=>{if(climb&&reduceMotion.matches){applyPose(climb.route.keys.at(-1));actorFloor=climb.route.to;wantedLevel=actorFloor;climb=null;updateControls();}requestPaint();});
document.addEventListener('visibilitychange',()=>{last=performance.now();if(!document.hidden)requestPaint();});
window.addEventListener('resize',()=>resize());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loaded=false;$('#load-error').hidden=false;arrow.disabled=true;});
async function launchSinkGame(){
 if(sinkLaunchPending||sinkScreen.querySelector('iframe')||windowStory.active)return;
 sinkMode='game';
 const generation=mediaGeneration;
 sinkLaunchPending=true;
 const loading=$('#sink-loading');loading.hidden=false;loading.textContent='Preparing the game…';
 const ready=await(window.houseIsolationReady||Promise.resolve(window.crossOriginIsolated));
 if(generation!==mediaGeneration)return;
 sinkLaunchPending=false;
 if(!sinkOpen||windowProjects[sinkProject]?.id!=='beneath')return;
 if(!ready||!window.crossOriginIsolated){
  loading.textContent='The game could not start. Please try again.';
  const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';
  retry.addEventListener('click',()=>window.retryHouseIsolation?.());loading.append(retry);
  return;
 }
 const game=document.createElement('iframe');game.title='Play Beneath the Sink';
 game.allow='autoplay; fullscreen; gamepad; cross-origin-isolated';
 game.src='games/beneath-v1/index.html?embedded=1&wasmearly=0&cover=3';
 game.addEventListener('load',()=>{
  if(!game.isConnected)return;
  try{
   const d=game.contentDocument;
   if(!d?.querySelector('#canvas'))throw new Error('Game document unavailable');
  }catch(error){
   console.warn(error);game.remove();loading.hidden=false;loading.textContent='The game could not load. ';
   const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>{clearWindowMedia();launchSinkGame();};loading.append(retry);
  }
 });
 gameCleanup=()=>{try{const w=game.contentWindow;w.document.exitPointerLock?.();w.ueWorkers?.live?.forEach(worker=>worker.terminate());w.Module?.ueAudioContext?.close().catch(()=>{});}catch{}};
 sinkScreen.append(game);loading.hidden=true;$('#sink-close').focus();
}
function clearWindowMedia(){
 mediaGeneration++;sinkLaunchPending=false;gameCleanup();gameCleanup=()=>{};windowStory.clear();
 const video=sinkScreen.querySelector('video');
 if(video){video.pause();video.removeAttribute('src');video.load();video.remove();}
 sinkScreen.querySelector('iframe')?.remove();sinkScreen.querySelector('.video-start')?.remove();
}
function launchWindowVideo(n){
 if(sinkScreen.querySelector('video,iframe')||windowStory.active)return;
 const loading=$('#sink-loading');loading.hidden=true;
 const video=document.createElement('video');
 video.id='project-video';video.controls=true;video.playsInline=true;video.preload='metadata';
 const isCollection=windowProjects[n].id==='collection';
 const film=isCollection?collectionFilms[selectedFilm]:windowProjects[n];
 video.setAttribute('aria-label',film.title+(windowProjects[n].id==='beneath'?' — Concept video':''));
 video.poster=film.poster;video.src=film.video;
 sinkScreen.append(video);
 const play=()=>video.play().catch(()=>{
  if(!video.isConnected||sinkScreen.querySelector('.video-start'))return;
  const button=document.createElement('button');button.className='video-start';button.type='button';button.textContent='Play film';
  button.addEventListener('click',play);sinkScreen.append(button);
 });
 video.addEventListener('playing',()=>{sinkScreen.querySelector('.video-start')?.remove();});
 video.addEventListener('loadedmetadata',()=>{if(videoBookmark>0&&videoBookmark<video.duration-.5)video.currentTime=videoBookmark;},{once:true});
 if(isCollection)video.addEventListener('ended',()=>{
  if(!video.isConnected||sinkProject!==4)return;
  clearWindowMedia();videoBookmark=0;sinkMode='about';showWindowSection();
 });
 video.addEventListener('error',()=>{
  if(!video.isConnected||!video.hasAttribute('src'))return;
  video.hidden=true;loading.hidden=false;loading.textContent='The film could not load.';
  const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';
  retry.addEventListener('click',()=>{loading.hidden=true;video.hidden=false;video.load();play();});loading.append(retry);
 });
 play();$('#sink-close').focus({preventScroll:true});
}
function updateSectionNavigation(){
 let external=$('#nostos-game');
 if(!external){external=document.createElement('a');external.id='nostos-game';external.href='https://voluble-squirrel-561878.netlify.app/';external.target='_blank';external.rel='noopener noreferrer';external.textContent='Play game ↗';$('[data-section="portfolio"]').before(external);}
 external.hidden=sinkProject!==3;
 const beneath=windowProjects[sinkProject]?.id==='beneath';
 const collection=windowProjects[sinkProject]?.id==='collection';
 $('#film-picker').hidden=!collection;
 $('.sink-caption').classList.toggle('is-collection',collection);
 if(collection){
  $('.sink-title').textContent=collectionFilms[selectedFilm].category;
  sinkWindow.setAttribute('aria-label',collectionFilms[selectedFilm].title+', inside the window');
  document.querySelectorAll('[data-film]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.film)===selectedFilm)));
 }
 document.querySelectorAll('[data-section]').forEach(button=>{
  const section=button.dataset.section;
  button.hidden=(!beneath&&section==='game')||(collection&&section==='portfolio');
  button.setAttribute('aria-pressed',String(section===sinkMode));
  if(section==='concept')button.textContent=beneath||sinkProject===3?'Concept video':'Film';
 });
}
function showWindowSection(){
 updateSectionNavigation();
 if(sinkScreen.querySelector('video,iframe')||windowStory.active||sinkLaunchPending)return;
 $('#sink-loading').hidden=true;
 if(sinkMode==='about'&&sinkProject===4)windowStory.filmAbout(collectionFilms[selectedFilm],()=>{clearWindowMedia();videoBookmark=0;sinkMode='concept';showWindowSection();});
 else if(sinkMode==='about')windowStory.about(windowProjects[sinkProject].id);
 else if(sinkMode==='portfolio')windowStory.show(windowProjects[sinkProject].id);
 else if(sinkMode==='game')launchSinkGame();
 else launchWindowVideo(sinkProject);
}
document.querySelectorAll('[data-section]').forEach(button=>button.addEventListener('click',()=>{
 if(!sinkOpen||button.hidden||sinkMode===button.dataset.section)return;
 const video=sinkScreen.querySelector('video');if(video)videoBookmark=video.ended?0:video.currentTime;
 clearWindowMedia();sinkMode=button.dataset.section;showWindowSection();
}));
collectionFilms.forEach((film,index)=>{
 const button=document.createElement('button');button.type='button';button.dataset.film=index;
 button.textContent=film.title;button.title=film.category+': '+film.title;button.setAttribute('aria-label',film.category+': '+film.title);
 button.addEventListener('click',()=>{
  if(sinkProject!==4)return;
  if(selectedFilm===index&&sinkMode==='concept')return;
  clearWindowMedia();selectedFilm=index;videoBookmark=0;sinkMode='concept';showWindowSection();
 });
 $('#film-picker').append(button);
});
function routeProject() {
 const n=Number(location.hash.match(/^#project-([1-4])$/)?.[1]||0);
 setMusicProjectOpen(!!n);
 if(windowProjects[n]){
  if(dialog.open)dialog.close();
  if(sinkProject!==n){clearWindowMedia();sinkMode='concept';videoBookmark=0;if(n===4)selectedFilm=0;}
  sinkOpen=true;sinkProject=n;wantedLevel=n;overview=false;
  $('.sink-caption span').textContent=windowProjects[n].title;
  sinkWindow.setAttribute('aria-label',windowProjects[n].title+', inside the window');
  document.body.classList.add('sink-open');
  if(loaded){
   sinkCut.value=1;sinkOffset.value=projectOffset(n);sinkReveal.position.y=sinkOffset.value;sinkReveal.visible=true;
   sinkCurtains.forEach(c=>c.visible=false);sinkSideCurtain=sinkCurtains.get(n);if(sinkSideCurtain)sinkSideCurtain.visible=true;
   sinkWindow.hidden=false;
   showWindowSection();
   requestPaint();
  }
  return;
 }
 if(sinkOpen){const previous=sinkProject;sinkOpen=false;sinkProject=0;sinkCut.value=0;if(sinkReveal)sinkReveal.visible=false;if(sinkSideCurtain)sinkSideCurtain.visible=false;sinkWindow.hidden=true;clearWindowMedia();document.body.classList.remove('sink-open');wantedLevel=previous;requestPaint();links[previous-1].focus({preventScroll:true});}
 if(n){$('#project-title').textContent='Project '+String(n).padStart(2,'0');if(!dialog.open){dialog.showModal();if(!reduceMotion.matches)dialog.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'ease-out'});}}
 else if(dialog.open){dialog.close();requestPaint();}
}
function layoutSink(){
 if(!sinkOpen)return;
 const i=sinkGeometry.inner;
 const offset=sinkOffset.value;
 const a=screenPoint(new THREE.Vector3(i.left,i.top+offset,-.4)),b=screenPoint(new THREE.Vector3(i.right,i.bottom+offset,-.4));
 Object.assign(sinkScreen.style,{left:a.x+'px',top:a.y+'px',width:(b.x-a.x)+'px',height:(b.y-a.y)+'px'});
 const sillLeft=screenPoint(new THREE.Vector3(-2.65,8.10+offset,0)),sillRight=screenPoint(new THREE.Vector3(2.65,8.10+offset,0));
 const labelLeft=Math.max(16,sillLeft.x),labelRight=Math.min(width-16,sillRight.x);
 Object.assign($('.sink-caption').style,{left:labelLeft+'px',top:(sillLeft.y-11)+'px',width:(labelRight-labelLeft)+'px'});
}
$('#sink-close').addEventListener('click',leaveProject);
$('#sink-fullscreen').addEventListener('click',()=>sinkScreen.requestFullscreen?.());
links.forEach(link=>link.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();if(enteringProject||climb)return;
 if(reduceMotion.matches){history.pushState({fromHouse:true},'',link.hash);routeProject();}
 else {wantedLevel=Number(link.hash.slice(-1));enteringProject={hash:link.hash,time:0};requestPaint();}
}));
function leaveProject(){if(history.state?.fromHouse)history.back();else{history.replaceState(null,'',location.pathname+location.search);routeProject();}}
$('#return').addEventListener('click',leaveProject);dialog.addEventListener('cancel',e=>{e.preventDefault();leaveProject();});
window.addEventListener('popstate',routeProject);window.addEventListener('hashchange',routeProject);
routeProject();init();
