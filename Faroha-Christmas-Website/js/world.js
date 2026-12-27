/* Stage one: the snowy night outside. World units: ground line y = 0, house centred on x = 0. */
const World = (() => {
  const r = rng(11);
  const stars = Array.from({ length: 150 }, () => ({ x: r(), y: r() * .7, s: r() * 1.6 + .3, p: r() * TAU }));
  const back = Array.from({ length: 70 }, (_, i) => ({ x: -1200 + i * 35 + r() * 20, y: -55 - r() * 30, h: 120 + r() * 100 }));
  const mid = [];
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++)
    mid.push({ x: side * (215 + i * 48 + r() * 30), y: -28 + (i % 3) * 14 + r() * 10, h: 150 + r() * 150 });
  mid.sort((a, b) => a.y - b.y);

  const state = { windows: [0, 0, 0], lights: 0, flare: 0, open: 0, shooting: [], nextShoot: 2 };
  const DOOR = { x: -36, y: -122, w: 72, h: 122 };
  const WINDOWS = [{ x: -128, y: -108, w: 62, h: 58 }, { x: 66, y: -108, w: 62, h: 58 }, { x: -24, y: -232, w: 48, h: 44 }];
  const GLASS = [['#ffd878', '#ff9b32', '255,170,60'], ['#ffc0a0', '#e8503c', '255,100,70'], ['#c8f0c0', '#3fae6a', '90,220,130'],
                 ['#cfe4ff', '#5a86e0', '110,160,255'], ['#4a3b33', '#2a211f', null]];
  const BULB = ['255,90,80', '255,205,90', '90,230,140', '100,170,255', '230,130,255'];

  let treeSprites;
  function makeTree(dark, snowy) {
    const c = makeCanvas(240, 400), g = c.getContext('2d');
    rect(g, 110, 360, 20, 40, '#2a1a14');
    for (let i = 0; i < 6; i++) {
      const y = 70 + i * 60, w = 40 + i * 15;
      const pts = [[120, y - 70]];
      for (let k = 0; k <= 8; k++) pts.push([120 + w - k * w / 4, y + (k % 2 ? -10 : 8)]);
      poly(g, pts, dark);
      g.strokeStyle = snowy; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(120, y - 66); g.quadraticCurveTo(120 - w * .4, y - 18, 120 - w * .9, y + 2); g.stroke();
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(120, y - 66); g.quadraticCurveTo(120 + w * .4, y - 18, 120 + w * .8, y); g.stroke();
    }
    return c;
  }
  function pine(ctx, t, sprite) { const w = t.h * .6; ctx.drawImage(treeSprites[sprite], t.x - w / 2, t.y - t.h, w, t.h); }

  /* Camera: fit the important part of the scene into any screen shape. */
  function camera() {
    const portrait = App.H > App.W * 1.05;
    const box = portrait ? { x0: -255, x1: 255, y0: -560, y1: 215 } : { x0: -370, x1: 370, y0: -485, y1: 185 };
    const s = Math.min(App.W / (box.x1 - box.x0), App.H / (box.y1 - box.y0));
    const ox = App.W / 2, oy = App.H - box.y1 * s - Math.max(0, App.H - (box.y1 - box.y0) * s) * .25;
    const phrase = portrait ? { x: -225, y: -400, s: 450 / Phrase.WIDTH } : { x: -270, y: -362, s: 540 / Phrase.WIDTH };
    return { s, ox, oy, phrase };
  }
  const toScreen = (cam, x, y) => [cam.ox + x * cam.s, cam.oy + y * cam.s];

  function sky(ctx, cam, time, dt) {
    const g = ctx.createLinearGradient(0, 0, 0, cam.oy);
    g.addColorStop(0, '#050a1f'); g.addColorStop(.6, '#132452'); g.addColorStop(1, '#3a4a7c');
    rect(ctx, -10, -10, App.W + 20, App.H + 20, g);
    for (const s of stars) {
      ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(time * .8 + s.p));
      circle(ctx, s.x * App.W, s.y * cam.oy, s.s, '#fff');
    }
    ctx.globalAlpha = 1;
    const mx = App.W * .11, my = Math.max(88, App.H * .06), mr = Math.min(App.W, App.H) * .032;
    glow(ctx, mx, my, mr * 4, '190,210,255', .5);
    circle(ctx, mx, my, mr, '#f4f1de');
    if ((state.nextShoot -= dt) < 0) { shoot(); state.nextShoot = 2.5 + Math.random() * 4; }
    state.shooting = state.shooting.filter(s => (s.age += dt) < 1.2);
    for (const s of state.shooting) {
      const k = s.age / 1.2, x = s.x * App.W + k * s.dx * App.W, y = s.y * App.H + k * .22 * App.H;
      const a = Math.sin(k * Math.PI);
      const tail = ctx.createLinearGradient(x, y, x - s.dx * 180, y - 45);
      tail.addColorStop(0, `rgba(255,248,220,${a})`); tail.addColorStop(1, 'rgba(255,248,220,0)');
      ctx.strokeStyle = tail; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s.dx * 180, y - 45); ctx.stroke();
      glow(ctx, x, y, 14, '255,240,190', a);
    }
  }
  function shoot(x = Math.random() * .7 + .1, y = Math.random() * .25 + .03) {
    state.shooting.push({ x, y, dx: x > .5 ? -.35 : .35, age: 0 });
  }

  function ground(ctx) {
    for (const t of back) pine(ctx, t, 0);
    let g = ctx.createLinearGradient(0, -90, 0, 260);
    g.addColorStop(0, '#8fa5cf'); g.addColorStop(.4, '#c5d4ee'); g.addColorStop(1, '#7e93bf');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-1600, -50);
    ctx.bezierCurveTo(-800, -100, -400, -25, 0, -45); ctx.bezierCurveTo(400, -65, 800, -10, 1600, -60);
    ctx.lineTo(1600, 1600); ctx.lineTo(-1600, 1600); ctx.fill();
    for (const t of mid) pine(ctx, t, 1);
  }

  function house(ctx, time) {
    // chimney and smoke
    rect(ctx, 82, -300, 34, 90, '#6d2b27'); rrect(ctx, 76, -308, 46, 14, 6, '#f2f7ff');
    for (let i = 0; i < 5; i++) {
      const k = (time * .18 + i / 5) % 1;
      circle(ctx, 99 + Math.sin(k * 5 + i) * 14 + k * 26, -312 - k * 110, 8 + k * 20, `rgba(200,210,235,${.28 * (1 - k)})`);
    }
    // walls with plank lines
    poly(ctx, [[-162, 0], [-162, -138], [0, -262], [162, -138], [162, 0]], '#a92a2a');
    ctx.save(); ctx.beginPath(); ctx.moveTo(-162, 0); ctx.lineTo(-162, -138); ctx.lineTo(0, -262); ctx.lineTo(162, -138); ctx.lineTo(162, 0); ctx.clip();
    for (let y = -250; y < 0; y += 16) { rect(ctx, -170, y, 340, 2.5, 'rgba(50,0,0,.35)'); rect(ctx, -170, y + 3, 340, 2, 'rgba(255,150,120,.15)'); }
    ctx.restore();
    for (const x of [-166, 154]) rect(ctx, x, -138, 12, 138, '#efe2cf');
    // snowy roof
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const roof = (dy, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      ctx.moveTo(-188, -122 + dy); ctx.lineTo(0, -266 + dy); ctx.lineTo(188, -122 + dy); ctx.stroke(); };
    roof(0, 24, '#4a1b1c'); roof(-11, 24, '#cfdcf2'); roof(-15, 16, '#f7faff');
    for (let x = -176; x <= 176; x += 17) {             // snow lumps and icicles
      const y = -266 + Math.abs(x) * .766;
      circle(ctx, x, y - 12, 9 + Math.abs(x * 7 % 5), '#f4f8ff');
      if (x % 2 === 0) poly(ctx, [[x - 3, y + 8], [x + 3, y + 8], [x, y + 22 + Math.abs(x * 3 % 13)]], 'rgba(215,232,255,.9)');
    }
    // windows
    WINDOWS.forEach((w, i) => {
      const [a, b, rgb] = GLASS[state.windows[i]];
      if (rgb) glow(ctx, w.x + w.w / 2, w.y + w.h / 2, w.w * 1.25, rgb, .5 + .06 * Math.sin(time * 3 + i));
      rect(ctx, w.x - 5, w.y - 5, w.w + 10, w.h + 10, '#f1e3cd');
      const g = ctx.createLinearGradient(0, w.y, 0, w.y + w.h); g.addColorStop(0, a); g.addColorStop(1, b);
      rect(ctx, w.x, w.y, w.w, w.h, g);
      poly(ctx, [[w.x, w.y], [w.x + 18, w.y], [w.x, w.y + w.h * .75]], 'rgba(160,30,35,.75)');
      poly(ctx, [[w.x + w.w, w.y], [w.x + w.w - 18, w.y], [w.x + w.w, w.y + w.h * .75]], 'rgba(160,30,35,.75)');
      rect(ctx, w.x + w.w / 2 - 2, w.y, 4, w.h, '#f1e3cd'); rect(ctx, w.x, w.y + w.h / 2 - 2, w.w, 4, '#f1e3cd');
      rrect(ctx, w.x - 8, w.y + w.h + 2, w.w + 16, 9, 4, '#f6f9ff');
    });
    // doorway, light and door (swings open on its left hinge)
    const d = DOOR;
    rect(ctx, d.x - 7, d.y - 7, d.w + 14, d.h + 7, '#f1e3cd');
    const lg = ctx.createLinearGradient(0, d.y, 0, 0); lg.addColorStop(0, '#fff0c0'); lg.addColorStop(1, '#ffad45');
    rect(ctx, d.x, d.y, d.w, d.h, lg);
  }
  function door(ctx, time) {
    const d = DOOR, o = state.open, w = d.w * Math.cos(o * 1.45), skew = o * 14;
    poly(ctx, [[d.x, d.y], [d.x + w, d.y + skew], [d.x + w, d.y + d.h - skew * .3], [d.x, d.y + d.h]], '#245b3c');
    ctx.save(); ctx.translate(d.x, 0); ctx.scale(Math.max(.01, w / d.w), 1);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3;
    ctx.strokeRect(12, d.y + 62, 48, 46);
    circle(ctx, 60, d.y + 68, 4.5, '#f3c65b');
    ctx.lineWidth = 9; ctx.strokeStyle = '#3c8a50'; ctx.beginPath(); ctx.arc(36, d.y + 34, 18, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) circle(ctx, 36 + Math.cos(i * .8) * 18, d.y + 34 + Math.sin(i * .8) * 18, 3, i % 2 ? '#e8453c' : '#ffd66b');
    poly(ctx, [[36, d.y + 49], [24, d.y + 62], [33, d.y + 60], [36, d.y + 53], [39, d.y + 60], [48, d.y + 62]], '#d9363b');
    ctx.restore();
    glow(ctx, 0, -55, 80 + o * 40, '255,190,90', .12 + o * .28);
    rrect(ctx, d.x - 16, -2, d.w + 32, 12, 5, '#dfe9fb');
  }
  function garland(ctx, x0, y0, x1, y1, sag, n, time) {
    const pt = t => [lerp(x0, x1, t), lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag];
    ctx.strokeStyle = '#1f5537'; ctx.lineWidth = 5; ctx.beginPath();
    for (let i = 0; i <= 20; i++) ctx[i ? 'lineTo' : 'moveTo'](...pt(i / 20));
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const [x, y] = pt((i + .5) / n), mode = state.lights % 3;
      const c = BULB[mode === 1 ? 1 : (i + (mode === 2 ? Math.floor(time * 3) : 0)) % BULB.length];
      const on = mode === 2 ? .55 + .45 * Math.sin(time * 6 + i * 2) : .75 + .25 * Math.sin(time * 2.5 + i * 1.3);
      glow(ctx, x, y + 6, 13, c, on);
      circle(ctx, x, y + 5, 3.2, `rgb(${c})`);
    }
  }

  function fence(ctx) {
    for (let x = -264; x <= 264; x += 26) {
      if (Math.abs(x) < 50) continue;                    // gate opening
      rrect(ctx, x - 5, 40, 10, 40, 4, '#7a4a33'); rrect(ctx, x - 7, 36, 14, 9, 4, '#f4f8ff');
    }
    for (const [a, b] of [[-266, -54], [54, 266]]) { rect(ctx, a, 50, b - a, 6, '#6b402c'); rect(ctx, a, 66, b - a, 6, '#6b402c'); rect(ctx, a, 48, b - a, 3, '#eef4ff'); }
  }

  function campfire(ctx, time) {
    const x = 128, y = 140, f = 1 + state.flare;
    glow(ctx, x, y - 14, 130 * f + Math.sin(time * 9) * 5, '255,140,40', .55);
    ellipse(ctx, x, y + 6, 62, 14, 'rgba(255,160,70,.35)');
    // person sitting on a log, holding a stick over the fire
    const px = 62, py = 140;
    rrect(ctx, px - 30, py - 8, 56, 16, 8, '#5d3822');
    ctx.lineCap = 'round'; ctx.strokeStyle = '#27365f'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(px - 6, py - 12); ctx.lineTo(px + 20, py - 20); ctx.lineTo(px + 24, py + 6); ctx.stroke();
    ellipse(ctx, px - 8, py - 32, 16, 25, '#2f6b4f');
    circle(ctx, px - 3, py - 62, 12, '#e8b48c');
    poly(ctx, [[px - 17, py - 66], [px + 9, py - 68], [px - 16, py - 88]], '#c8313a');
    rrect(ctx, px - 17, py - 70, 27, 7, 3, '#fff'); circle(ctx, px - 16, py - 88, 5, '#fff');
    rrect(ctx, px - 17, py - 52, 28, 9, 4, '#c8313a');
    ctx.strokeStyle = '#2f6b4f'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(px - 6, py - 40); ctx.lineTo(px + 16, py - 28); ctx.stroke();
    ctx.strokeStyle = '#4a2b1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + 14, py - 28); ctx.lineTo(x - 14, y - 20); ctx.stroke();
    // logs and flames
    ctx.strokeStyle = '#4b2a18'; ctx.lineWidth = 9;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x - 24 * s, y - 4); ctx.lineTo(x + 22 * s, y + 8); ctx.stroke(); }
    [['#ff5a1f', 22, 52], ['#ff9d2e', 15, 40], ['#ffe27a', 8, 24]].forEach(([c, w, h], i) => {
      const sway = Math.sin(time * (7 + i * 2)) * 5, tall = h * f * (1 + .15 * Math.sin(time * (11 + i)));
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w, y - tall * .45, x + sway, y - tall);
      ctx.quadraticCurveTo(x + w, y - tall * .45, x + w, y);
      ctx.quadraticCurveTo(x, y + 10, x - w, y); ctx.fill();
    });
    for (let i = 0; i < 7; i++) {
      const k = (time * .6 + i / 7) % 1;
      glow(ctx, x + Math.sin(k * 8 + i * 2) * 18, y - 30 - k * 90 * f, 4, '255,170,60', 1 - k);
    }
    for (let i = 0; i < 9; i++) circle(ctx, x - 30 + i * 7.5, y + 9 + Math.sin(i) * 3, 5, '#66708a');
  }

  return {
    state, camera, toScreen, DOOR, shoot,
    init() { treeSprites = [makeTree('#1b2d52', 'rgba(150,175,220,.55)'), makeTree('#123b34', '#dbe8fb')]; },
    update(dt) { state.flare = Math.max(0, state.flare - dt * .5); },
    /* zoom: 0 = normal view, 1 = doorway fills the screen. */
    draw(ctx, dt, time, zoom = 0) {
      const cam = camera();
      const cx = DOOR.x + DOOR.w / 2, cy = DOOR.y + DOOR.h / 2;
      const full = Math.max(App.W / (DOOR.w * cam.s), App.H / (DOOR.h * cam.s)) * 1.04;
      const z = Math.pow(full, zoom), [sx, sy] = toScreen(cam, cx, cy);
      const m = ease(clamp(zoom * 1.5));
      const fx = lerp(sx, App.W / 2, m), fy = lerp(sy, App.H / 2, m);
      const view = { s: cam.s * z, ox: fx - cx * cam.s * z, oy: fy - cy * cam.s * z };

      ctx.save(); ctx.translate(fx, fy); ctx.scale(1 + (z - 1) * .08, 1 + (z - 1) * .08); ctx.translate(-sx, -sy);
      sky(ctx, cam, time, dt);
      ctx.restore();

      ctx.save(); ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
      // sky writing sits behind the trees and house so it belongs to the scene
      Phrase.draw(ctx, cam.phrase.x, cam.phrase.y, cam.phrase.s, time);
      ground(ctx);
      house(ctx, time);
      ctx.restore();

      const doorRect = { x: view.ox + DOOR.x * view.s, y: view.oy + DOOR.y * view.s, w: DOOR.w * view.s, h: DOOR.h * view.s };
      const front = () => {
        ctx.save(); ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
        door(ctx, time);
        garland(ctx, -186, -116, 0, -250, 14, 11, time); garland(ctx, 0, -250, 186, -116, 14, 11, time);
        garland(ctx, -154, -138, -4, -138, 16, 9, time); garland(ctx, 4, -138, 154, -138, 16, 9, time);
        for (const [x, c] of [[-145, '#d8343c'], [145, '#f0b93f'], [-52, '#f0b93f'], [52, '#d8343c']]) {
          const sw = Math.sin(time * 1.4 + x) * 3;
          ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, -134); ctx.lineTo(x + sw, -116); ctx.stroke();
          circle(ctx, x + sw, -108, 9, c); circle(ctx, x + sw - 3, -111, 2.5, 'rgba(255,255,255,.8)');
        }
        for (const [x, y, h] of [[-214, 34, 130], [216, 34, 120], [-305, 120, 190], [312, 115, 175]]) pine(ctx, { x, y, h }, 1);
        fence(ctx);
        campfire(ctx, time);
        ctx.restore();
      };
      return { cam, doorRect, front };
    },
    /* What was tapped, in screen pixels. */
    hit(px, py) {
      const cam = camera(), x = (px - cam.ox) / cam.s, y = (py - cam.oy) / cam.s;
      const inR = (rx, ry, rw, rh, pad = 0) => x > rx - pad && x < rx + rw + pad && y > ry - pad && y < ry + rh + pad;
      const wi = WINDOWS.findIndex(w => inR(w.x, w.y, w.w, w.h, 8));
      if (wi >= 0) { state.windows[wi] = (state.windows[wi] + 1) % GLASS.length; return 'window'; }
      if (inR(20, 60, 160, 100)) { state.flare = 1; return 'fire'; }
      const onRoofLights = y < -110 && y > -285 && Math.abs(y - (-250 + Math.abs(x) * .72)) < 24 && Math.abs(x) < 200;
      if (onRoofLights || inR(-160, -148, 320, 36)) { state.lights++; return 'lights'; }
      if (inR(-170, -250, 340, 262)) return 'house';
      if (y < -270) { shoot(px / App.W - .1, py / App.H); return 'sky'; }
      return 'snow';
    }
  };
})();
