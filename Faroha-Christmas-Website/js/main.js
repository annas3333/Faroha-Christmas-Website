/* Scene manager, input and the one requestAnimationFrame loop. */
(() => {
  const $ = id => document.getElementById(id);
  const scene = $('scene'), fx = $('fx'), mem = $('memoryCanvas'), let_ = $('letterCanvas');
  const ctx = scene.getContext('2d'), fctx = fx.getContext('2d'), mctx = mem.getContext('2d'), lctx = let_.getContext('2d');
  let mode = 'intro';        // intro | outside | entering | inside | gift | memory | letter
  let zoom = 0, last = 0, hinted = 0, started = false;

  function resize() {
    App.W = window.innerWidth; App.H = window.innerHeight;
    App.DPR = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [scene, fx, mem, let_]) {
      c.width = Math.round(App.W * App.DPR); c.height = Math.round(App.H * App.DPR);
      c.style.width = App.W + 'px'; c.style.height = App.H + 'px';
    }
    Memory.layout(); Letter.layout();
  }

  /* Back button and music control (hidden while a photo is enlarged). */
  App.setChrome = show => {
    $('music').hidden = !show || !started;
    $('backBtn').hidden = !show || !['inside', 'memory', 'letter'].includes(mode);
    $('backBtn').textContent = mode === 'inside' ? '‹ Go outside' : mode === 'letter' ? '‹ Close letter' : '‹ Back to the house';
  };
  const setMode = m => { mode = m; App.mode = m; App.setChrome(true); };

  function hint(text, x, y) {
    ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 30;
    rrect(ctx, x - w / 2, y - 17, w, 34, 17, 'rgba(30,10,30,.7)');
    ctx.fillStyle = '#ffeec8'; ctx.fillText(text, x, y + 1);
  }

  /* Outdoor scene. While zooming, the real living room is drawn inside the doorway,
     so walking in is one continuous shot. */
  function drawOutside(dt) {
    const t = App.time;
    const view = World.draw(ctx, dt, t, zoom);
    view.front();
    const d = view.doorRect, reveal = ease(seg(zoom, .38, .97));
    if (reveal > 0) {
      const k = Math.min(1, Math.max(d.w / App.W, d.h / App.H));
      const s = Math.max(k, lerp(.3, 1, ease(seg(zoom, .4, 1))));
      ctx.save(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.rect(d.x, d.y, d.w, d.h); ctx.clip();
      ctx.translate(d.x + d.w / 2, d.y + d.h / 2); ctx.scale(s, s); ctx.translate(-App.W / 2, -App.H / 2);
      Interior.draw(ctx, t, false);
      ctx.restore();
      // warm light pouring through, thinning out as we step inside
      rect(ctx, d.x, d.y, d.w, d.h, `rgba(255,205,120,${(1 - reveal) * .95})`);
    }
    Snow.draw(ctx, dt, 1 - ease(seg(zoom, .5, .9)));
    if (mode === 'outside' && hinted > 3) {
      const y = view.cam.oy + 190 * view.cam.s;
      ctx.globalAlpha = clamp(hinted - 3) * (.8 + .2 * Math.sin(t * 3));
      hint('Tap the house to go inside', App.W / 2, Math.min(App.H - 30, y));
      ctx.globalAlpha = 1;
    }
  }

  function frame(now) {
    // Clamp the step so a slow frame can never skip an animation to its end.
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)) || 0;
    last = now; App.time += dt;
    Tween.step(dt);
    ctx.setTransform(App.DPR, 0, 0, App.DPR, 0, 0);
    if (mode === 'intro' || mode === 'outside' || mode === 'entering') {
      Phrase.update(dt); World.update(dt);
      if (Phrase.progress >= 1) hinted += dt;
      if (mode === 'entering') Interior.update(dt);
      drawOutside(dt);
    } else if (mode !== 'memory') {
      Interior.update(dt);
      Interior.draw(ctx, App.time, mode === 'inside');
    }
    if (mode === 'memory') { Memory.draw(mctx, dt, App.time); }
    if (mode === 'letter') Letter.draw(lctx, dt, App.time);
    fctx.setTransform(App.DPR, 0, 0, App.DPR, 0, 0);
    fctx.clearRect(0, 0, App.W, App.H);
    if (GiftShow.frame) GiftShow.frame(fctx);
    Sparks.draw(fctx, dt);
    requestAnimationFrame(frame);
  }

  async function enterHouse() {
    setMode('entering');
    Music.chime(784); Music.chime(1047, .2);
    Tween.run(1.5, p => { World.state.open = ease(seg(p, .3, 1)); });
    await Tween.run(3.8, p => { zoom = ease(p); });
    zoom = 0;
    setMode('inside');
    Memory.load();                                   // prepare photos quietly
  }
  async function leaveHouse() {
    zoom = 1; setMode('entering');
    await Tween.run(3.0, p => { zoom = 1 - ease(p); World.state.open = 1 - ease(seg(p, .55, 1)); });
    hinted = 3; setMode('outside');
  }

  async function openGift() {
    setMode('gift');
    const ready = Memory.load();
    await GiftShow.play(() => {
      $('memory').hidden = false; $('memory').style.opacity = 1;
      setMode('memory'); Memory.layout();
    });
    await ready;
  }
  async function leaveMemory() {
    setMode('gift');                                  // interior draws again underneath
    Interior.state.gift = true;
    const el = $('memory');
    await Tween.run(1.3, p => {
      const k = ease(p);
      el.style.opacity = 1 - k;
      GiftShow.frame = c => glow(c, App.W / 2, App.H / 2, Math.max(App.W, App.H), '255,214,140', Math.sin(p * Math.PI) * .8);
    });
    GiftShow.frame = null; el.hidden = true;
    setMode('inside');
  }

  async function openLetter() { setMode('letter'); await Letter.open(); }
  let closing = false;
  async function back() {
    if (closing || Tween.list.length && mode !== 'letter') return;
    closing = true;
    if (mode === 'inside') await leaveHouse();
    else if (mode === 'memory') await leaveMemory();
    else if (mode === 'letter') {
      if (!$('paper').hidden) { $('backBtn').hidden = true; await Letter.close(); setMode('inside'); }
    }
    closing = false;
  }

  function tap(x, y) {
    if (mode === 'outside') {
      const hit = World.hit(x, y);
      if (hit === 'house') enterHouse();
      else {
        Sparks.burst(x, y, hit === 'snow' ? 10 : 20, 90, hit === 'snow' ? '220,235,255' : '255,214,130');
        Music.chime(hit === 'window' ? 988 : hit === 'lights' ? 1319 : hit === 'fire' ? 523 : 1568);
      }
    } else if (mode === 'inside') {
      const hit = Interior.hit(x, y);
      if (hit === 'gift') openGift();
      else if (hit === 'letter') openLetter();
      else if (hit && hit.x !== undefined) Sparks.burst(hit.x, hit.y, 22, 110);
      else if (hit) Sparks.burst(x, y, 14, 80);
    }
  }

  // Pointer handling: a short touch is a tap, a sideways drag turns the tree.
  let down = null;
  scene.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false }; });
  scene.addEventListener('pointermove', e => {
    if (down) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) down.moved = true;
      if (down.moved && mode === 'inside') Tree.spin((e.clientX - down.lx) * .008);
      down.lx = e.clientX;
    } else if (e.pointerType === 'mouse' && mode === 'inside') Interior.hit(e.clientX, e.clientY, true);
  });
  scene.addEventListener('pointerup', e => { if (down && !down.moved) tap(e.clientX, e.clientY); down = null; });
  scene.addEventListener('pointercancel', () => { down = null; });
  $('viewer').addEventListener('click', () => Memory.close());
  $('backBtn').addEventListener('click', back);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (Memory.isOpen) Memory.close(); else back(); }
    if (e.key === 'Enter' && e.target === document.body) {
      if (mode === 'outside') enterHouse();
    }
  });
  document.addEventListener('gesturestart', e => e.preventDefault());

  $('startBtn').addEventListener('click', () => {
    started = true;
    Music.start();                                     // inside the tap, as iOS requires
    $('start').hidden = true;
    setMode('outside');
    Phrase.begin();
  });

  World.init(); Music.init(); Letter.init();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));
  resize();
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
})();
