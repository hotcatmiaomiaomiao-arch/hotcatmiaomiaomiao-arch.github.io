(() => {
  'use strict';
  const scene = document.querySelector('#scene');
  const canvas = document.querySelector('#facade');
  const brush = canvas.getContext('2d', { alpha: false });
  const intro = document.querySelector('#intro');
  const track = document.querySelector('#scroll-track');
  const status = document.querySelector('#position');
  const arrow = document.querySelector('#climb');
  const windows = [...document.querySelectorAll('.project-window')];
  const project = document.querySelector('#project');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const floors = ['window-linen', 'window-herbs', 'window-flowers'];
  const art = {};
  const HOUSE_WIDTH = 1672, STREET_HEIGHT = 724, FLOOR_HEIGHT = 512;
  const floorTop = n => -STREET_HEIGHT - n * FLOOR_HEIGHT;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
  const interval = (v, start, end) => clamp((v - start) / (end - start));
  let width, height, scale, pixelRatio, scrollRange;
  let cameraX = 0, cameraY = 0, viewFloor = 0, actorFloor = 0;
  let flight = null, queued = false, touchStart, touchScroll, dragDistance = 0;
  let xFocus = 0, targetSwayX = 0, targetSwayY = 0, swayX = 0, swayY = 0, lastTime = 0;
  // The silhouette of the *underside* of each return flight, measured in the painting.
  // Pixels to its right, above the lintel or below the sill occlude the walker.
  function opening(n) {
    if (n === 0) return { top: -431, bottom: -63, topEdge: 1245, footEdge: 1256 };
    if (n === .5) return { top: -683, bottom: -495, topEdge: 1262, footEdge: 1210 };
    const top = floorTop(n);
    return { top: top + 39, bottom: top + 307, topEdge: 1291, footEdge: 1205 };
  }
  function queuePaint() {
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }
  function load(name) {
    const img = new Image();
    img.onload = () => { art[name] = img; queuePaint(); };
    img.src = 'assets/' + name + '.webp';
  }
  function moveView(level) {
    const y = Math.round(scrollRange * (1 - clamp(level, 0, floors.length) / floors.length));
    if (Math.abs(window.scrollY - y) > .5) window.scrollTo(0, y);
  }
  function resize() {
    width = scene.clientWidth; height = scene.clientHeight;
    scale = Math.max(width / 1410, height / (width < height * .8 ? 1550 : 865));
    pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio); canvas.height = Math.round(height * pixelRatio);
    track.style.height = (height + floors.length * Math.max(960, height * 1.5)) + 'px';
    scrollRange = document.documentElement.scrollHeight - innerHeight;
    moveView(viewFloor); queuePaint();
  }
  function strip(img, sy, rows, worldY) {
    if (!img || worldY > cameraY + height / scale || worldY + rows < cameraY) return;
    brush.drawImage(img, 0, sy, HOUSE_WIDTH, rows, 0, worldY, HOUSE_WIDTH, rows + .35);
    if (cameraX < 0) {
      brush.save(); brush.scale(-1, 1);
      brush.drawImage(img, 0, sy, 172, rows, 0, worldY, 172, rows + .35);
      brush.restore();
    }
  }
  function drawBuilding() {
    strip(art.entrance, 217, STREET_HEIGHT, -STREET_HEIGHT);
    floors.forEach((name, i) => strip(art[name] || art[floors[0]], 296, FLOOR_HEIGHT, floorTop(i + 1)));
    strip(art[floors.at(-1)] || art[floors[0]], 0, 296, floorTop(floors.length) - 296);
  }

  // Keyframes are in local space of a single opening: [time, x, feet below sill,
  // painted height, facing]. A change of opening takes place behind solid masonry.
  const streetExit = [
    [0,1170,-3,248,'back'], [.30,1146,-225,136,'side'], [.46,1332,-231,132,'side']
  ];
  const landingExit = [
    [0,1173,112,238,'back'], [.26,1148,50,177,'side'], [.45,1350,36,162,'side']
  ];
  const halfTurn = [
    [.46,1340,100,154,'front'], [.56,1167,97,195,'front'],
    [.61,1146,83,193,'side'], [.71,1340,65,156,'side']
  ];
  const land = [
    [0,1350,146,156,'front'], [.49,1222,123,201,'front'],
    [.89,1173,112,238,'front'], [1,1173,112,238,'still']
  ];
  function walkerPose(t) {
    if (!flight || t >= 1) {
      const n = flight ? flight.from + 1 : actorFloor;
      return { n, x: n ? 1173 : 1170, y: n ? 112 : -3, h: n ? 238 : 248, facing: n ? 'still' : 'idle' };
    }
    const from = flight.from;
    let n = from, keys = from ? landingExit : streetExit, u = t;
    const entrance = from ? .60 : .75;
    if (t >= entrance) {
      n = from + 1; keys = land; u = interval(t, entrance, 1);
    } else if (!from && t >= .46 && t <= .71) {
      n = .5; keys = halfTurn;
    } else if (t > keys.at(-1)[0]) return null;
    const index = keys.findIndex(key => key[0] > u);
    const b = index < 0 ? keys.at(-1) : keys[index];
    const a = index <= 0 ? (index < 0 ? b : keys[0]) : keys[index - 1];
    const f = a === b ? 1 : interval(u,a[0],b[0]);
    return { n, x: mix(a[1],b[1],f), y: mix(a[2],b[2],f), h: mix(a[3],b[3],f), facing:a[4] };
  }
  function drawWalker(t, seconds) {
    const pos = walkerPose(t);
    if (!pos) return;
    const portal = opening(pos.n);
    const side = pos.facing === 'side', forward = pos.facing === 'front';
    const walking = flight && t > 0 && t < 1;
    const step = Math.floor(seconds * 6.3) % 4;
    const sidePassing = side && step % 2 === 1;
    const sheet = (side && !sidePassing) || forward ? art['return-flight'] : art.walker;
    if (!sheet) return;
    let frame = [0,1,2,1][step];
    if (side) frame = sidePassing ? 3 : 0;
    if (forward) frame = [1,2,3,2][step];
    if (pos.facing === 'idle') frame = 1;
    if (pos.facing === 'still') frame = 3;
    const cell = sheet.width / 4, w = cell / sheet.height * pos.h;
    const footY = portal.bottom + pos.y - (walking ? 1.8 * Math.sin(seconds * 10) ** 2 : 0);
    brush.save(); brush.beginPath();
    brush.moveTo(1084,portal.top);
    brush.lineTo(portal.topEdge,portal.top);
    if (pos.n === 0) brush.lineTo(1218,-261);
    brush.lineTo(portal.footEdge,portal.bottom);
    brush.lineTo(1084,portal.bottom); brush.closePath(); brush.clip();
    // Sprite cells have a small transparent margin beneath the shoes.
    brush.translate(pos.x,footY);
    if (sidePassing) brush.scale(-1,1);
    brush.drawImage(sheet,cell * frame,0,cell,sheet.height,-w/2,-pos.h*.965,w,pos.h);
    brush.restore();
  }

  function startClimb() {
    if (flight || actorFloor >= floors.length) return;
    flight = { from: actorFloor, time: performance.now(), duration: reduceMotion.matches ? 1 : 5150,
      follow: true, initialLevel: viewFloor, initialFocus: xFocus };
    status.textContent = 'Climbing to project ' + (actorFloor + 1);
    queuePaint();
  }
  function freeLook() { if (flight) flight.follow = false; }
  function layoutTargets() {
    const floor = actorFloor;
    const portal = opening(floor);
    const ay = (portal.bottom + (floor ? 30 : -22) - cameraY) * scale;
    arrow.hidden = !!flight || floor >= floors.length || ay < 18 || ay > height - 8 || !art['return-flight'] || !art.walker;
    arrow.style.left = clamp((1268-cameraX)*scale,27,width-27) + 'px';
    arrow.style.top = clamp(ay,26,height-26) + 'px';
    windows.forEach((link,i) => {
      const x = (200 - cameraX) * scale, y = (floorTop(i+1)+97-cameraY)*scale;
      const w = 698*scale, h = 207*scale;
      link.hidden = y+h < 0 || y > height || x+w < 0 || x > width || !!flight?.follow;
      link.style.left=x+'px'; link.style.top=y+'px'; link.style.width=w+'px'; link.style.height=h+'px';
    });
  }
  function paint(now) {
    queued = false;
    if (!scrollRange) return;
    const dt = Math.min((now-lastTime)/1000,.10); lastTime = now;
    const damping = 1 - Math.exp(-14*dt);
    const seconds = flight ? Math.max(0,(now-flight.time)/1000) : 0;
    const playback = flight ? clamp(seconds*1000/flight.duration) : 0;
    const action = interval(playback,.10,.78);
    viewFloor = (1 - clamp(window.scrollY/scrollRange)) * floors.length;
    if (flight?.follow) {
      const approach = ease(playback/.10);
      const depart = mix(flight.initialLevel,flight.from,approach);
      viewFloor = mix(depart,flight.from+1,ease(interval(action,.12,.93)));
      moveView(viewFloor);
      xFocus = mix(mix(flight.initialFocus,1,approach),-1,ease(interval(playback,.78,1)));
    } else {
      const wanted = -ease(viewFloor / .85);
      xFocus = mix(xFocus,wanted,damping);
    }
    swayX = mix(swayX,targetSwayX,damping); swayY = mix(swayY,targetSwayY,damping);
    const vw=width/scale, vh=height/scale;
    const home=clamp(mix(1025,835,clamp((vw-420)/900))-vw/2,0,HOUSE_WIDTH-vw);
    const stair=clamp(1190-vw/2,0,HOUSE_WIDTH-vw);
    const pane=clamp(550-vw/2,-164,HOUSE_WIDTH-vw);
    const baseX=xFocus>0 ? mix(home,stair,xFocus) : mix(home,pane,-xFocus);
    cameraX=clamp(baseX+swayX/scale,-171,HOUSE_WIDTH-vw);
    const stopY = n => n ? floorTop(n)+205-vh/2 : -vh;
    const level = clamp(viewFloor,0,floors.length);
    cameraY=clamp(mix(stopY(Math.floor(level)),stopY(Math.ceil(level)),level%1)+swayY/scale,
      floorTop(floors.length)-296,-vh);
    if (art.entrance && art[floors[0]]) {
      canvas.style.visibility='visible';
      brush.setTransform(pixelRatio*scale,0,0,pixelRatio*scale,-cameraX*scale*pixelRatio,-cameraY*scale*pixelRatio);
      drawBuilding(); drawWalker(action,seconds);
    } else canvas.style.visibility='hidden';
    if (flight && playback>=1) {
      actorFloor=flight.from+1; flight=null;
      status.textContent='At project window '+actorFloor;
    }
    intro.style.opacity=1-ease(viewFloor/.23);
    intro.style.visibility=viewFloor<.23?'visible':'hidden';
    intro.style.transform='translate('+(-swayX)+'px,'+(-(cameraY+vh)*scale)+'px)';
    layoutTargets();
    if (flight || Math.abs(targetSwayX-swayX)+Math.abs(targetSwayY-swayY)>.025 ||
        Math.abs(xFocus+ease(viewFloor/.85))>.001) queuePaint();
  }

  arrow.addEventListener('click', startClimb);
  scene.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduceMotion.matches) return;
    targetSwayX=(e.clientX/width-.5)*12; targetSwayY=(e.clientY/height-.5)*8; queuePaint();
  });
  function settleSway() { targetSwayX=0; targetSwayY=0; queuePaint(); }
  scene.addEventListener('pointerleave',settleSway);
  reduceMotion.addEventListener('change',settleSway);
  window.addEventListener('wheel',freeLook,{passive:true});
  window.addEventListener('scroll',queuePaint,{passive:true});
  window.addEventListener('keydown', e => {
    if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)) freeLook();
  });
  scene.addEventListener('touchstart', e => {
    freeLook(); dragDistance=0; touchScroll=window.scrollY;
    touchStart=e.touches.length===1?e.touches[0].clientY:null;
  },{passive:true});
  scene.addEventListener('touchmove', e => {
    if (touchStart==null || e.touches.length!==1) return;
    const delta=e.touches[0].clientY-touchStart;
    dragDistance=Math.max(dragDistance,Math.abs(delta));
    if(dragDistance>5) { if(e.cancelable)e.preventDefault(); window.scrollTo(0,touchScroll+delta*1.8); }
  },{passive:false});
  scene.addEventListener('touchend',()=>{touchStart=null;});
  scene.addEventListener('touchcancel',()=>{touchStart=null;});
  scene.addEventListener('click',e=>{
    if(dragDistance>8){e.preventDefault();e.stopPropagation();dragDistance=0;}
  },true);
  scene.addEventListener('pointerdown',()=>{dragDistance=0;});
  document.querySelectorAll('[data-floor]').forEach(b=>b.addEventListener('click',()=>{
    freeLook();moveView(Number(b.dataset.floor));queuePaint();
  }));

  function projectNumber() { return Number(location.hash.match(/^#project-([1-3])$/)?.[1] || 0); }
  let openedFloor = 0;
  function route() {
    const n = projectNumber();
    if (n) {
      freeLook(); openedFloor=n;
      document.querySelector('#project-title').textContent='Project '+String(n).padStart(2,'0');
      document.title='Project '+String(n).padStart(2,'0')+' · Blue Window House';
      project.dataset.project=n;
      if (!project.open) project.showModal();
    } else if (project.open) {
      project.close();document.title='Blue Window House';
      moveView(openedFloor);xFocus=-1;queuePaint();
      requestAnimationFrame(()=>windows[openedFloor-1]?.focus({preventScroll:true}));
    }
  }
  windows.forEach((link,i)=>link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();history.pushState({fromHouse:true},'',link.hash);route();
  }));
  function leaveProject(){
    if(history.state?.fromHouse)history.back();
    else {history.replaceState(null,'',location.pathname+location.search);route();}
  }
  document.querySelector('#return').addEventListener('click',leaveProject);
  project.addEventListener('cancel',e=>{e.preventDefault();leaveProject();});
  window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',e=>{if(!e.persisted && !project.open){moveView(0);queuePaint();}});
  resize();route();
  ['entrance',...floors,'walker','return-flight'].forEach(load);
})();
